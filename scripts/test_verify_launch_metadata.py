import unittest
from struct import pack
from verify_launch_metadata import ROUTES, SOCIAL_PATH, PNG_SIGNATURE, verify_launch_metadata

BASE = "https://example.com/portfolio"


def fixture():
    pages = {}
    for route in ROUTES:
        pages[route] = (f'<link rel="canonical" href="{BASE}{route}">'
                        '<meta name="description" content="Profile">'
                        '<meta property="og:title" content="Portfolio">'
                        '<meta property="og:description" content="Engineering">'
                        f'<meta property="og:image" content="{BASE}{SOCIAL_PATH}">'
                        '<meta property="og:image:width" content="1200">'
                        '<meta property="og:image:height" content="630">').encode()
    pages[SOCIAL_PATH] = PNG_SIGNATURE + b"\x00\x00\x00\x0dIHDR" + pack(">II", 1200, 630) + b"\x00" * 9
    urls = "".join(f"<url><loc>{BASE}{route}</loc></url>" for route in ROUTES)
    pages["/sitemap.xml"] = (f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>').encode()
    pages["/robots.txt"] = f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n".encode()
    return pages


class LaunchMetadataTests(unittest.TestCase):
    def test_valid_metadata(self):
        verify_launch_metadata(BASE, fixture().__getitem__)

    def test_missing_social_asset(self):
        pages = fixture()
        del pages[SOCIAL_PATH]
        with self.assertRaises(KeyError):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_html_instead_of_image(self):
        pages = fixture()
        pages[SOCIAL_PATH] = b"<html>not an image</html>"
        with self.assertRaisesRegex(ValueError, "not a PNG"):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_wrong_image_dimensions(self):
        pages = fixture()
        pages[SOCIAL_PATH] = pages[SOCIAL_PATH][:16] + pack(">II", 600, 315) + pages[SOCIAL_PATH][24:]
        with self.assertRaisesRegex(ValueError, "dimensions"):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_wrong_canonical(self):
        pages = fixture()
        pages["/about/"] = pages["/about/"].replace(b'/about/"', b'/wrong/"')
        with self.assertRaisesRegex(ValueError, "canonical"):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_wrong_social_url(self):
        pages = fixture()
        pages["/"] = pages["/"].replace(b"portfolio-social.png", b"missing.png")
        with self.assertRaisesRegex(ValueError, "og:image"):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_missing_sitemap_route(self):
        pages = fixture()
        pages["/sitemap.xml"] = pages["/sitemap.xml"].replace(
            f"<url><loc>{BASE}/cv/</loc></url>".encode(), b"")
        with self.assertRaisesRegex(ValueError, "Sitemap"):
            verify_launch_metadata(BASE, pages.__getitem__)

    def test_robots_blocks_site(self):
        pages = fixture()
        pages["/robots.txt"] += b"Disallow: /\n"
        with self.assertRaisesRegex(ValueError, "blocks"):
            verify_launch_metadata(BASE, pages.__getitem__)


if __name__ == "__main__":
    unittest.main()
