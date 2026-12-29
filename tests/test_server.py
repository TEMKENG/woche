"""serve.ps1: Routen, Pfadprüfung, Shutdown-Schutz, Header, Port-Ausweichen.

xfail(strict=True) = belegter Befund, siehe tests/BERICHT.md.
"""
import http.server
import socket
import threading
import time

import pytest

from conftest import BASE, PORT, ROOT, start_server, stop_server, wait_health

CRLF = "\r\n"
HEALTH_REQUEST = f"GET /__health HTTP/1.1{CRLF}Host: 127.0.0.1:{PORT}{CRLF}{CRLF}"


def raw_request(request: str, port: int = PORT, timeout: float = 3.0) -> tuple[int, str, str]:
    with socket.create_connection(("127.0.0.1", port), timeout=timeout) as s:
        s.sendall(request.encode("ascii"))
        data = b""
        while True:
            chunk = s.recv(65536)
            if not chunk:
                break
            data += chunk
    head, _, body = data.decode("utf-8", "replace").partition(CRLF + CRLF)
    # Leere Antwort: der Server hat die Verbindung ohne Antwort geschlossen (Status 0).
    status = int(head.split(" ")[1]) if head.startswith("HTTP/") else 0
    return status, head, body


def get(path: str, host: str | None = None, method: str = "GET", port: int = PORT) -> tuple[int, str, str]:
    host = host or f"127.0.0.1:{port}"
    request = f"{method} {path} HTTP/1.1{CRLF}Host: {host}{CRLF}Connection: close{CRLF}{CRLF}"
    return raw_request(request, port=port)


def test_health(server):
    status, _, body = get("/__health")
    assert status == 200 and '"app":"woche"' in body


@pytest.mark.parametrize("path", [
    "/../../Windows/win.ini",
    "/..%2f..%2f..%2fWindows%2fwin.ini",
    "/%2e%2e/%2e%2e/%2e%2e/Windows/win.ini",
    "/..\\..\\..\\Windows\\win.ini",
    "/../" + ROOT.name + "-x/index.html",
    "/C:/Windows/win.ini",
    "//127.0.0.1/c$/Windows/win.ini",
])
def test_path_traversal_blocked(server, path):
    status, _, body = get(path)
    assert status in (0, 400, 403, 404), (status, body[:80])
    assert "[fonts]" not in body.lower()


def test_shutdown_requires_post_and_header(server):
    assert get("/__shutdown")[0] == 403
    headers = [f"Host: 127.0.0.1:{PORT}", "Content-Length: 0"]
    assert raw_request(CRLF.join(["POST /__shutdown HTTP/1.1", *headers, "", ""]))[0] == 403
    headers.append("X-Woche-Shutdown: 1")
    assert raw_request(CRLF.join(["POST /__shutdown HTTP/1.1", *headers, "", ""]))[0] == 403
    headers.append("Origin: http://evil.example")
    assert raw_request(CRLF.join(["POST /__shutdown HTTP/1.1", *headers, "", ""]))[0] == 403
    assert get("/__health")[0] == 200


def test_preflight_is_rejected(server):
    req = CRLF.join([
        "OPTIONS /__shutdown HTTP/1.1", f"Host: 127.0.0.1:{PORT}", "Origin: http://evil.example",
        "Access-Control-Request-Method: POST", "Access-Control-Request-Headers: x-woche-shutdown",
    ]) + CRLF + CRLF
    status, head, _ = raw_request(req)
    assert status >= 400 and "access-control-allow" not in head.lower()


def test_foreign_page_cannot_shut_down(browser, server):
    """Eine Seite auf einem anderen Origin versucht den Shutdown per fetch."""
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), http.server.SimpleHTTPRequestHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    ctx = browser.new_context()
    pg = ctx.new_page()
    pg.goto(f"http://127.0.0.1:{httpd.server_address[1]}/")
    result = pg.evaluate("""url => fetch(url, {method: 'POST', headers: {'X-Woche-Shutdown': '1'}})
        .then(() => 'durchgekommen').catch(() => 'blockiert')""", f"{BASE}/__shutdown")
    ctx.close()
    httpd.shutdown()
    assert result == "blockiert"
    assert get("/__health")[0] == 200


def test_security_headers(server):
    _, head, _ = get("/")
    h = head.lower()
    assert "content-security-policy" in h and ("x-frame-options" in h or "frame-ancestors" in h)
    assert "referrer-policy: no-referrer" in h
    assert "x-content-type-options: nosniff" in h
    assert "script-src 'self'" in h


