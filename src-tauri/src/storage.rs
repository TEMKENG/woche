use chrono::{DateTime, Local, Utc};
use serde::Serialize;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

pub const MAX_BODY_BYTES: usize = 10 * 1024 * 1024;
const MAX_BACKUPS: usize = 30;
const DEFAULT_BACKUP_INTERVAL_SECS: u64 = 600;

#[derive(Debug, Serialize)]
#[serde(tag = "status", rename_all = "lowercase")]
pub enum PullResult {
    Changed { doc: Value, etag: String },
    Unchanged,
    Empty { etag: String },
    Corrupt { etag: String },
    Error { message: String },
}

#[derive(Debug, Serialize)]
#[serde(tag = "status", rename_all = "lowercase")]
pub enum PushResult {
    Ok { etag: String },
    Conflict { doc: Option<Value>, etag: String },
    Error { message: String },
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupEntry {
    pub name: String,
    pub size: u64,
    pub saved_at: String,
}

#[derive(Debug, Serialize)]
pub struct BackupListing {
    pub backups: Vec<BackupEntry>,
    pub file: String,
}

pub struct StateStore {
    data_dir: PathBuf,
    backup_interval_secs: u64,
}

impl StateStore {
    pub fn new(data_dir: PathBuf) -> Self {
        let backup_interval_secs = std::env::var("WOCHE_BACKUP_INTERVAL_SECONDS")
            .ok()
            .and_then(|v| v.parse::<u64>().ok())
            .unwrap_or(DEFAULT_BACKUP_INTERVAL_SECS);
        Self {
            data_dir,
            backup_interval_secs,
        }
    }

    fn state_file(&self) -> PathBuf {
        self.data_dir.join("state.json")
    }

    fn backup_dir(&self) -> PathBuf {
        self.data_dir.join("backups")
    }

    pub fn pull(&self, if_none_match: Option<&str>) -> PullResult {
        let state_file = self.state_file();
        if !state_file.exists() {
            let etag = "\"empty\"".to_string();
            if if_none_match == Some(etag.as_str()) {
                return PullResult::Unchanged;
            }
            return PullResult::Empty { etag };
        }

        let bytes = match fs::read(&state_file) {
            Ok(b) => b,
            Err(err) => {
                return PullResult::Error {
                    message: format!("Konnte state.json nicht lesen: {err}"),
                };
            }
        };

        let etag = compute_etag(&bytes);
        if if_none_match == Some(etag.as_str()) {
            return PullResult::Unchanged;
        }

        match serde_json::from_slice::<Value>(&bytes) {
            Ok(Value::Null) => PullResult::Empty { etag },
            Ok(doc) => PullResult::Changed { doc, etag },
            Err(_) => PullResult::Corrupt { etag },
        }
    }

    pub fn push(&self, body: &str, if_match: Option<&str>) -> PushResult {
        let bytes = body.as_bytes();
        if bytes.len() > MAX_BODY_BYTES {
            return PushResult::Error {
                message: "Der Datenbestand ist groesser als 10 MB.".to_string(),
            };
        }

        let Some(expected_etag) = if_match.filter(|s| !s.is_empty()) else {
            return PushResult::Error {
                message: "If-Match fehlt.".to_string(),
            };
        };

        let state_file = self.state_file();
        let existing_bytes = if state_file.exists() {
            match fs::read(&state_file) {
                Ok(b) => Some(b),
                Err(err) => {
                    return PushResult::Error {
                        message: format!("Konnte state.json nicht lesen: {err}"),
                    };
                }
            }
        } else {
            None
        };

        let current_etag = existing_bytes
            .as_deref()
            .map(compute_etag)
            .unwrap_or_else(|| "\"empty\"".to_string());

        if expected_etag != current_etag {
            let conflict_doc = match existing_bytes.as_deref() {
                None => None,
                Some(b) => match serde_json::from_slice::<Value>(b) {
                    Ok(Value::Null) => None,
                    Ok(v) => Some(v),
                    Err(_) => {
                        return PushResult::Error {
                            message: "Die gemeinsame Datei ist beschädigt.".to_string(),
                        };
                    }
                },
            };
            return PushResult::Conflict {
                doc: conflict_doc,
                etag: current_etag,
            };
        }

        if let Some(problem) = validate_state_document(bytes) {
            return PushResult::Error { message: problem };
        }

        if let Some(prev) = existing_bytes.as_deref() {
            let is_corrupt = validate_state_document(prev).is_some();
            if is_corrupt {
                let _ = self.save_backup(true, "corrupt");
            } else {
                let _ = self.save_backup(false, "state");
            }
        }

        if let Err(err) = self.write_state_atomically(bytes) {
            return PushResult::Error {
                message: format!("Speichern fehlgeschlagen: {err}"),
            };
        }

        PushResult::Ok {
            etag: compute_etag(bytes),
        }
    }

