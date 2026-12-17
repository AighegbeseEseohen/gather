"""Finds a picture for each AI-found event.

Most event pages (Eventbrite, Tix.africa, Instagram, venue sites...) include an
`og:image` tag: the flyer or banner that shows when the link is shared.
We open the event's page, read that tag, and check the image really loads.

The URLs come from AI output, so every request is checked first: only public
http(s) addresses, never localhost or private networks (prevents SSRF).
"""

import ipaddress
import logging
import socket
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

import httpx

from .ai_finder import FoundEvent

log = logging.getLogger("gather.images")

TIMEOUT = httpx.Timeout(8.0, connect=5.0)
MAX_HTML_BYTES = 600_000
MIN_IMAGE_BYTES = 8_000  # smaller than this is usually a logo or tracking pixel
MAX_REDIRECTS = 5
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; GatherBot/0.1; +https://github.com/)",
    "Accept-Language": "en-NG,en;q=0.9",
}


def _is_public_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return False
        for info in socket.getaddrinfo(parsed.hostname, None):
            ip = ipaddress.ip_address(info[4][0])
            if not ip.is_global:
                return False
        return True
    except (ValueError, socket.gaierror, UnicodeError):
        return False


def _get(client: httpx.Client, url: str) -> httpx.Response | None:
    """GET that follows redirects by hand so every hop is checked. Caller must close()."""
    for _ in range(MAX_REDIRECTS + 1):
        if not _is_public_url(url):
            return None
        resp = client.send(client.build_request("GET", url), stream=True)
        if resp.is_redirect and "location" in resp.headers:
            resp.close()
            url = urljoin(url, resp.headers["location"])
            continue
        return resp
    return None


class _MetaImageParser(HTMLParser):
    KEYS = ("og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src")

    def __init__(self):
        super().__init__()
        self.found: dict[str, str] = {}
        self.link_image = ""

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag == "meta":
            key = (a.get("property") or a.get("name") or "").lower()
            if key in self.KEYS and a.get("content") and key not in self.found:
                self.found[key] = a["content"].strip()
        elif tag == "link" and a.get("rel", "").lower() == "image_src" and a.get("href"):
            self.link_image = a["href"].strip()

    def best(self) -> str:
        for key in self.KEYS:
            if self.found.get(key):
                return self.found[key]
        return self.link_image


def extract_meta_image(html: str, page_url: str) -> str:
    parser = _MetaImageParser()
    try:
        parser.feed(html)
    except Exception:  # broken HTML shouldn't crash the job
        pass
    img = parser.best()
    return urljoin(page_url, img) if img else ""


def _page_image(client: httpx.Client, page_url: str) -> tuple[str, str]:
    """Returns (image_url, final_page_url). Either may be ''."""
    resp = _get(client, page_url)
    if resp is None:
        return "", ""
    try:
        final_url = str(resp.url)
        if resp.status_code != 200 or "html" not in resp.headers.get("content-type", ""):
            return "", final_url if resp.status_code == 200 else ""
        body = b""
        for chunk in resp.iter_bytes():
            body += chunk
            if len(body) > MAX_HTML_BYTES:
                break
        html = body.decode(resp.encoding or "utf-8", errors="replace")
        return extract_meta_image(html, final_url), final_url
    finally:
        resp.close()


def _image_loads(client: httpx.Client, url: str) -> bool:
    if not url:
        return False
    resp = _get(client, url)
    if resp is None:
        return False
    try:
        ctype = resp.headers.get("content-type", "")
        if resp.status_code != 200 or not ctype.startswith("image/") or "svg" in ctype:
            return False
        length = resp.headers.get("content-length")
        if length and length.isdigit():
            return int(length) >= MIN_IMAGE_BYTES
        # no length header: read just enough to know it isn't tiny
        got = 0
        for chunk in resp.iter_bytes():
            got += len(chunk)
            if got >= MIN_IMAGE_BYTES:
                return True
        return False
    finally:
        resp.close()


def _enrich_one(ev: FoundEvent) -> FoundEvent:
    try:
        with httpx.Client(timeout=TIMEOUT, headers=HEADERS, follow_redirects=False) as client:
            page_img = ""
            if ev.source_url:
                page_img, final_url = _page_image(client, ev.source_url)
                # Gemini's search links are temporary redirects; keep the real page URL
                if final_url and _is_public_url(final_url):
                    ev.source_url = final_url[:500]
            for candidate in (page_img, ev.image_url):
                if candidate and len(candidate) <= 1000 and _image_loads(client, candidate):
                    ev.image_url = candidate
                    return ev
            ev.image_url = ""
    except Exception as exc:
        log.debug("Image lookup failed for %r: %s", ev.title, exc)
        ev.image_url = ""
    return ev


def add_event_images(events: list[FoundEvent], workers: int = 6) -> list[FoundEvent]:
    """Look up pictures for several events at once."""
    if not events:
        return events
    with ThreadPoolExecutor(max_workers=workers) as pool:
        result = list(pool.map(_enrich_one, events))
    log.info("Pictures found for %d of %d events", sum(1 for e in result if e.image_url), len(result))
    return result