def test_foreign_host_header_rejected(server):
    assert get("/", host="evil.example")[0] in (400, 403, 421)


def test_internal_files_not_served(server):
    assert get("/windows/serve.ps1")[0] == 404
    assert get("/serve.ps1")[0] == 404
    assert get("/tests/conftest.py")[0] == 404
    assert get("/package.json")[0] == 404


BROWSER_MODULES = ["app", "validation", "rich-editor", "icons", "date-utils", "schema-registry", "state-model", "utils", "insights", "time-entries", "quick-entry", "day-clock", "leftover-triage", "recurrence", "calendar", "free-time", "availability", "day-band", "ics-bridge", "focus-resonance", "week-plan", "focus-policy", "ideas", "deadline", "sync-merge", "shared-store", "category-search", "plan-impact", "rhythm-memory", "leporello", "boot-check", "bow-wave", "goals", "goal-runway", "goal-dashboard", "goal-dashboard-view", "release-check"]


@pytest.mark.parametrize("name", BROWSER_MODULES)
def test_browser_modules_are_served(server, name):
    status, head, body = get(f"/js/{name}.js")
    assert status == 200
    assert "javascript" in head.lower()
    assert body


@pytest.mark.parametrize("name", BROWSER_MODULES)
def test_old_module_paths_are_gone(server, name):
    """Nach dem Umzug nach js/ liefert der Server unter dem alten Pfad nichts mehr aus."""
    assert get(f"/{name}.js")[0] == 404


def test_every_module_in_js_is_whitelisted():
    on_disk = sorted(p.stem for p in (ROOT / "js").glob("*.js"))
    assert on_disk == sorted(BROWSER_MODULES)
    assert not list(ROOT.glob("*.js")), "Anwendungscode gehört nach js/"


def test_shutdown_accepts_same_origin():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = f"http://127.0.0.1:{port}"
    proc = start_server(port)
    try:
        wait_health(base, proc=proc)
        req = CRLF.join([
            "POST /__shutdown HTTP/1.1",
            f"Host: 127.0.0.1:{port}",
            f"Origin: {base}",
            "Sec-Fetch-Site: same-origin",
            "X-Woche-Shutdown: 1",
            "Content-Length: 0",
            "",
            "",
        ])
        assert raw_request(req, port=port)[0] == 200
        proc.wait(timeout=10)
        assert proc.returncode == 0
    finally:
        stop_server(base, proc)


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B18: eine hängende Verbindung blockiert den Server für 5 Sekunden")
def test_stalled_client_does_not_block(server):
    stalled = socket.create_connection(("127.0.0.1", PORT))
    time.sleep(0.3)
    t0 = time.time()
    try:
        raw_request(HEALTH_REQUEST, timeout=15)
    finally:
        stalled.close()
    elapsed = time.time() - t0
    print(f"Antwortzeit mit hängender Verbindung: {elapsed:.1f} s")
    assert elapsed < 1.0


def _start_on_blocked_port(port: int):
    blocker = socket.socket()
    blocker.bind(("127.0.0.1", port))
    blocker.listen(1)
    proc = start_server(port)
    wait_health(f"http://127.0.0.1:{port + 1}", timeout=20, proc=proc)
    return blocker, proc


def test_port_fallback_changes_origin(browser):
    """B12 Ist-Verhalten: ist der Port belegt, weicht der Server still auf den nächsten aus."""
    port = 4340
    blocker, proc = _start_on_blocked_port(port)
    try:
        assert get("/__health", port=port + 1)[0] == 200
    finally:
        blocker.close()
        stop_server(f"http://127.0.0.1:{port + 1}", proc)


@pytest.mark.xfail(strict=True, raises=AssertionError, reason="B12: App warnt nicht, wenn sie nicht auf dem Stamm-Port 4173 läuft")
def test_app_warns_on_unexpected_port(browser):
    port = 4350
    blocker, proc = _start_on_blocked_port(port)
    try:
        ctx = browser.new_context()
        pg = ctx.new_page()
        pg.goto(f"http://127.0.0.1:{port + 1}/")
        pg.wait_for_timeout(1200)
        text = pg.evaluate("document.body.innerText")
        ctx.close()
    finally:
        blocker.close()
        stop_server(f"http://127.0.0.1:{port + 1}", proc)
    assert "4173" in text or "anderen Port" in text
