"""Focused tests for packaging the Template HTML output."""

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase

from render import standalone_html


class StandaloneHtmlTests(TestCase):
    def test_embeds_the_native_figure_and_preserves_reader_links(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            figures = root / "figures"
            figures.mkdir()
            (figures / "diagram.png").write_bytes(b"image payload")
            web = root / "web"
            web.mkdir()
            page = web / "index.html"
            page.write_text(
                '<script data-template-mathjax-config>window.MathJax = {};</script>'
                '<script src="https://cdn.jsdelivr.net/npm/mathjax@4.0.0/tex-chtml.js"></script>'
                '<h1 id="map">Map</h1><a href="#map">Map</a><a href="https://h3geo.org/">H3</a>'
                '<a class="figure-full-size-link" href="../figures/diagram.png" target="_blank" '
                'aria-label="Open full-size figure"><img src="../figures/diagram.png" alt="Diagram"></a>',
                encoding="utf-8",
            )
            result = standalone_html(page)
        self.assertEqual(result.count("data:image/png;base64,aW1hZ2UgcGF5bG9hZA=="), 2)
        self.assertIn('href="#map"', result)
        self.assertIn('href="https://h3geo.org/"', result)
        self.assertIn('<a download class="figure-full-size-link"', result)
        self.assertIn('alt="Diagram"', result)
        self.assertNotIn("MathJax", result)
        self.assertNotIn("cdn.jsdelivr.net", result)

    def test_rejects_an_external_resource(self):
        with TemporaryDirectory() as directory:
            page = Path(directory) / "index.html"
            page.write_text('<img src="https://example.com/diagram.png">', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Nonlocal HTML resource"):
                standalone_html(page)

    def test_rejects_a_missing_local_resource(self):
        with TemporaryDirectory() as directory:
            page = Path(directory) / "index.html"
            page.write_text('<img src="missing.png">', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Missing or escaping HTML resource"):
                standalone_html(page)
