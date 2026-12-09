"""Gemeinsamer lokaler Datenspeicher (Stufe 2): GET/PUT /api/state in serve.ps1.

Jeder Test startet einen eigenen Server mit eigenem Datenordner (tmp_path),
die echte Datei unter %LOCALAPPDATA% wird nie berührt. Die Mehrbrowser-Tests
nutzen zwei verschiedene installierte Browser (Edge und Chrome) mit
getrennten Profilen, also getrenntem localStorage.
"""
from __future__ import annotations

import json
import socket

import pytest
from conftest import make_state, start_server, stop_server, task, wait_for_condition, wait_health

CRLF = "\r\n"


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


@pytest.fixture()
def shared_server(tmp_path):
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    proc = start_server(port, env={"WOCHE_SHARED_STATE": "on", "WOCHE_DATA_DIR": str(tmp_path / "data"),
                                   "WOCHE_BACKUP_INTERVAL_SECONDS": "0"})
    try:
        wait_health(base, proc=proc)
    except Exception:
        stop_server(base, proc)
        raise
    yield {"port": port, "base": base, "dir": tmp_path / "data"}
    stop_server(base, proc)


def request(port: int, method: str, path: str, body: bytes = b"", headers: dict | None = None,
            client: bool = True, origin: bool = True) -> tuple[int, dict, bytes]:
    lines = [f"{method} {path} HTTP/1.1", f"Host: 127.0.0.1:{port}", "Connection: close"]
    all_headers = {}
    if client:
        all_headers["X-Woche-Client"] = "1"
    if origin:
        all_headers["Origin"] = f"http://127.0.0.1:{port}"
    if body or method == "PUT":
        all_headers["Content-Type"] = "application/json"
        all_headers["Content-Length"] = str(len(body))
    all_headers.update(headers or {})
    lines += [f"{k}: {v}" for k, v in all_headers.items()]
    raw = (CRLF.join(lines) + CRLF + CRLF).encode("ascii") + body
    with socket.create_connection(("127.0.0.1", port), timeout=10) as sock:
        sock.sendall(raw)
        data = b""
        while True:
            chunk = sock.recv(65536)
            if not chunk:
                break
            data += chunk
    head, _, payload = data.partition(b"\r\n\r\n")
    head_lines = head.decode("ascii", "replace").split(CRLF)
    status = int(head_lines[0].split(" ")[1])
    parsed = {}
    for line in head_lines[1:]:
        key, _, value = line.partition(":")
        parsed[key.strip().lower()] = value.strip()
    return status, parsed, payload


def doc(*tasks) -> bytes:
    return json.dumps(make_state(list(tasks))).encode("utf-8")


# --- API ------------------------------------------------------------------------

def test_empty_state_has_etag_and_null_body(shared_server):
    status, headers, body = request(shared_server["port"], "GET", "/api/state")
    assert status == 200 and body == b"null" and headers["etag"] == '"empty"'


def test_put_creates_file_and_get_returns_it(shared_server):
    port = shared_server["port"]
    status, headers, _ = request(port, "PUT", "/api/state", doc(task("a", "2026-11-09")), {"If-Match": '"empty"'})
    assert status == 200
    etag = headers["etag"]
    status, headers, body = request(port, "GET", "/api/state")
    assert status == 200 and headers["etag"] == etag
    assert json.loads(body)["tasks"][0]["id"] == "a"
    assert (shared_server["dir"] / "state.json").exists()
    assert not (shared_server["dir"] / "state.json.tmp").exists()
    status, _, body = request(port, "GET", "/api/state", headers={"If-None-Match": etag})
    assert status == 304 and body == b""


def test_stale_if_match_gets_412_with_current_version(shared_server):
    port = shared_server["port"]
    _, first, _ = request(port, "PUT", "/api/state", doc(task("a", "2026-11-09")), {"If-Match": '"empty"'})
    request(port, "PUT", "/api/state", doc(task("b", "2026-11-09")), {"If-Match": first["etag"]})
    status, headers, body = request(port, "PUT", "/api/state", doc(task("c", "2026-11-09")), {"If-Match": first["etag"]})
    assert status == 412
    assert json.loads(body)["tasks"][0]["id"] == "b"
    assert headers["etag"] != first["etag"]


@pytest.mark.parametrize("kwargs, expected", [
    ({"client": False}, 403),
    ({"origin": False}, 403),
    ({"headers": {"Origin": "http://evil.example", "If-Match": '"empty"'}}, 403),
    ({"headers": {"Sec-Fetch-Site": "cross-site", "If-Match": '"empty"'}}, 403),
    ({"headers": {}}, 428),
    ({"headers": {"If-Match": '"empty"', "Content-Type": "text/plain"}}, 415),
])
def test_write_protection(shared_server, kwargs, expected):
    status, _, _ = request(shared_server["port"], "PUT", "/api/state", doc(task("a", "2026-11-09")), **kwargs)
    assert status == expected
    assert not (shared_server["dir"] / "state.json").exists()