    pub fn list_backups(&self) -> BackupListing {
        let mut entries = Vec::new();
        let backup_dir = self.backup_dir();
        if let Ok(read_dir) = fs::read_dir(&backup_dir) {
            let mut files: Vec<(SystemTime, String, u64)> = read_dir
                .filter_map(|e| e.ok())
                .filter_map(|e| {
                    let name = e.file_name().to_string_lossy().to_string();
                    if !name.ends_with(".json") {
                        return None;
                    }
                    let meta = e.metadata().ok()?;
                    if !meta.is_file() {
                        return None;
                    }
                    let modified = meta.modified().unwrap_or(SystemTime::UNIX_EPOCH);
                    Some((modified, name, meta.len()))
                })
                .collect();

            files.sort_by(|a, b| b.0.cmp(&a.0));

            for (modified, name, size) in files {
                let saved_at: DateTime<Utc> = modified.into();
                entries.push(BackupEntry {
                    name,
                    size,
                    saved_at: saved_at.to_rfc3339(),
                });
            }
        }

        BackupListing {
            backups: entries,
            file: self.state_file().to_string_lossy().to_string(),
        }
    }

    pub fn read_backup(&self, name: &str) -> Result<Value, String> {
        if !is_valid_backup_name(name) {
            return Err("Ungueltiger Sicherungsname.".to_string());
        }
        let path = self.backup_dir().join(name);
        if !path.is_file() {
            return Err("Diese Sicherung gibt es nicht.".to_string());
        }
        let bytes = fs::read(&path).map_err(|e| format!("Lesen fehlgeschlagen: {e}"))?;
        serde_json::from_slice::<Value>(&bytes).map_err(|e| format!("Ungueltiges JSON: {e}"))
    }

    fn save_backup(&self, force: bool, label: &str) -> std::io::Result<()> {
        let state_file = self.state_file();
        if !state_file.exists() {
            return Ok(());
        }
        let backup_dir = self.backup_dir();
        fs::create_dir_all(&backup_dir)?;

        if !force {
            let newest_state = fs::read_dir(&backup_dir)?
                .filter_map(|e| e.ok())
                .filter(|e| {
                    let n = e.file_name().to_string_lossy().to_string();
                    n.starts_with("state-") && n.ends_with(".json")
                })
                .filter_map(|e| e.metadata().ok()?.modified().ok())
                .max();

            if let Some(latest) = newest_state {
                if let Ok(age) = SystemTime::now().duration_since(latest) {
                    if age < Duration::from_secs(self.backup_interval_secs) {
                        return Ok(());
                    }
                }
            }
        }

        let stamp = Local::now().format("%Y%m%d-%H%M%S-%3f");
        let target = backup_dir.join(format!("{label}-{stamp}.json"));
        fs::copy(&state_file, target)?;

        let mut all_backups: Vec<(SystemTime, PathBuf)> = fs::read_dir(&backup_dir)?
            .filter_map(|e| e.ok())
            .filter(|e| e.file_name().to_string_lossy().ends_with(".json"))
            .filter_map(|e| {
                let modified = e.metadata().ok()?.modified().unwrap_or(SystemTime::UNIX_EPOCH);
                Some((modified, e.path()))
            })
            .collect();

        all_backups.sort_by(|a, b| b.0.cmp(&a.0));
        for (_, old_path) in all_backups.into_iter().skip(MAX_BACKUPS) {
            let _ = fs::remove_file(old_path);
        }

        Ok(())
    }

