"""Hinweis auf neue Versionen: In der App (Desktop ohne Updater, Android) fragt
woche. die neueste GitHub-Version ab und bietet bei Bedarf einen Link zur
Release-Seite an. Im Browser und offline passiert nichts.
"""
from __future__ import annotations

import json

import pytest

from conftest import open_app, wait_for_condition

API = "https://api.github.com/repos/TEMKENG/woche/releases/latest"
RELEASE_URL = "https://github.com/TEMKENG/woche/releases/tag/v0.2.0"

TAURI_STUB = """
window.__opened = null;
window.__TAURI__ = {
  app: { getVersion: async () => "0.1.1" },
  opener: { openUrl: async (url) => { window.__opened = url; } },
};
"""


@pytest.fixture()
def context(browser, server):
    # Der lokale Server erlaubt per CSP nur 'self'; in der App gilt die CSP aus
    # tauri.conf.json (mit api.github.com). Hier wird sie deshalb umgangen.
    ctx = browser.new_context(timezone_id="Europe/Berlin", locale="de-DE",
                              viewport={"width": 1440, "height": 1000}, bypass_csp=True)
    yield ctx
    ctx.close()


APK_URL = "https://github.com/TEMKENG/woche/releases/download/v0.2.0/woche-v0.2.0-android-arm64.apk"
ANDROID_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"


def route_release(page, tag: str, calls: list, assets: list | None = None) -> None:
    def handle(route):
        calls.append(route.request.url)
        route.fulfill(status=200, content_type="application/json",
                      body=json.dumps({"tag_name": tag, "html_url": RELEASE_URL,
                                       "draft": False, "prerelease": False,
                                       "assets": assets or []}))
    page.route(API, handle)


def test_version_compare(page):
    open_app(page)
    result = page.evaluate("""async () => {
      const { isNewerVersion } = await import('/js/release-check.js');
      return [
        isNewerVersion('v0.2.0', '0.1.1'), isNewerVersion('0.1.10', '0.1.9'),
        isNewerVersion('1.0.0', '0.9.9'), isNewerVersion('v0.1.1', '0.1.1'),
        isNewerVersion('0.1.0', '0.1.1'), isNewerVersion('kaputt', '0.1.1'),
      ];
    }""")
    assert result == [True, True, True, False, False, False]


def test_app_shows_notice_and_opens_release_page(page):
    calls: list = []
    page.add_init_script(TAURI_STUB)
    route_release(page, "v0.2.0", calls)
    open_app(page)
    wait_for_condition(page, "document.getElementById('toast').textContent.includes('0.2.0')", timeout=10)
    assert "Version 0.2.0 von woche. ist verfügbar." in page.text_content("#toast")
    page.click("#toast .toast-action")
    wait_for_condition(page, "window.__opened !== null")
    assert page.evaluate("window.__opened") == RELEASE_URL
    assert page.errors == []


def test_no_notice_when_up_to_date(page):
    calls: list = []
    page.add_init_script(TAURI_STUB)
    route_release(page, "v0.1.1", calls)
    open_app(page)
    wait_for_condition(page, "true")
    page.wait_for_timeout(5000)
    assert len(calls) == 1
    assert "verfügbar" not in (page.text_content("#toast") or "")


def test_browser_without_app_does_not_ask_github(page):
    calls: list = []
    route_release(page, "v0.2.0", calls)
    open_app(page)
    page.wait_for_timeout(5000)
    assert calls == []


def test_android_downloads_apk_directly(browser, server):
    ctx = browser.new_context(timezone_id="Europe/Berlin", locale="de-DE", user_agent=ANDROID_UA,
                              viewport={"width": 412, "height": 900}, bypass_csp=True)
    try:
        page = ctx.new_page()
        errors: list = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.add_init_script(TAURI_STUB)
        assets = [
            {"name": "woche_0.2.0_x64-setup.exe",
             "browser_download_url": "https://github.com/TEMKENG/woche/releases/download/v0.2.0/woche_0.2.0_x64-setup.exe"},
            {"name": "woche-v0.2.0-android-arm64.apk", "browser_download_url": APK_URL},
        ]
        route_release(page, "v0.2.0", [], assets)
        open_app(page)
        wait_for_condition(page, "document.getElementById('toast').textContent.includes('0.2.0')", timeout=10)
        assert page.text_content("#toast .toast-action") == "Update laden"
        page.click("#toast .toast-action")
        wait_for_condition(page, "window.__opened !== null")
        assert page.evaluate("window.__opened") == APK_URL
        wait_for_condition(page, "document.getElementById('toast').textContent.includes('Daten bleiben erhalten')")
        assert errors == []
    finally:
        ctx.close()


def test_apk_from_foreign_host_is_ignored(page):
    open_app(page)
    result = page.evaluate("""async () => {
      const { findAndroidApkUrl } = await import('/js/release-check.js');
      return [
        findAndroidApkUrl({ assets: [{ name: 'woche-v1-android-arm64.apk',
          browser_download_url: 'https://evil.example/woche-v1-android-arm64.apk' }] }),
        findAndroidApkUrl({ assets: [] }),
        findAndroidApkUrl(null),
      ];
    }""")
    assert result == [None, None, None]
