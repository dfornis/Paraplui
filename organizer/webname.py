"""Give a pasted link the name its page has. Only the address itself is asked, and only public ones."""
from html.parser import HTMLParser
import ipaddress
import re
import socket
from urllib.error import URLError
from urllib.parse import unquote, urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

from .problem import Problem

LIMIT, SECONDS = 400_000, 4
KNOWN = {"overleaf.com": "Overleaf", "docs.google.com": "Google Docs", "drive.google.com": "Google Drive",
         "github.com": "GitHub", "doi.org": "DOI"}
# Pages that answer with a door instead of their name.
DOOR = re.compile(r"\b(log ?in|sign ?in|logga in|just a moment|access denied|forbidden|not found|captcha"
                  r"|error|robot|attention required)\b|\b40[1-4]\b|online latex", re.I)


def _public(url):
    parts = urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username is not None:
        raise Problem("Use a valid web address with http or https.")
    port = parts.port or (443 if parts.scheme == "https" else 80)
    for found in socket.getaddrinfo(parts.hostname, port, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(found[4][0].split("%")[0]).is_global:
            raise Problem("The address is not on the web.")


class _Follow(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _public(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class _Title(HTMLParser):
    def __init__(self):
        super().__init__()
        self.open, self.title, self.social = False, "", ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.open = tag == "title" and not self.title
        if tag == "meta" and attrs.get("property") == "og:title":
            self.social = self.social or attrs.get("content") or ""

    def handle_endtag(self, tag):
        self.open = False

    def handle_data(self, data):
        if self.open:
            self.title += data


def guess(url):
    """A readable name from the address alone."""
    parts = urlsplit(url)
    host = re.sub(r"^www\.", "", parts.hostname or "")
    if host in KNOWN and host != "github.com":
        return KNOWN[host]
    words = [re.sub(r"\.\w{2,5}$", "", unquote(p)) for p in parts.path.split("/") if p]
    # Numbers, codes and names of scripts say nothing.
    words = [w for w in words if re.search(r"[^\W\d_]{3}", w) and not re.fullmatch(r"index|home|default", w, re.I)
             and not (len(w) > 14 and re.search(r"\d", w) and not re.search(r"[-_ ]", w))]
    if not words:
        return host
    last = re.sub(r"[-_\s]+", " ", words[-1]).strip()
    return f"{last[:1].upper()}{last[1:80]} ({host})"


def fetch(url):
    _public(url)
    request = Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"})
    with build_opener(ProxyHandler({}), _Follow()).open(request, timeout=SECONDS) as page:
        if page.headers.get_content_type() not in ("text/html", "application/xhtml+xml"):
            return ""
        data, charset = page.read(LIMIT), page.headers.get_content_charset() or "utf-8"
    try:
        text = data.decode(charset, "replace")
    except LookupError:
        text = data.decode("utf-8", "replace")
    parser = _Title()
    parser.feed(text)
    title = " ".join((parser.title or parser.social).split())
    return "" if len(title) < 4 or DOOR.search(title) else title[:140]


def name(url):
    if not isinstance(url, str):
        raise Problem("Give a web address.")
    try:
        return fetch(url) or guess(url)
    except (URLError, OSError, ValueError, AssertionError):
        return guess(url)
