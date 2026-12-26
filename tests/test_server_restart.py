"""Veralteter lokaler Server: start.bat/serve.ps1 ersetzt einen Server aus einem
älteren serve.ps1, beenden.ps1 beendet wirklich, und die Seite sagt es, wenn
die App nicht starten kann.

Hintergrund: Ein per Autostart laufender Server behält die Datei-Whitelist
seines serve.ps1. Kommt mit einem Update ein neues Modul unter js/ hinzu,
antwortet er dafür 404 und die App startet nicht (nur statische Platzhalter).
"""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

from conftest import ROOT, STORAGE_KEY, make_state, stop_server, task, wait_health


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def server_env() -> dict:
    env = dict(os.environ)
    env["WOCHE_SHARED_STATE"] = "off"
    env["WOCHE_DATA_DIR"] = tempfile.mkdtemp(prefix="woche-test-data-")
    return env


def run_serve(script: Path, port: int, wait: bool = False, extra_env: dict | None = None) -> subprocess.Popen:
    env = server_env()
    if extra_env:
        env.update(extra_env)
    proc = subprocess.Popen(
        ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(script),
         "-Port", str(port), "-NoBrowser"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env,
    )
    if wait:
        proc.wait(60)
    return proc


def health(port: int) -> dict:
    with urllib.request.urlopen(f"http://127.0.0.1:{port}/__health", timeout=2) as response:
        return json.loads(response.read().decode("utf-8"))


def build_of(script: Path) -> str:
    return hashlib.sha256(script.read_bytes()).hexdigest()[:16]


def old_copy_of_serve() -> Path:
    """A serve.ps1 that differs in one comment line: same behaviour, another build."""
    folder = Path(tempfile.mkdtemp(prefix="woche-old-serve-"))
    win_dir = folder / "windows"
    win_dir.mkdir()
    script = win_dir / "serve.ps1"
    script.write_text((ROOT / "windows" / "serve.ps1").read_text(encoding="utf-8") + "\n# older build\n", encoding="utf-8")
    return script


def test_health_reports_the_build_of_serve_ps1():
    port = free_port()
    proc = run_serve(ROOT / "windows" / "serve.ps1", port)
    base = f"http://127.0.0.1:{port}"
    try:
        wait_health(base, proc=proc)
        assert health(port)["build"] == build_of(ROOT / "windows" / "serve.ps1")
    finally:
        stop_server(base, proc)


def test_server_starts_under_foreign_psmodulepath(tmp_path: Path):
    """GitHub Actions startet pytest unter pwsh (PS 7), wodurch PSModulePath
    zuerst PS-7-Module enthält; serve.ps1 unter powershell.exe (5.1) darf daran
    nicht scheitern."""
    fake_mod = tmp_path / "ps7_modules" / "Microsoft.PowerShell.Utility"
    fake_mod.mkdir(parents=True)
    (fake_mod / "bad.dll").write_text("not a net48 assembly", encoding="utf-8")
    (fake_mod / "Microsoft.PowerShell.Utility.psd1").write_text(
        "@{ ModuleVersion = '7.0.0.0'; RootModule = 'bad.dll'; FunctionsToExport = @('Get-FileHash') }",
        encoding="utf-8",
    )
    existing_path = os.environ.get("PSModulePath", "")
    polluted = f"{fake_mod.parent};{existing_path}" if existing_path else str(fake_mod.parent)
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    proc = run_serve(ROOT / "windows" / "serve.ps1", port, extra_env={"PSModulePath": polluted})
    try:
        wait_health(base, proc=proc)
        assert health(port)["build"] == build_of(ROOT / "windows" / "serve.ps1")
    finally:
        stop_server(base, proc)


def test_outdated_server_is_replaced_on_start():
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    old = old_copy_of_serve()
    old_proc = run_serve(old, port)
    new_proc = None
    try:
        wait_health(base, proc=old_proc)
        assert health(port)["build"] == build_of(old)
        new_proc = run_serve(ROOT / "windows" / "serve.ps1", port)
        # The old server is asked to stop and the new one takes the same port (same origin).
        old_proc.wait(20)
        deadline = time.time() + 20
        while time.time() < deadline:
            try:
                if health(port)["build"] == build_of(ROOT / "windows" / "serve.ps1"):
                    break
            except Exception:
                pass
            time.sleep(0.2)
        assert health(port)["build"] == build_of(ROOT / "windows" / "serve.ps1")
        assert new_proc.poll() is None, "the new server must keep running"
    finally:
        stop_server(base, new_proc or old_proc)
        if old_proc.poll() is None:
            old_proc.kill()
        shutil.rmtree(old.parent.parent, ignore_errors=True)


def test_current_server_is_reused():
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    first = run_serve(ROOT / "windows" / "serve.ps1", port)
    try:
        wait_health(base, proc=first)
        second = run_serve(ROOT / "windows" / "serve.ps1", port, wait=True)
        assert second.returncode == 0
        assert first.poll() is None, "a server of the same build must not be restarted"
    finally:
        stop_server(base, first)


def test_beenden_stops_the_server():
    port = free_port()
    base = f"http://127.0.0.1:{port}"
    proc = run_serve(ROOT / "windows" / "serve.ps1", port)
    try:
        wait_health(base, proc=proc)
        result = subprocess.run(
            ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "windows" / "beenden.ps1"),
             "-Port", str(port)], capture_output=True, text=True, timeout=60)
        assert "wurde beendet" in result.stdout
        proc.wait(20)
    finally:
        if proc.poll() is None:
            stop_server(base, proc)


# --- Hinweis, wenn die App nicht starten kann -------------------------------------

def test_missing_module_shows_a_start_hint(context, server):
    page = context.new_page()
    page.route("**/js/plan-impact.js", lambda route: route.fulfill(status=404, body="Not Found"))
    page.goto(f"{server}/")
    page.wait_for_selector("#bootError", state="visible", timeout=10000)
    text = page.text_content("#bootError")
    assert "woche. konnte nicht starten." in text
    assert "beenden.bat" in text and "start.bat" in text
    assert "Deine Daten sind davon nicht betroffen." in text
    assert page.evaluate("typeof window.renderAll") == "undefined"


def test_normal_start_shows_no_hint(context, server):
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{server}/")
    page.evaluate("([k, v]) => localStorage.setItem(k, v)", [STORAGE_KEY, json.dumps(make_state([task("a", "2026-11-18")]))])
    page.reload()
    page.wait_for_function("typeof window.renderAll === 'function'")
    page.wait_for_timeout(300)
    assert page.is_hidden("#bootError")
    assert not errors
