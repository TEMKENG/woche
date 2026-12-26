"""Gemeinsame Fixtures für die woche.-Testsuite.

Startet windows/serve.ps1 einmal pro Testlauf auf einem eigenen Port und liefert
für jeden Test einen frischen Browser-Kontext (eigener localStorage,
Zeitzone Europe/Berlin, Sprache de-DE).
"""
from __future__ import annotations

import json
import os
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import pytest
from playwright.sync_api import Browser, Page, sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def _free_test_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


PORT = int(os.environ["WOCHE_TEST_PORT"]) if os.environ.get("WOCHE_TEST_PORT") else _free_test_port()
BASE = f"http://127.0.0.1:{PORT}"
STORAGE_KEY = "woche.tracker.v1"
DEVICE_KEY = "woche.device.v1"
CHANNEL = os.environ.get("WOCHE_BROWSER", "msedge")  # msedge | chrome | chromium


def start_server(port: int, env: dict | None = None) -> subprocess.Popen:
    """Startet windows/serve.ps1. Der gemeinsame Speicher (/api/state) ist für Tests
    standardmäßig aus und zeigt nie auf die echte Datei unter %LOCALAPPDATA%;
    test_shared_state.py schaltet ihn mit eigenem Datenordner ein."""
    server_env = dict(os.environ)
    server_env["WOCHE_SHARED_STATE"] = "off"
    server_env["WOCHE_DATA_DIR"] = tempfile.mkdtemp(prefix="woche-test-data-")
    server_env.update(env or {})
    proc = subprocess.Popen(
        ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass",
         "-File", str(ROOT / "windows" / "serve.ps1"), "-Port", str(port), "-NoBrowser"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=server_env,
    )
    return proc


_LOCAL_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def wait_health(base: str, timeout: float = 60.0, proc: subprocess.Popen | None = None) -> None:
    """Ein kalter CI-Runner braucht für den PowerShell-Start oft länger als lokal.
    Beendet sich der Prozess vorzeitig, sofort mit seiner Ausgabe abbrechen."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        if proc is not None and proc.poll() is not None:
            output = ""
            if proc.stdout is not None:
                raw = proc.stdout.read()
                output = raw.decode("utf-8", "replace") if isinstance(raw, bytes) else str(raw)
            raise RuntimeError(
                f"Server unter {base} vorzeitig beendet (Code {proc.returncode}):\n{output.strip()}"
            )
        try:
            with _LOCAL_OPENER.open(f"{base}/__health", timeout=1) as r:
                if r.status == 200:
                    return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError(f"Server unter {base} antwortet nicht")


def stop_server(base: str, proc: subprocess.Popen | None = None) -> None:
    try:
        req = urllib.request.Request(f"{base}/__shutdown", method="POST",
                                     headers={"X-Woche-Shutdown": "1", "Origin": base})
        _LOCAL_OPENER.open(req, timeout=2)
    except Exception:
        pass
    if proc is not None:
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()


@pytest.fixture(scope="session")
def server():
    proc = start_server(PORT)
    try:
        wait_health(BASE, proc=proc)
    except Exception:
        stop_server(BASE, proc)
        raise
    yield BASE
    stop_server(BASE, proc)


@pytest.fixture(scope="session")
def playwright_instance():
    """Eine Playwright-Instanz für den ganzen Lauf; eine zweite im selben
    Prozess scheitert, deshalb starten auch Mehrbrowser-Tests hier."""
    with sync_playwright() as pw:
        yield pw


@pytest.fixture(scope="session")
def browser(playwright_instance) -> Browser:
    kwargs = {} if CHANNEL == "chromium" else {"channel": CHANNEL}
    b = playwright_instance.chromium.launch(**kwargs)
    yield b
    b.close()


@pytest.fixture()
def context(browser, server):
    ctx = browser.new_context(timezone_id="Europe/Berlin", locale="de-DE",
                              viewport={"width": 1440, "height": 1000})
    yield ctx
    ctx.close()


@pytest.fixture()
def page(context) -> Page:
    pg = context.new_page()
    pg.errors = []  # type: ignore[attr-defined]
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))  # type: ignore[attr-defined]
    return pg


def open_app(page: Page, state: dict | None = None, raw: str | None = None,
             query: str = "") -> Page:
    """Öffnet die App; optional mit vorbelegtem localStorage."""
    page.goto(f"{BASE}/{query}")
    if state is not None or raw is not None:
        value = raw if raw is not None else json.dumps(state)
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [STORAGE_KEY, value])
        page.reload()
    assert page.evaluate("typeof window.renderAll === 'function'")
    return page


def wait_for_condition(page: Page, expression: str, arg=None, timeout: float = 5) -> None:
    deadline = time.monotonic() + timeout
    while True:
        result = page.evaluate(expression, arg) if arg is not None else page.evaluate(expression)
        if result:
            return
        if time.monotonic() >= deadline:
            raise AssertionError(f"Browser condition did not become true: {expression}")
        page.wait_for_timeout(50)


def show_view(page: Page, view: str) -> None:
    page.click(f".view-tab[data-view='{view}']")
    page.wait_for_timeout(150)


def confirm_completion(page: Page, duration: str | None = "30") -> None:
    """Bestätigt den verpflichtenden Zeiterfassungs-Dialog beim Abschließen."""
    page.wait_for_selector("#completeTaskDialog[open]")
    if duration is not None:
        page.fill("#completeDurationInput", duration)
    page.click("#completeConfirmBtn")
    page.wait_for_selector("#completeTaskDialog", state="hidden")


def task(id: str, day: str, **kw) -> dict:
    base = {"id": id, "title": f"Aufgabe {id}", "notes": "", "day": day,
            "category": "arbeit", "priority": "normal", "estimate": 30,
            "spent": 0, "done": False, "completedAt": None,
            "createdAt": 1_700_000_000_000}
    base.update(kw)
    return base


def make_state(tasks: list[dict], sessions: list[dict] | None = None, **kw) -> dict:
    s = {"version": 1, "tasks": tasks, "sessions": sessions or [],
         "focusTaskId": None, "activeTimer": None, "isDemo": False}
    s.update(kw)
    return s


def stored(page: Page) -> dict | None:
    """Was die App gespeichert hat: das gemeinsame Dokument plus der
    gerätelokale Teil (laufender Timer, gewählter Fokus), der seit den
    Revisionen unter einem eigenen Schlüssel liegt."""
    raw = page.evaluate("k => localStorage.getItem(k)", STORAGE_KEY)
    if not raw:
        return None
    data = json.loads(raw)
    device_raw = page.evaluate("k => localStorage.getItem(k)", DEVICE_KEY)
    if device_raw:
        device = json.loads(device_raw)
        data["activeTimer"] = device.get("activeTimer")
        data["focusTaskId"] = device.get("focusTaskId")
    return data
