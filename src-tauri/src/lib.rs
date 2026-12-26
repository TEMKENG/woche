#[cfg(desktop)]
mod phone;
mod storage;

use serde_json::Value;
use std::path::PathBuf;
use storage::{BackupListing, PullResult, PushResult, StateStore};
use tauri::{AppHandle, Manager, State};

struct AppState {
    store: StateStore,
}

fn resolve_data_dir(app: &AppHandle) -> PathBuf {
    if let Ok(custom) = std::env::var("WOCHE_DATA_DIR") {
        if !custom.trim().is_empty() {
            return PathBuf::from(custom);
        }
    }

    // Desktop: keep 100% compatibility with serve.ps1 (%LOCALAPPDATA%\woche on Windows,
    // ~/Library/Application Support/woche on macOS, ~/.local/share/woche on Linux).
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        if let Ok(local_dir) = app.path().local_data_dir() {
            return local_dir.join("woche");
        }
    }

    app.path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
}

/// Pulls the current `state.json` snapshot, honoring `If-None-Match` ETag checks.
#[tauri::command]
fn state_pull(state: State<'_, AppState>, if_none_match: Option<String>) -> PullResult {
    state.store.pull(if_none_match.as_deref())
}

/// Atomically writes an updated `state.json` when `if_match` matches the current ETag.
#[tauri::command]
fn state_push(state: State<'_, AppState>, body: String, if_match: Option<String>) -> PushResult {
    state.store.push(&body, if_match.as_deref())
}

/// Lists available rotating JSON backups in the local `backups/` directory.
#[tauri::command]
fn list_backups(state: State<'_, AppState>) -> BackupListing {
    state.store.list_backups()
}

/// Reads a single validated backup file by exact filename (blocks path traversal).
#[tauri::command]
fn read_backup(state: State<'_, AppState>, name: String) -> Result<Value, String> {
    state.store.read_backup(&name)
}

/// Gracefully terminates the desktop application process.
#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default().plugin(tauri_plugin_opener::init());

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        builder = builder.plugin(tauri_plugin_process::init());
    }

    builder
        .setup(|app| {
            #[cfg(desktop)]
            app.manage(phone::Phone::default());
            let data_dir = resolve_data_dir(app.handle());
            app.manage(AppState {
                store: StateStore::new(data_dir),
            });

            // Only initialize the updater plugin when a valid signing public key is configured
            // (injected by the release workflow once TAURI_SIGNING_PUBLIC_KEY is set).
            #[cfg(not(any(target_os = "android", target_os = "ios")))]
            {
                let has_pubkey = app
                    .config()
                    .plugins
                    .0
                    .get("updater")
                    .and_then(|v| v.get("pubkey"))
                    .and_then(|v| v.as_str())
                    .map(|s| !s.trim().is_empty())
                    .unwrap_or(false);

                if has_pubkey {
                    app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
                }
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            state_pull,
            state_push,
            list_backups,
            read_backup,
            quit_app,
            #[cfg(desktop)]
            phone::phone_start,
            #[cfg(desktop)]
            phone::phone_reply,
            #[cfg(desktop)]
            phone::phone_stop,
        ])
        .run(tauri::generate_context!())
        .expect("error while running woche. application");
}