def test_read_needs_the_app_header(shared_server):
    assert request(shared_server["port"], "GET", "/api/state", client=False)[0] == 403


@pytest.mark.parametrize("body, needle", [
    (b"{kaputt", "JSON"),
    (b"[]", "Datenobjekt"),
    (b'{"tasks": 5}', "Aufgabenliste"),
    (b'{"version": 2, "tasks": []}', "Version"),
    (b'{"version": 1, "tasks": [], "categoryDefinitions": {}}', "categoryDefinitions"),
])
def test_invalid_documents_are_rejected(shared_server, body, needle):
    status, _, payload = request(shared_server["port"], "PUT", "/api/state", body, {"If-Match": '"empty"'})
    assert status == 400 and needle in json.loads(payload)["error"]


def test_body_size_is_limited(shared_server):
    port = shared_server["port"]
    lines = ["PUT /api/state HTTP/1.1", f"Host: 127.0.0.1:{port}", "X-Woche-Client: 1",
             f"Origin: http://127.0.0.1:{port}", "Content-Type: application/json",
             "If-Match: \"empty\"", f"Content-Length: {20 * 1024 * 1024}", "Connection: close"]
    with socket.create_connection(("127.0.0.1", port), timeout=10) as sock:
        sock.sendall((CRLF.join(lines) + CRLF + CRLF).encode("ascii"))
        reply = sock.recv(4096).decode("ascii", "replace")
    assert reply.startswith("HTTP/1.1 413")


def test_foreign_host_is_rejected(shared_server):
    port = shared_server["port"]
    raw = CRLF.join(["GET /api/state HTTP/1.1", "Host: evil.example", "X-Woche-Client: 1", "Connection: close", "", ""])
    with socket.create_connection(("127.0.0.1", port), timeout=5) as sock:
        sock.sendall(raw.encode("ascii"))
        assert sock.recv(4096).startswith(b"HTTP/1.1 421")


def test_backups_are_kept_and_readable(shared_server):
    port = shared_server["port"]
    _, h1, _ = request(port, "PUT", "/api/state", doc(task("erste", "2026-11-09")), {"If-Match": '"empty"'})
    request(port, "PUT", "/api/state", doc(task("zweite", "2026-11-09")), {"If-Match": h1["etag"]})
    status, _, body = request(port, "GET", "/api/backups")
    listing = json.loads(body)
    assert status == 200 and len(listing["backups"]) == 1
    name = listing["backups"][0]["name"]
    status, _, body = request(port, "GET", f"/api/backups/{name}")
    assert status == 200 and json.loads(body)["tasks"][0]["id"] == "erste"
    assert request(port, "GET", "/api/backups/..%2fstate.json")[0] == 404


def test_api_is_off_when_disabled(server):
    """Der Server der übrigen Tests läuft mit WOCHE_SHARED_STATE=off: die App bleibt rein lokal."""
    from conftest import PORT
    assert request(PORT, "GET", "/api/state")[0] == 404


# --- Zwei echte Browser --------------------------------------------------------

@pytest.fixture()
def two_browsers(playwright_instance):
    launched = []
    for channel in ("msedge", "chrome"):
        try:
            launched.append(playwright_instance.chromium.launch(channel=channel))
        except Exception as error:  # pragma: no cover - abhängig von der Maschine
            for item in launched:
                item.close()
            pytest.skip(f"Browser {channel} nicht verfügbar: {error}")
    contexts = [b.new_context(timezone_id="Europe/Berlin", locale="de-DE") for b in launched]
    yield contexts
    for item in launched:
        item.close()


def boot(context, base, state=None):
    page = context.new_page()
    page.goto(f"{base}/?week=2026-11-09")
    if state is not None:
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", ["woche.tracker.v1", json.dumps(state)])
        page.reload()
    wait_for_condition(page, "() => window.sharedSync && window.sharedSync.status !== 'pending'")
    page.evaluate("syncSharedNow()")
    return page


def server_doc(shared_server):
    return json.loads(request(shared_server["port"], "GET", "/api/state")[2])


def test_edge_and_chrome_share_one_state(shared_server, two_browsers):
    edge_ctx, chrome_ctx = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("a", "2026-11-09", title="Aus Edge")]))
    assert edge.evaluate("sharedSync.status") == "connected"
    chrome = boot(chrome_ctx, shared_server["base"])
    # Chrome zeigte nur die unberührte Beispielwoche: die gemeinsamen Daten ersetzen sie.
    assert chrome.evaluate("taskById('a') && taskById('a').title") == "Aus Edge"
    assert chrome.evaluate("state.tasks.some((t) => t.id.startsWith('seed-'))") is False
    assert [t["id"] for t in server_doc(shared_server)["tasks"]] == ["a"]