    fn write_state_atomically(&self, bytes: &[u8]) -> std::io::Result<()> {
        fs::create_dir_all(&self.data_dir)?;
        let state_file = self.state_file();
        // A temp name of its own: serve.ps1 writes the same folder and uses
        // "state.json.tmp"; sharing the name would let one writer clobber the
        // other's half-written file.
        let temp_file = self
            .data_dir
            .join(format!("state.json.{}.tauri.tmp", std::process::id()));
        if let Err(error) = fs::write(&temp_file, bytes) {
            let _ = fs::remove_file(&temp_file);
            return Err(error);
        }
        replace_file(&temp_file, &state_file).inspect_err(|_| {
            let _ = fs::remove_file(&temp_file);
        })
    }
}

/// Replaces `dest` with `temp` in one step. `std::fs::rename` replaces an
/// existing destination on every platform (on Windows via MoveFileExW with
/// MOVEFILE_REPLACE_EXISTING), so there is never a moment without a
/// state.json. Deleting first would open exactly that gap: a crash or a
/// concurrent reader would then see an empty store.
fn replace_file(temp: &Path, dest: &Path) -> std::io::Result<()> {
    fs::rename(temp, dest)
}

pub fn compute_etag(bytes: &[u8]) -> String {
    let digest = Sha256::digest(bytes);
    let mut hex = String::with_capacity(34);
    hex.push('"');
    for byte in &digest[..16] {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{byte:02x}");
    }
    hex.push('"');
    hex
}

pub fn validate_state_document(bytes: &[u8]) -> Option<String> {
    let parsed: Value = match serde_json::from_slice(bytes) {
        Ok(v) => v,
        Err(_) => return Some("Kein gueltiges JSON.".to_string()),
    };
    let Some(obj) = parsed.as_object() else {
        return Some("Kein woche.-Datenobjekt.".to_string());
    };
    if !matches!(obj.get("tasks"), Some(Value::Array(_))) {
        return Some("Keine gueltige Aufgabenliste.".to_string());
    }
    for key in ["sessions", "ideas", "categoryDefinitions"] {
        if let Some(val) = obj.get(key) {
            if !val.is_array() {
                return Some(format!("Ungueltige Liste: {key}."));
            }
        }
    }
    if let Some(ver) = obj.get("version") {
        let ok = match ver {
            Value::Number(n) => n.as_u64() == Some(1),
            Value::String(s) => s == "1",
            _ => false,
        };
        if !ok {
            return Some("Version wird nicht unterstuetzt.".to_string());
        }
    }
    None
}

pub fn is_valid_backup_name(name: &str) -> bool {
    let rest = if let Some(r) = name.strip_prefix("state-") {
        r
    } else if let Some(r) = name.strip_prefix("corrupt-") {
        r
    } else {
        return false;
    };
    let Some(stem) = rest.strip_suffix(".json") else {
        return false;
    };
    let parts: Vec<&str> = stem.split('-').collect();
    if parts.len() != 3 {
        return false;
    }
    parts[0].len() == 8
        && parts[0].bytes().all(|b| b.is_ascii_digit())
        && parts[1].len() == 6
        && parts[1].bytes().all(|b| b.is_ascii_digit())
        && parts[2].len() == 3
        && parts[2].bytes().all(|b| b.is_ascii_digit())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    static COUNTER: AtomicUsize = AtomicUsize::new(0);

    fn temp_store() -> (StateStore, PathBuf) {
        let id = COUNTER.fetch_add(1, Ordering::Relaxed);
        let dir = std::env::temp_dir().join(format!("woche-tauri-test-{}-{id}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        (StateStore { data_dir: dir.clone(), backup_interval_secs: 0 }, dir)
    }

    #[test]
    fn pull_empty_then_push_and_conflict() {
        let (store, dir) = temp_store();
        match store.pull(None) {
            PullResult::Empty { etag } => assert_eq!(etag, "\"empty\""),
            other => panic!("Expected Empty, got {other:?}"),
        }

        let doc = r#"{"version":1,"tasks":[{"id":"t1","title":"Test"}],"sessions":[],"ideas":[],"categoryDefinitions":[{"id":"cat-own","label":"Eigene Kategorie","archived":false}]}"#;
        let etag1 = match store.push(doc, Some("\"empty\"")) {
            PushResult::Ok { etag } => etag,
            other => panic!("Expected Ok, got {other:?}"),
        };

        assert!(matches!(store.pull(Some(&etag1)), PullResult::Unchanged));

        // Stale ETag must return Conflict
        match store.push(doc, Some("\"stale\"")) {
            PushResult::Conflict { doc: Some(_), etag } => assert_eq!(etag, etag1),
            other => panic!("Expected Conflict, got {other:?}"),
        }

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn overwrite_replaces_in_place_and_leaves_no_temp_file() {
        let (store, dir) = temp_store();
        store.write_state_atomically(b"first").unwrap();
        // The second write must replace the existing file (no delete-then-rename gap).
        store.write_state_atomically(b"second").unwrap();
        assert_eq!(fs::read(store.state_file()).unwrap(), b"second");
        let leftovers: Vec<_> = fs::read_dir(&dir)
            .unwrap()
            .filter_map(|entry| entry.ok())
            .filter(|entry| entry.file_name().to_string_lossy().ends_with(".tmp"))
            .collect();
        assert!(leftovers.is_empty(), "temp files left behind: {leftovers:?}");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn rejects_invalid_backup_names() {
        assert!(is_valid_backup_name("state-20261124-230000-123.json"));
        assert!(is_valid_backup_name("corrupt-20261124-230000-001.json"));
        assert!(!is_valid_backup_name("../state.json"));
        assert!(!is_valid_backup_name("state-2026.json"));
        assert!(!is_valid_backup_name("other-20261124-230000-123.json"));
    }

    #[test]
    fn rejects_invalid_state_document() {
        assert!(validate_state_document(br#"{"version":1,"tasks":[],"categoryDefinitions":[]}"#).is_none());
        assert!(validate_state_document(br#"{"version":1,"tasks":[],"categoryDefinitions":{}}"#).is_some());
        assert!(validate_state_document(b"not json").is_some());
        assert!(validate_state_document(br#"{"version":1}"#).is_some());
        assert!(validate_state_document(br#"{"version":2,"tasks":[]}"#).is_some());
        assert!(validate_state_document(br#"{"version":1,"tasks":[],"sessions":[],"ideas":[]}"#).is_none());
    }
}
