import unittest
from unittest.mock import patch
from urllib.error import URLError

from organizer import webname


class Page:
    def __init__(self, body, kind="text/html"):
        self.body, self.kind, self.headers = body, kind, self
    def __enter__(self): return self
    def __exit__(self, *args): return False
    def get_content_type(self): return self.kind
    def get_content_charset(self): return "utf-8"
    def read(self, size): return self.body[:size]


class NameTests(unittest.TestCase):
    def ask(self, url, page=None, address="93.184.216.34"):
        with patch.object(webname.socket, "getaddrinfo", return_value=[(2, 1, 6, "", (address, 443))]), \
                patch.object(webname, "build_opener") as opener:
            opener.return_value.open.side_effect = [page or URLError("nej")]
            return webname.name(url), opener.return_value.open.called

    def test_the_title_of_the_page_is_used(self):
        page = Page("<html><head><title>\n Energi &amp; klimat </title><body><svg><title>x</title>".encode())
        self.assertEqual(self.ask("https://example.org/a", page)[0], "Energi & klimat")

    def test_login_pages_and_silence_fall_back_on_the_address(self):
        url = "https://www.example.org/2027/energy-workshop"
        self.assertEqual(self.ask(url, Page(b"<title>Sign in</title>"))[0], "Energy workshop (example.org)")
        self.assertEqual(self.ask(url)[0], "Energy workshop (example.org)")
        self.assertEqual(self.ask("https://www.overleaf.com/project/65a1f0c2d9e8b7a6")[0], "Overleaf")

    def test_addresses_on_this_computer_or_network_are_never_asked(self):
        for address in ("127.0.0.1", "192.168.1.4", "169.254.169.254", "::1"):
            self.assertEqual(self.ask("https://intern.example/hemligt-dokument", Page(b"<title>Nej</title>"), address),
                             ("Hemligt dokument (intern.example)", False))
        with self.assertRaises(ValueError):
            webname._public("file:///etc/passwd")


if __name__ == "__main__":
    unittest.main()
