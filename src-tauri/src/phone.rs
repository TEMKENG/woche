//! Temporary, private-network companion. No routes to the filesystem or state store.
use axum::{
    extract::{ConnectInfo, DefaultBodyLimit, State},
    http::{HeaderMap, StatusCode},
    response::{Html, IntoResponse, Response},
    routing::{get, post},
    Json, Router,
};
use qrcode::{render::svg, QrCode};
use serde_json::{json, Value};
use std::{
    net::SocketAddr,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
use tokio::sync::oneshot;

const LIFETIME: Duration = Duration::from_secs(15 * 60);
type Reply = (String, oneshot::Sender<Value>);
type Handler = dyn Fn(Value) -> bool + Send + Sync;

struct Session {
    address: String,
    token: String,
    active: AtomicBool,
    expires: Instant,
    peer: Mutex<Option<std::net::IpAddr>>,
    pending: Mutex<Option<Reply>>,
    send: Box<Handler>,
}

struct Server {
    session: Arc<Session>,
    task: tokio::task::JoinHandle<()>,
}

impl Drop for Server {
    fn drop(&mut self) {
        self.session.active.store(false, Ordering::Release);
        self.task.abort();
        self.session.pending.lock().unwrap().take();
    }
}

#[derive(Default)]
pub struct Phone(Mutex<Option<Server>>);

fn nonce() -> Result<String, String> {
    let mut bytes = [0; 24];
    getrandom::fill(&mut bytes).map_err(|e| e.to_string())?;
    Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
}

async fn request(
    State(session): State<Arc<Session>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> Result<Json<Value>, StatusCode> {
    if !matches!(peer, SocketAddr::V4(addr) if addr.ip().is_private() || addr.ip().is_loopback())
        || headers.get("host").and_then(|v| v.to_str().ok()) != Some(&session.address)
        || headers.get("origin").and_then(|v| v.to_str().ok())
            != Some(&format!("http://{}", session.address))
        || headers.get("x-woche-phone").and_then(|v| v.to_str().ok()) != Some(&session.token)
        || !session.active.load(Ordering::Acquire)
        || Instant::now() >= session.expires
    {
        return Err(StatusCode::FORBIDDEN);
    }
    {
        let mut first_peer = session.peer.lock().unwrap();
        if *first_peer.get_or_insert(peer.ip()) != peer.ip() {
            return Err(StatusCode::FORBIDDEN);
        }
    }
    let id = nonce().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let (tx, rx) = oneshot::channel();
    {
        let mut pending = session.pending.lock().unwrap();
        if pending
            .as_ref()
            .is_some_and(|(_, channel)| !channel.is_closed())
        {
            return Err(StatusCode::TOO_MANY_REQUESTS);
        }
        *pending = Some((id.clone(), tx));
    }
    if !(session.send)(json!({"id":id,"body":body})) {
        return Err(StatusCode::SERVICE_UNAVAILABLE);
    }
    tokio::time::timeout(Duration::from_secs(12), rx)
        .await
        .map_err(|_| StatusCode::GATEWAY_TIMEOUT)?
        .map(Json)
        .map_err(|_| StatusCode::GONE)
}

fn router(session: Arc<Session>) -> Router {
    Router::new()
        .route("/", get(|| async { Html(include_str!("phone.html")) }))
        .route("/phone.js", get(|| async {
            ([("content-type","text/javascript; charset=utf-8")], include_str!("phone.js")).into_response()
        }))
        .route("/tasks", post(request))
        .layer(DefaultBodyLimit::max(16 * 1024))
        .layer(axum::middleware::map_response(|mut response: Response| async move {
            let headers = response.headers_mut();
            headers.insert("cache-control", "no-store".parse().unwrap());
            headers.insert("referrer-policy", "no-referrer".parse().unwrap());
            headers.insert("x-content-type-options", "nosniff".parse().unwrap());
            headers.insert("content-security-policy", "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'".parse().unwrap());
            response
        }))
        .with_state(session)
}

#[tauri::command]
pub async fn phone_start(
    phone: tauri::State<'_, Phone>,
    channel: tauri::ipc::Channel<Value>,
) -> Result<Value, String> {
    let ip = local_ip_address::local_ip().map_err(|_| "Keine Netzwerkadresse gefunden.")?;
    if !matches!(ip, std::net::IpAddr::V4(addr) if addr.is_private()) {
        return Err("Bitte mit einem privaten WLAN verbinden.".into());
    }
    let listener = tokio::net::TcpListener::bind((ip, 0))
        .await
        .map_err(|e| e.to_string())?;
    let address = listener
        .local_addr()
        .map_err(|e| e.to_string())?
        .to_string();
    let token = nonce()?;
    let url = format!("http://{address}/#{token}");
    let qr = QrCode::new(url.as_bytes())
        .map_err(|e| e.to_string())?
        .render::<svg::Color>()
        .min_dimensions(256, 256)
        .build();
    let server = start_server(
        listener,
        address,
        token,
        Box::new(move |message| channel.send(message).is_ok()),
    );
    *phone.0.lock().unwrap() = Some(server);
    Ok(json!({"qr":qr,"seconds":LIFETIME.as_secs()}))
}

fn start_server(
    listener: tokio::net::TcpListener,
    address: String,
    token: String,
    send: Box<Handler>,
) -> Server {
    let session = Arc::new(Session {
        address,
        token,
        active: AtomicBool::new(true),
        expires: Instant::now() + LIFETIME,
        peer: Mutex::new(None),
        pending: Mutex::new(None),
        send,
    });
    let app = router(session.clone());
    let task = tokio::spawn(async move {
        let service = app.into_make_service_with_connect_info::<SocketAddr>();
        let _ =
            tokio::time::timeout(LIFETIME, async { axum::serve(listener, service).await }).await;
    });
    Server { session, task }
}

#[tauri::command]
pub fn phone_stop(phone: tauri::State<'_, Phone>) {
    phone.0.lock().unwrap().take();
}

#[tauri::command]
pub fn phone_reply(phone: tauri::State<'_, Phone>, id: String, result: Value) {
    if let Some(server) = phone.0.lock().unwrap().as_ref() {
        server.reply(id, result);
    }
}

impl Server {
    fn reply(&self, id: String, result: Value) {
        let mut pending = self.session.pending.lock().unwrap();
        if pending.as_ref().is_some_and(|(key, _)| *key == id) {
            if let Some((_, tx)) = pending.take() {
                let _ = tx.send(result);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        io::{Read, Write},
        net::TcpStream,
    };

    fn send(address: &str, path: &str, origin: &str, token: &str, body: &str) -> String {
        let mut client = TcpStream::connect(address).unwrap();
        client
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        let method = if body.is_empty() { "GET" } else { "POST" };
        write!(client,"{method} {path} HTTP/1.1\r\nHost: {address}\r\nOrigin: {origin}\r\nX-Woche-Phone: {token}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
        let mut result = String::new();
        client.read_to_string(&mut result).unwrap();
        result
    }

    #[test]
    fn phone_http_scope_and_revocation() {
        tauri::async_runtime::block_on(async {
            let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
            let address = listener.local_addr().unwrap().to_string();
            let origin = format!("http://{address}");
            let key = nonce().unwrap();
            let (events, mut messages) = tokio::sync::mpsc::unbounded_channel();
            let server = start_server(
                listener,
                address.clone(),
                key.clone(),
                Box::new(move |v| events.send(v).is_ok()),
            );
            let index = send(&address, "/", &origin, "", "");
            assert!(index.starts_with("HTTP/1.1 200"));
            assert!(index.contains("cache-control: no-store"));
            assert!(!index.contains(&key));
            assert!(send(&address, "/phone.js", &origin, "", "").contains("text/javascript"));
            for path in ["/api/state", "/api/backups", "/state.json"] {
                assert!(send(&address, path, &origin, &key, "").starts_with("HTTP/1.1 404"));
            }
            assert!(send(&address, "/tasks", &origin, "bad", "{}").starts_with("HTTP/1.1 403"));
            assert!(
                send(&address, "/tasks", "http://different.invalid", &key, "{}")
                    .starts_with("HTTP/1.1 403")
            );
            assert!(send(&address, "/tasks", &origin, &key, &"x".repeat(17000))
                .starts_with("HTTP/1.1 413"));
            assert!(messages.try_recv().is_err());
            let request_task = std::thread::spawn(move || {
                send(&address, "/tasks", &origin, &key, r#"{"action":"list"}"#)
            });
            let message = tokio::time::timeout(Duration::from_secs(5), messages.recv())
                .await
                .unwrap()
                .unwrap();
            assert_eq!(message["body"]["action"], "list");
            server.reply(
                message["id"].as_str().unwrap().to_string(),
                json!({"tasks":[]}),
            );
            assert!(request_task.join().unwrap().ends_with(r#"{"tasks":[]}"#));
            let session = server.session.clone();
            let mut headers = HeaderMap::new();
            headers.insert("host", session.address.parse().unwrap());
            headers.insert(
                "origin",
                format!("http://{}", session.address).parse().unwrap(),
            );
            headers.insert("x-woche-phone", session.token.parse().unwrap());
            let forbidden = |peer: &str| {
                request(
                    State(session.clone()),
                    ConnectInfo(peer.parse().unwrap()),
                    headers.clone(),
                    Json(json!({})),
                )
            };
            assert_eq!(
                forbidden("192.168.10.3:1234").await.unwrap_err(),
                StatusCode::FORBIDDEN
            );
            drop(server);
            assert_eq!(
                forbidden("127.0.0.1:1234").await.unwrap_err(),
                StatusCode::FORBIDDEN
            );
        });
    }

    #[test]
    fn expired_session_never_contacts_the_desktop() {
        let session = Session {
            address: "127.0.0.1:9000".into(),
            token: "expired".into(),
            active: AtomicBool::new(true),
            expires: Instant::now(),
            peer: Mutex::new(None),
            pending: Mutex::new(None),
            send: Box::new(|_| panic!("expired code")),
        };
        let mut headers = HeaderMap::new();
        headers.insert("host", session.address.parse().unwrap());
        headers.insert("origin", "http://127.0.0.1:9000".parse().unwrap());
        headers.insert("x-woche-phone", "expired".parse().unwrap());
        let reply = tauri::async_runtime::block_on(request(
            State(Arc::new(session)),
            ConnectInfo("127.0.0.1:1024".parse().unwrap()),
            headers,
            Json(json!({})),
        ));
        assert_eq!(reply.unwrap_err(), StatusCode::FORBIDDEN);
    }
}