def test_concurrent_changes_in_two_browsers_are_merged(shared_server, two_browsers):
    edge_ctx, chrome_ctx = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("a", "2026-11-09", title="Start")]))
    chrome = boot(chrome_ctx, shared_server["base"])
    # Beide ändern dasselbe Objekt, bevor sie voneinander wissen.
    edge.evaluate("() => { taskById('a').title = 'Titel aus Edge'; saveState({ push: false }); }")
    chrome.evaluate("() => { taskById('a').notes = 'Notiz aus Chrome'; saveState({ push: false }); }")
    edge.evaluate("syncSharedNow()")
    chrome.evaluate("syncSharedNow()")     # 412 → zusammenführen → erneut schreiben
    edge.evaluate("syncSharedNow()")
    saved = server_doc(shared_server)["tasks"][0]
    assert (saved["title"], saved["notes"]) == ("Titel aus Edge", "Notiz aus Chrome")
    for page in (edge, chrome):
        assert page.evaluate("[taskById('a').title, taskById('a').notes]") == ["Titel aus Edge", "Notiz aus Chrome"]


def test_deletion_in_one_browser_is_not_undone_by_the_other(shared_server, two_browsers):
    edge_ctx, chrome_ctx = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("a", "2026-11-09"), task("b", "2026-11-09")]))
    chrome = boot(chrome_ctx, shared_server["base"])
    edge.evaluate("() => { state.tasks = state.tasks.filter((t) => t.id !== 'a'); saveState(); }")
    edge.evaluate("syncSharedNow()")
    chrome.evaluate("() => { taskById('b').notes = 'weiter'; saveState({ push: false }); }")
    chrome.evaluate("syncSharedNow()")
    edge.evaluate("syncSharedNow()")
    assert [t["id"] for t in server_doc(shared_server)["tasks"]] == ["b"]
    assert chrome.evaluate("taskById('a')") is None
    assert edge.evaluate("taskById('b').notes") == "weiter"


def test_stale_dialog_in_other_browser_does_not_resurrect(shared_server, two_browsers):
    edge_ctx, chrome_ctx = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("a", "2026-11-09"), task("b", "2026-11-09")]))
    chrome = boot(chrome_ctx, shared_server["base"])
    chrome.evaluate("openTaskDialog('a')")
    edge.evaluate("() => { state.tasks = state.tasks.filter((t) => t.id !== 'a'); saveState(); }")
    edge.evaluate("syncSharedNow()")
    chrome.evaluate("syncSharedNow()")
    chrome.click("#saveTaskBtn")
    assert chrome.get_attribute("#taskConflict", "data-tone") == "deleted"
    chrome.evaluate("syncSharedNow()")
    assert [t["id"] for t in server_doc(shared_server)["tasks"]] == ["b"]


def test_timer_stays_in_its_browser(shared_server, two_browsers):
    edge_ctx, chrome_ctx = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("a", "2026-11-09")]))
    chrome = boot(chrome_ctx, shared_server["base"])
    edge.evaluate("() => { state.activeTimer = { taskId: 'a', startedAt: Date.now() }; saveState(); }")
    edge.evaluate("syncSharedNow()")
    chrome.evaluate("syncSharedNow()")
    assert "activeTimer" not in server_doc(shared_server)
    assert chrome.evaluate("state.activeTimer") is None


def test_backup_can_be_restored_from_the_menu(shared_server, two_browsers):
    edge_ctx, _ = two_browsers
    edge = boot(edge_ctx, shared_server["base"], make_state([task("alt", "2026-11-09", title="Alter Stand")]))
    edge.evaluate("() => { state.tasks = [];  saveState(); }")
    edge.evaluate("syncSharedNow()")
    assert server_doc(shared_server)["tasks"] == []
    edge.click("#menuBtn")
    edge.click("#backupsMenuItem")
    edge.locator("#backupDialog").wait_for(state="visible")
    edge.locator("[data-backup]").last.click()
    edge.locator("#importPreviewDialog").wait_for(state="visible")
    assert edge.text_content("#importTaskCount") == "1"
    edge.click("#importConfirmBtn")
    edge.evaluate("syncSharedNow()")
    assert [t["title"] for t in server_doc(shared_server)["tasks"]] == ["Alter Stand"]


def test_app_keeps_working_when_server_file_api_is_missing(page):
    """Mit ausgeschaltetem Speicher (Testserver) meldet die App 'nur dieser Browser'."""
    from conftest import open_app
    open_app(page, make_state([task("a", "2026-11-09")]))
    wait_for_condition(page, "() => sharedSync.status === 'local'")
    page.click("#menuBtn")
    assert "Nur dieser Browser" in page.text_content("#syncStatus")
    assert page.locator("#backupsMenuItem").is_hidden()


def test_custom_categories_roundtrip_in_shared_document(shared_server):
    doc = {"version": 1, "tasks": [], "sessions": [], "ideas": [],
           "categoryDefinitions": [{"id": "cat-own", "label": "Eigene Kategorie", "archived": False}]}
    body = json.dumps(doc).encode("utf-8")
    port = shared_server["port"]
    assert request(port, "PUT", "/api/state", body, {"If-Match": '\"empty\"'})[0] == 200
    status, _, raw = request(port, "GET", "/api/state")
    assert status == 200
    assert json.loads(raw)["categoryDefinitions"] == doc["categoryDefinitions"]
