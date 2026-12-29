# Rust-Backend-Referenz (`src-tauri/src/`)

> Automatisch generiert aus `///`-Rustdoc-Kommentaren und `#[tauri::command]`-Signaturen durch `npm run docs:api`.

## `src-tauri/src/lib.rs`

### `fn state_pull(state: State<'_, AppState>, if_none_match: Option<String>) -> PullResult` *(Tauri Command)*

Pulls the current `state.json` snapshot, honoring `If-None-Match` ETag checks.

### `fn state_push(state: State<'_, AppState>, body: String, if_match: Option<String>) -> PushResult` *(Tauri Command)*

Atomically writes an updated `state.json` when `if_match` matches the current ETag.

### `fn list_backups(state: State<'_, AppState>) -> BackupListing` *(Tauri Command)*

Lists available rotating JSON backups in the local `backups/` directory.

### `fn read_backup(state: State<'_, AppState>, name: String) -> Result<Value, String>` *(Tauri Command)*

Reads a single validated backup file by exact filename (blocks path traversal).

### `fn quit_app(app: AppHandle)` *(Tauri Command)*

Gracefully terminates the desktop application process.

### `fn run()`

## `src-tauri/src/main.rs`

*Einstiegspunkt (`main.rs` ruft `woche_lib::run()` auf).*

## `src-tauri/src/phone.rs`

### `struct Phone(Mutex<Option<Server>>)`

### `fn phone_stop(phone: tauri::State<'_, Phone>)` *(Tauri Command)*

### `fn phone_reply(phone: tauri::State<'_, Phone>, id: String, result: Value)` *(Tauri Command)*

## `src-tauri/src/storage.rs`

### `enum PullResult`

### `enum PushResult`

### `struct BackupEntry`

### `struct BackupListing`

### `struct StateStore`

### `fn new(data_dir: PathBuf) -> Self`

### `fn pull(&self, if_none_match: Option<&str>) -> PullResult`

### `fn push(&self, body: &str, if_match: Option<&str>) -> PushResult`

### `fn list_backups(&self) -> BackupListing`

### `fn read_backup(&self, name: &str) -> Result<Value, String>`

### `fn replace_file(temp: &Path, dest: &Path) -> std::io::Result<()>`

Replaces `dest` with `temp` in one step. `std::fs::rename` replaces an
existing destination on every platform (on Windows via MoveFileExW with
MOVEFILE_REPLACE_EXISTING), so there is never a moment without a
state.json. Deleting first would open exactly that gap: a crash or a
concurrent reader would then see an empty store.

### `fn compute_etag(bytes: &[u8]) -> String`

### `fn validate_state_document(bytes: &[u8]) -> Option<String>`

### `fn is_valid_backup_name(name: &str) -> bool`

