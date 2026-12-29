"""Check the H3 article sources and the packaging of the native editions."""

from hashlib import sha256
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from unittest import TestCase

from render import (
    MANUSCRIPT,
    admitted_pdf_illustrations,
    article_header,
    read_article,
    stage_measurement_evidence,
    standalone_html,
)


class ArticleTests(TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.directory = Path(temporary.name)
        for path in MANUSCRIPT.glob("[0-9][0-9]_*.md"):
            shutil.copyfile(path, self.directory / path.name)

    def test_rejects_an_unlisted_draft(self):
        (self.directory / "05_draft.md").write_text("# Draft {#sec:draft}\n\nDraft text.\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "unexpected .*05_draft"):
            read_article(self.directory)

    def test_rejects_a_missing_section(self):
        (self.directory / "04_limitations.md").unlink()
        with self.assertRaisesRegex(ValueError, "missing .*04_limitations"):
            read_article(self.directory)

    def test_rejects_unlabelled_and_empty_sections(self):
        methods = self.directory / "02_methods.md"
        methods.write_text("# Methods\n\nDraft text.\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "#sec:methods"):
            read_article(self.directory)
        methods.write_text("# Methods {#sec:methods}\n\n", encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "Empty manuscript section"):
            read_article(self.directory)


class StandaloneHtmlTests(TestCase):
    def test_renders_attribution_without_rewriting_author_metadata(self):
        template = (
            '<head><meta name="author" content="Researcher Name" /></head>'
            '<header id="title-block-header"><h1 class="title">Title</h1>'
            '<p class="author">Researcher Name</p></header>'
        )
        configuration = {
            "paper": {},
            "authors": [{"name": "Researcher Name", "affiliations": ["Institute A", "Lab & B"],
                         "orcid": "0000-0000-0000-0000"}],
            "publication": {"doi_status": "Not assigned"},
        }
        result = article_header(template, configuration, 0)
        self.assertIn('<meta name="author" content="Researcher Name" />', result)
        self.assertEqual(result.count('<p class="author">Researcher Name</p>'), 1)
        self.assertIn("Institute A · Lab &amp; B", result)
        self.assertIn('href="https://orcid.org/0000-0000-0000-0000"', result)
        self.assertIn("DOI: Not assigned", result)
        self.assertNotIn("https://doi.org/", result)
        self.assertIn('<time datetime="1970-01-01">1970-01-01</time>', result)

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

    def test_embeds_resources_when_output_path_has_a_symlinked_ancestor(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            real = root / "real"
            figures = real / "figures"
            figures.mkdir(parents=True)
            (figures / "diagram.png").write_bytes(b"image payload")
            web = real / "web"
            web.mkdir()
            (web / "index.html").write_text(
                '<img src="../figures/diagram.png" alt="Diagram">',
                encoding="utf-8",
            )
            alias = root / "alias"
            alias.symlink_to(real, target_is_directory=True)
            result = standalone_html(alias / "web" / "index.html")
        self.assertIn("data:image/png;base64,aW1hZ2UgcGF5bG9hZA==", result)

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


class MeasurementEvidenceTests(TestCase):
    def test_native_evidence_binds_rounded_mantissas_and_unsigned_directions(self):
        measurement = {
            "coordinate_round_trip": {
                "mercator": {"grid": {"maximum_absolute_residual": {"central_angle_degrees": 3.2714e-14}}},
                "dymaxion": {"grid": {
                    "maximum_absolute_residual": {"central_angle_degrees": 6.90933e-11},
                    "worst_central_angle_point_latitude_longitude_degrees": [-30, 102.5],
                }},
            },
            "resolution_workloads": {
                "bounds_order": ["north", "south", "east", "west"],
                "windows": [{"id": "san-francisco", "bounds": [38, 37.5, -122, -122.8]}],
            },
        }
        with TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "measurements.json"
            raw = json.dumps(measurement).encode()
            source.write_bytes(raw)
            coverage = root / "coverage.json"
            distortion = root / "distortion.json"
            coverage.write_bytes(b'{"trials": 23}\n')
            distortion_raw = b'{"projections":{"dymaxion":{"metrics":{"relative_area_scale":{"maximum":1.02349574}}}}}\n'
            distortion.write_bytes(distortion_raw)
            output = root / "data"
            stage_measurement_evidence(root, output)
            self.assertEqual((output / source.name).read_bytes(), raw)
            for path in (coverage, distortion):
                self.assertEqual((output / path.name).read_bytes(), path.read_bytes())
            display = json.loads((output / "article-display-values.json").read_bytes())
        self.assertEqual(display["source_sha256"], sha256(raw).hexdigest())
        self.assertEqual(display["round_trip_mantissas_three_significant_digits"], {"mercator": 3.27, "dymaxion": 6.91})
        self.assertEqual(display["dymaxion_maximum_absolute_latitude_degrees"], 30)
        self.assertEqual(display["san_francisco_longitude_degrees_west"], [122, 122.8])
        self.assertEqual(display["local_distortion"]["source_sha256"], sha256(distortion_raw).hexdigest())
        self.assertEqual(display["local_distortion"]["metrics_three_decimal_places"], {
            "dymaxion": {"relative_area_scale": {"maximum": 1.023}},
        })


class PDFLayoutTests(TestCase):
    def test_bounds_check_accounts_for_image_extent_outside_the_visible_page(self):
        xml = ('<pdf2xml><page number="5" width="612" height="792">'
               '<image left="42" top="707" width="528" height="321" />'
               '</page></pdf2xml>')
        with self.assertRaisesRegex(ValueError, "extends beyond page 5"):
            admitted_pdf_illustrations(xml, 1)

    def test_reports_complete_image_boxes_and_checks_the_registered_count(self):
        xml = ('<pdf2xml><page number="1" width="612" height="792">'
               '<image left="42" top="300" width="528" height="200" />'
               '</page></pdf2xml>')
        self.assertEqual(admitted_pdf_illustrations(xml, 1), [{
            "page": 1, "page_points": [612, 792], "box_points_from_top_left": [42, 300, 570, 500],
        }])
        with self.assertRaisesRegex(ValueError, "Expected 2 PDF figures, found 1"):
            admitted_pdf_illustrations(xml, 2)
