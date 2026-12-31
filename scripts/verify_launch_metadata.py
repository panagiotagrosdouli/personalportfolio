"""Validate launch metadata and generated social assets on the export and live site."""
from html.parser import HTMLParser
from struct import unpack
from xml.etree import ElementTree

ROUTES = ("/", "/about/", "/research/", "/research/lab/", "/projects/", "/projects/diploma-thesis/", "/projects/duth-campus-simulation/",
          "/creative/", "/cv/", "/contact/")
SOCIAL_PATH = "/media/portfolio-social.png"
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


class LaunchHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "meta":
            key = values.get("property") or values.get("name")
            if key:
                self.meta.setdefault(key, []).append(values.get("content") or "")
        if tag == "link" and "canonical" in (values.get("rel") or "").split():
            self.canonicals.append(values.get("href"))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify_launch_metadata(base, read):
    """read(path) returns bytes from the same export or deployed origin."""
    base = base.rstrip("/")
    expected_image = base + SOCIAL_PATH
    for route in ROUTES:
        parser = LaunchHTML()
        parser.feed(read(route).decode("utf-8"))
        require(parser.canonicals == [base + route], f"{route}: invalid canonical")
        for key in ("description", "og:title", "og:description"):
            values = parser.meta.get(key, [])
            require(len(values) == 1 and bool(values[0].strip()), f"{route}: invalid {key}")
        for key, value in (("og:image", expected_image), ("og:image:width", "1200"),
                           ("og:image:height", "630")):
            require(parser.meta.get(key) == [value], f"{route}: invalid {key}")

    image = read(SOCIAL_PATH)
    require(len(image) >= 33 and image[:8] == PNG_SIGNATURE
            and image[8:16] == b"\x00\x00\x00\x0dIHDR",
            "Social preview is not a PNG with an IHDR")
    require(unpack(">II", image[16:24]) == (1200, 630),
            "Social preview dimensions must be 1200 x 630")

    sitemap = ElementTree.fromstring(read("/sitemap.xml"))
    namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locations = [loc.text for loc in sitemap.findall("s:url/s:loc", namespace)]
    require(len(locations) == len(ROUTES) and set(locations) == {base + route for route in ROUTES},
            "Sitemap does not match the approved public routes")
    robots = read("/robots.txt").decode("utf-8")
    fields = [line.partition(":") for line in robots.splitlines() if ":" in line]
    require(any(key.strip().lower() == "sitemap" and value.strip() == base + "/sitemap.xml"
                for key, _, value in fields), "robots.txt has no expected sitemap")
    require(not any(key.strip().lower() == "disallow" and value.strip() == "/"
                    for key, _, value in fields), "robots.txt blocks the entire site")
