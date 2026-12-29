"""Web regression checks. BBOK_BROWSER_TESTS=1 adds real Chromium checks.

Static tests use only Python's standard library. The browser suite requires
Playwright and Chromium; no npm packages, CDN scripts or fonts are used.
"""
import html
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import threading
import unittest
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
CONTRACT = json.loads((ROOT / "tests/fixtures/web_contract.json").read_text())
PAGES = ["index.html", "privacy.html", "character/index.html", "ui/index.html", "mockups/index.html"]


def text(markup):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", markup)).split())


class Tags(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.tags = []
        self.feed(markup)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


class WebContractTests(unittest.TestCase):
    def test_privacy_policy_sentences_are_unchanged(self):
        policy = text((WEB / "privacy.html").read_text())
        for sentence in CONTRACT["privacy_text"]:
            with self.subTest(sentence=sentence[:55]):
                self.assertIn(sentence, policy)

    def test_privacy_table_is_intact(self):
        markup = (WEB / "index.html").read_text()
        rows = [[text(cell) for cell in re.findall(r"<(?:th|td)\b[^>]*>(.*?)</(?:th|td)>", row, re.S)]
                for row in re.findall(r"<tr>(.*?)</tr>", markup, re.S)]
        self.assertEqual(rows, CONTRACT["privacy_rows"])
        self.assertEqual(markup.count('scope="row"'), 6)

    def test_editor_and_demo_contracts_are_preserved(self):
        editor = Tags((WEB / "character/index.html").read_text())
        ids = [attrs["id"] for _, attrs in editor.tags if "id" in attrs]
        self.assertEqual(set(ids), set(CONTRACT["editor_ids"]))
        main = Tags((WEB / "index.html").read_text())
        buttons = [{k: attrs[k] for k in ("data-app", "data-text", "data-up")}
                   for _, attrs in main.tags if "data-app" in attrs]
        self.assertEqual(buttons, CONTRACT["demo_buttons"])
        ids = {attrs.get("id") for _, attrs in main.tags}
        self.assertTrue({"try", "say", "inbox", "pop"}.issubset(ids))
        status = [a for _, a in main.tags if a.get("id") == "say"][0]
        self.assertEqual(status["role"], "status")

    def test_all_active_pages_have_local_assets_valid_links_and_unique_ids(self):
        for name in PAGES:
            with self.subTest(page=name):
                path = WEB / name
                tags = Tags(path.read_text()).tags
                ids = [attrs["id"] for _, attrs in tags if "id" in attrs]
                self.assertEqual(len(ids), len(set(ids)))
                for tag, attrs in tags:
                    if tag in ("img", "script", "link"):
                        url = attrs.get("src", attrs.get("href", ""))
                        self.assertFalse(url.startswith(("https:", "http:", "//")), url)
                    for field in ("src", "href"):
                        url = attrs.get(field, "")
                        parts = urlsplit(url)
                        if parts.scheme or parts.netloc or not parts.path:
                            if parts.fragment and not parts.path:
                                self.assertIn(parts.fragment, ids)
                            continue
                        target = (WEB / unquote(parts.path).lstrip("/")) if parts.path.startswith("/") else (path.parent / unquote(parts.path))
                        if target.is_dir():
                            target /= "index.html"
                        self.assertTrue(target.is_file(), f"{name}: {url}")
                    if tag == "img":
                        self.assertIn("alt", attrs)
                self.assertTrue(any(tag == "html" and a.get("lang") == "ko" for tag, a in tags))

    def test_release_status_does_not_promise_an_available_download(self):
        markup = (WEB / "index.html").read_text()
        self.assertIn("아직 Google Play에 공개되지 않았습니다.", markup)
        self.assertIn("실기기 검증 전이며, 동작을 보장하지 않습니다.", markup)
        buttons = [a for t, a in Tags(markup).tags if t == "button" and a.get("class") == "download-button"]
        self.assertEqual(len(buttons), 1)
        self.assertIn("disabled", buttons[0])


@unittest.skipUnless(os.environ.get("BBOK_BROWSER_TESTS") == "1", "set BBOK_BROWSER_TESTS=1 for Chromium")
class BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from playwright.sync_api import sync_playwright

        class Handler(SimpleHTTPRequestHandler):
            def __init__(self, *args, **kwargs):
                super().__init__(*args, directory=str(WEB), **kwargs)

            def log_message(self, *args):
                pass

            def end_headers(self):
                # An offline-compatible policy stricter than the repository's
                # current hosting configuration (which has no vercel.json).
                self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'none'; object-src 'none'; base-uri 'self'")
                super().end_headers()

        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"
        cls.playwright = sync_playwright().start()
        options = {"headless": True}
        if os.environ.get("BBOK_CHROMIUM"):
            options["executable_path"] = os.environ["BBOK_CHROMIUM"]
        cls.browser = cls.playwright.chromium.launch(**options)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 1440, "height": 1000})
        self.page = self.context.new_page()
        self.errors = []
        self.remote = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("request", lambda request: self.remote.append(request.url) if not request.url.startswith(self.base) else None)

    def tearDown(self):
        self.context.close()
        self.assertEqual(self.errors, [])
        self.assertEqual(self.remote, [])

    def visit(self, path="/"):
        self.page.goto(self.base + path)
        self.page.wait_for_load_state("networkidle")

    def test_demo_filter_deduplication_and_inbox(self):
        self.visit()
        self.assertTrue(self.page.locator("#pop").is_hidden())
        self.page.get_by_role("button", name="광고", exact=True).click()
        self.assertTrue(self.page.locator("#pop").is_hidden())
        self.assertIn("광고는", self.page.locator("#say").inner_text())
        self.page.get_by_role("button", name="가족 문자", exact=True).click()
        self.assertTrue(self.page.locator("#pop").is_visible())
        self.page.locator("#pop").focus()
        self.page.keyboard.press("Enter")
        self.assertEqual(self.page.locator("#inbox li").count(), 1)
        self.page.get_by_role("button", name="가족 문자", exact=True).click()
        self.page.locator("#pop").click()
        self.assertEqual(self.page.locator("#inbox li").count(), 1)
        self.page.get_by_role("button", name="배달 도착", exact=True).click()
        self.page.locator("#pop").click()
        self.assertEqual(self.page.locator("#inbox li").count(), 2)
        self.assertIn("배달", self.page.locator("#inbox li").first.inner_text())
        self.assertTrue(self.page.locator(".demo-empty").is_hidden())
        self.assertEqual(self.page.evaluate("localStorage.length"), 0)
        self.page.reload()
        self.assertTrue(self.page.locator("#inbox").is_hidden())

    def test_50_isolated_persona_sessions(self):
        """Each persona gets a fresh browser context and a distinct device profile."""
        for i in range(1, 51):
            width = (320, 360, 390, 768, 1024, 1440)[(i - 1) % 6]
            context = self.browser.new_context(
                viewport={"width": width, "height": 900},
                color_scheme="dark" if i % 2 else "light",
                reduced_motion="reduce" if i % 3 == 0 else "no-preference",
            )
            page = context.new_page()
            errors = []
            remote = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda request: remote.append(request.url)
                    if not request.url.startswith(self.base) else None)
            page.goto(self.base + "/")
            sample = ("가족 문자", "배달 도착", "광고")[(i - 1) % 3]
            page.get_by_role("button", name=sample, exact=True).click()
            if sample == "광고":
                self.assertTrue(page.locator("#pop").is_hidden(), f"P{i:02d}: filtered notification")
                self.assertEqual(page.locator("#inbox li").count(), 0, f"P{i:02d}: filtered inbox")
            else:
                self.assertTrue(page.locator("#pop").is_visible(), f"P{i:02d}: notification panel")
                if i % 2:
                    # Keyboard-only persona: activate the notification without a pointer.
                    page.locator("#pop").focus()
                    page.keyboard.press("Enter")
                else:
                    # Pointer-first persona: activate the visible notification panel.
                    page.locator("#pop").click()
                self.assertEqual(page.locator("#inbox li").count(), 1, f"P{i:02d}: inbox item")
                if i % 5 == 0:
                    # Notification-fatigued persona: repeated identical alerts must not duplicate.
                    page.get_by_role("button", name=sample, exact=True).click()
                    if page.locator("#pop").is_visible():
                        page.locator("#pop").click()
                    self.assertEqual(page.locator("#inbox li").count(), 1, f"P{i:02d}: duplicate alert")
            self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"),
                            f"P{i:02d}: overflow at {width}px")
            self.assertEqual(errors, [], f"P{i:02d}: JS errors")
            self.assertEqual(remote, [], f"P{i:02d}: unexpected network")
            context.close()

    def test_layout_images_and_policy_navigation_at_six_widths(self):
        for path in ["/", "/privacy.html", "/character/", "/ui/", "/mockups/"]:
            self.visit(path)
            # Lazy images below the viewport are intentionally not fetched yet.
            # Ask the browser to load them before asserting decode success.
            self.page.evaluate("document.querySelectorAll('img').forEach(i => i.loading = 'eager')")
            self.page.wait_for_function("Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)")
            for width in [320, 360, 390, 768, 1024, 1440]:
                with self.subTest(path=path, width=width):
                    self.page.set_viewport_size({"width": width, "height": 950})
                    self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                    self.assertTrue(self.page.locator("h1").is_visible())
                    self.assertTrue(self.page.evaluate("Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)"))
            if path == "/privacy.html":
                self.page.get_by_role("link", name="4. 권한 사용 목적", exact=True).click()
                self.assertTrue(self.page.url.endswith("#policy-4"))

    def test_editor_presets_undo_tabs_validation_and_persistence(self):
        self.visit("/character/")
        original = self.page.locator("#show").inner_html()
        self.page.locator("#ready button").nth(1).click()
        self.assertNotEqual(self.page.locator("#show").inner_html(), original)
        self.page.locator("#undo").click()
        self.assertEqual(self.page.locator("#show").inner_html(), original)
        for button in self.page.locator("#tabs button").all():
            button.click()
            self.assertEqual(button.get_attribute("aria-pressed"), "true")
        self.page.locator("#ready button").nth(3).click()
        chosen = self.page.locator("#show").inner_html()
        self.page.reload()
        self.assertEqual(self.page.locator("#show").inner_html(), chosen)
        self.page.locator("summary").click()
        self.page.locator("#got").fill("not-a-character-link")
        self.page.locator("#open").click()
        self.assertEqual(self.page.locator("#show").inner_html(), chosen)
        self.assertTrue(self.page.locator("#say").inner_text())

    def test_craft_night_mode_touch_targets_and_large_text(self):
        for path in ["/", "/privacy.html", "/character/", "/ui/", "/mockups/"]:
            for width in [320, 390, 768, 1440]:
                with self.subTest(path=path, width=width):
                    self.page.set_viewport_size({"width": width, "height": 950})
                    self.visit(path)
                    toggle = self.page.get_by_role("button", name="야간 모드", exact=True)
                    self.assertEqual(toggle.get_attribute("aria-pressed"), "false")
                    toggle.click()
                    self.assertEqual(self.page.locator("html").get_attribute("data-theme"), "dark")
                    self.assertEqual(toggle.get_attribute("aria-pressed"), "true")
                    self.assertGreaterEqual(toggle.bounding_box()["height"], 43.9)  # CSS layout may round 44px to a fractional device pixel
                    self.page.evaluate("""() => {
                        const sizes = Array.from(document.querySelectorAll('body *'))
                            .filter(el => !(el instanceof SVGElement))
                            .map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
                        sizes.forEach(([el, size]) => el.style.fontSize = `${size * 1.5}px`);
                    }""")
                    self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                    toggle.click()
                    self.assertEqual(self.page.locator("html").get_attribute("data-theme"), "light")
                    self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                    if path == "/character/":
                        for button in self.page.locator("#tabs button").all():
                            self.assertGreaterEqual(button.bounding_box()["height"], 44)
                            button.click()
                            self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

    def test_keyboard_skip_link_and_reduced_motion(self):
        self.context.close()
        self.context = self.browser.new_context(reduced_motion="reduce")
        self.page = self.context.new_page()
        self.visit()
        self.page.keyboard.press("Tab")
        self.assertEqual(self.page.locator(":focus").inner_text(), "본문으로 바로 가기")
        self.page.keyboard.press("Enter")
        self.assertTrue(self.page.url.endswith("#main-content"))
        self.assertEqual(self.page.evaluate("getComputedStyle(document.documentElement).scrollBehavior"), "auto")


if __name__ == "__main__":
    unittest.main(verbosity=2)
