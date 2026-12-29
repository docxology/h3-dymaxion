#!/usr/bin/env python3
"""Render validated H3-Dymaxion PDF and self-contained HTML editions."""

from argparse import ArgumentParser
from base64 import b64encode
from datetime import datetime, timezone
from hashlib import sha256
from html import escape, unescape
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import quote, urlsplit
from xml.etree import ElementTree
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[2]
MANUSCRIPT = ROOT / "docs/manuscript"
TEMPLATE_COMMIT = "87704feae0a4490ef7dad9c931d268e8c30273c2"
PROJECT = "h3-dymaxion"
FIGURES = MANUSCRIPT / "figures"
REGISTRY = FIGURES / "figure_registry.json"
ARTICLE_FILES = (
    "00_abstract.md",
    "01_introduction.md",
    "02_architecture.md",
    "02_methods.md",
    "03_results.md",
    "03_verification.md",
    "04_discussion.md",
    "04_limitations.md",
    "99_references.md",
)
REPORTS = ("validation_report.json", "rendered_provenance.json", "manuscript_composition.json")
MEASUREMENT_SCRIPTS = ("measure.mjs", "coverage.mjs", "distortion.mjs")
MEASUREMENT_RECEIPTS = ("measurements.json", "coverage.json", "distortion.json")
RESOURCE_TAG = re.compile(r'<(?:img|link|script)\b[^>]*>|<a\b[^>]*class="figure-full-size-link"[^>]*>', re.I)
RESOURCE_ATTRIBUTE = re.compile(r'\b(src|href)="([^"]+)"')
ARTICLE_STYLE = """<style data-h3-article-layout>
#title-block-header {margin: clamp(1rem, 4vw, 2rem) 0 1rem; text-align: center}
#title-block-header .title {font-size: clamp(1.8rem, 4.4vw, 2.7rem); line-height: 1.12; margin: 0 0 .45rem; text-wrap: balance}
#title-block-header .subtitle {font-size: clamp(1rem, 2vw, 1.2rem); margin: 0 0 .7rem}
#title-block-header .paper-byline {margin: 0 0 .3rem}
#title-block-header .paper-byline p {margin: .15rem 0; line-height: 1.35}
#title-block-header .author {font-size: 1rem; font-weight: 650}
#title-block-header .paper-affiliation, #title-block-header .paper-identifiers {font-size: .88rem}
#title-block-header .paper-identifiers {margin: .18rem 0; line-height: 1.4}
#title-block-header .paper-identifiers span + span::before {content: ' · '}
#TOC {margin-top: 1.05rem}
</style>"""


def git(directory, *args):
    return subprocess.check_output(["git", "-C", str(directory), *args], text=True, timeout=30).strip()


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def read_article(directory):
    """Require exactly the reviewed sections in the native filename order."""
    sections = sorted(directory.glob("[0-9][0-9]_*.md"))
    names = tuple(path.name for path in sections)
    if names != ARTICLE_FILES:
        missing = sorted(set(ARTICLE_FILES) - set(names))
        extra = sorted(set(names) - set(ARTICLE_FILES))
        raise ValueError(f"Manuscript section mismatch: missing {missing}, unexpected {extra}")
    parts = []
    for path in sections:
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Expected an ordinary manuscript section: {path.name}")
        source = path.read_text(encoding="utf-8")
        heading, _, body = source.partition("\n")
        label = path.stem.split("_", 1)[1]
        if not heading.startswith("# ") or not heading.endswith(f" {{#sec:{label}}}"):
            raise ValueError(f"Expected a level-one heading with #sec:{label} in {path.name}")
        if label != "references" and not body.strip():
            raise ValueError(f"Empty manuscript section: {path.name}")
        parts.append(source.strip())
    return sections, "\n\n".join(parts) + "\n"


def check_sources():
    sections, text = read_article(MANUSCRIPT)
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    figures = []
    if not registry:
        raise ValueError("The manuscript figure registry is empty")
    for label, entry in registry.items():
        name = entry["filename"]
        if Path(name).name != name or not name.endswith(".png") or not entry["alt_text"]:
            raise ValueError(f"Invalid manuscript figure registry entry: {label}")
        asset = FIGURES / name
        source = asset.with_suffix(".svg")
        if text.count(f"](figures/{name}){{#{label}}}") != 1:
            raise ValueError(f"Expected one registered manuscript figure {name} with label {label}")
        figures += [asset, source]
    files = [
        *sections,
        MANUSCRIPT / "config.yaml",
        MANUSCRIPT / "references.bib",
        MANUSCRIPT / "preamble.md",
        MANUSCRIPT / "render.py",
        MANUSCRIPT / "zenodo-metadata.json",
        *(MANUSCRIPT / "evidence" / name for name in (*MEASUREMENT_SCRIPTS, *MEASUREMENT_RECEIPTS)),
        ROOT / "CITATION.cff",
        FIGURES / "generate-figures.mjs",
        REGISTRY,
        *figures,
    ]
    if any(not path.is_file() or path.is_symlink() or not path.stat().st_size for path in files):
        raise ValueError("Manuscript sources and figure assets must be nonempty ordinary files")
    return {path.relative_to(ROOT).as_posix(): digest(path) for path in sorted(files)}


def article_header(text, config, source_epoch):
    """Present the same visible attribution in the native standalone web edition."""
    identifiers = []
    bylines = []
    for author in config["authors"]:
        name = escape(author["name"])
        affiliations = author.get("affiliations") or [author.get("affiliation", "")]
        affiliation = escape(" · ".join(item for item in affiliations if item))
        byline = f'<p class="author">{name}</p>'
        if affiliation:
            byline += f'<p class="paper-affiliation">{affiliation}</p>'
        bylines.append(f'<div class="paper-byline">{byline}</div>')
        if orcid := author.get("orcid"):
            identifiers.append(f'<a href="https://orcid.org/{quote(orcid)}">ORCID: {escape(orcid)}</a>')

    publication = config.get("publication", {})
    if doi := publication.get("doi"):
        identifiers.append(f'<a href="https://doi.org/{quote(doi)}">DOI: {escape(doi)}</a>')
    elif status := publication.get("doi_status"):
        identifiers.append(f"DOI: {escape(status)}")
    if config.get("rendering", {}).get("include_date", True):
        edition_date = config["paper"].get("date") or datetime.fromtimestamp(source_epoch, timezone.utc).date()
        date = escape(str(edition_date))
        identifiers.append(f'<time datetime="{date}">{date}</time>')

    def replace_header(match):
        header = re.sub(r'<p class="author">.*?</p>', "", match[0], flags=re.DOTALL)
        lines = "".join(f"<span>{item}</span>" for item in identifiers)
        return header.removesuffix("</header>") + "".join(bylines) + f'<p class="paper-identifiers">{lines}</p></header>'

    text, header_count = re.subn(r'<header id="title-block-header">.*?</header>', replace_header, text, flags=re.DOTALL)
    if header_count != 1:
        raise ValueError("Expected one native article title block")
    return text.replace("</head>", ARTICLE_STYLE + "\n</head>", 1)


def standalone_html(path, config=None, source_epoch=0):
    text = path.read_text(encoding="utf-8")
    # Pandoc requests MathJax even for this manuscript's math-free HTML.
    if re.search(r'<span\b[^>]*class="math\b', text):
        raise ValueError("Standalone export encountered MathJax markup; use native MathML for that edition")
    text = re.sub(r"<script\b[^>]*(?:data-template-mathjax-config|src=\"https://cdn\.jsdelivr\.net/npm/mathjax@)"
                  r"[^>]*>.*?</script>", "", text, flags=re.DOTALL)
    assets = {}

    def embed_tag(match):
        tag = match.group()

        def embed(attribute):
            name, original = attribute.groups()
            uri = unescape(original)
            if uri.startswith("data:"):
                return attribute.group()
            if urlsplit(uri).scheme:
                raise ValueError(f"Nonlocal HTML resource: {uri}")
            root = path.parent.parent.resolve()
            asset = (path.parent / uri).resolve()
            if not asset.is_relative_to(root) or not asset.is_file():
                raise ValueError(f"Missing or escaping HTML resource: {uri}")
            if asset not in assets:
                mime = mimetypes.guess_type(asset.name)[0] or "application/octet-stream"
                assets[asset] = f"data:{mime};base64," + b64encode(asset.read_bytes()).decode("ascii")
            return f'{name}="{assets[asset]}"'

        tag = RESOURCE_ATTRIBUTE.sub(embed, tag)
        if tag.startswith("<a "):
            tag = tag.replace(' target="_blank"', '').replace("Open full-size", "Download full-size")
            tag = tag.replace("<a ", "<a download ", 1)
        return tag

    if config is not None:
        text = article_header(text, config, source_epoch)
    return RESOURCE_TAG.sub(embed_tag, text)


def stage_measurement_evidence(evidence, output):
    """Give the native evidence registry its measured values and printed conversions."""
    output.mkdir(parents=True)
    for name in MEASUREMENT_RECEIPTS:
        shutil.copyfile(evidence / name, output / name)
    source = evidence / "measurements.json"
    receipt = json.loads(source.read_bytes())
    grids = {route: receipt["coordinate_round_trip"][route]["grid"] for route in ("mercator", "dymaxion")}
    bounds = receipt["resolution_workloads"]
    san_francisco = next(window["bounds"] for window in bounds["windows"] if window["id"] == "san-francisco")
    distortion_source = evidence / "distortion.json"
    projections = json.loads(distortion_source.read_bytes())["projections"]
    display = {
        "source_sha256": digest(source),
        "round_trip_mantissas_three_significant_digits": {
            route: float(f'{grid["maximum_absolute_residual"]["central_angle_degrees"]:.2e}'.split("e")[0])
            for route, grid in grids.items()
        },
        "dymaxion_maximum_absolute_latitude_degrees": abs(
            grids["dymaxion"]["worst_central_angle_point_latitude_longitude_degrees"][0]
        ),
        "san_francisco_longitude_degrees_west": [
            abs(value) for name, value in zip(bounds["bounds_order"], san_francisco, strict=True)
            if name in {"east", "west"}
        ],
        "local_distortion": {
            "source_sha256": digest(distortion_source),
            "metrics_three_decimal_places": {
                route: {
                    name: {statistic: round(value, 3) for statistic, value in values.items()}
                    for name, values in projection["metrics"].items()
                }
                for route, projection in projections.items()
            },
        },
    }
    (output / "article-display-values.json").write_text(json.dumps(display, indent=2) + "\n", encoding="utf-8")


def admitted_pdf_illustrations(xml, expected_count):
    """Check physical image rectangles, including the parts outside a clipped page."""
    placements = []
    for page in ElementTree.fromstring(xml).findall("page"):
        page_width, page_height = (int(page.attrib[key]) for key in ("width", "height"))
        for image in page.findall("image"):
            left, top, width, height = (int(image.attrib[key]) for key in ("left", "top", "width", "height"))
            if not (0 <= left < left + width <= page_width and 0 <= top < top + height <= page_height):
                raise ValueError(f"A PDF figure extends beyond page {page.attrib['number']}")
            placements.append({
                "page": int(page.attrib["number"]),
                "page_points": [page_width, page_height],
                "box_points_from_top_left": [left, top, left + width, top + height],
            })
    if len(placements) != expected_count:
        raise ValueError(f"Expected {expected_count} PDF figures, found {len(placements)}")
    return placements


def export_edition(template, output, inputs):
    import yaml  # The pinned Template environment supplies YAML for native rendering.

    source_commit = git(ROOT, "rev-parse", "HEAD")
    if git(ROOT, "status", "--porcelain"):
        raise ValueError("An exact edition requires a clean h3-dymaxion source checkout")
    if git(template, "rev-parse", "HEAD") != TEMPLATE_COMMIT or git(template, "status", "--porcelain"):
        raise ValueError(f"Use a clean Template checkout at {TEMPLATE_COMMIT}")
    if output.exists() or any(output.is_relative_to(item) for item in (ROOT, template)):
        raise ValueError("Choose a new output directory outside both source checkouts")

    relative_project = Path("projects/working") / PROJECT
    git(template, "check-ignore", str(relative_project))
    project = template / relative_project
    project.parent.mkdir(parents=True, exist_ok=True)
    project.mkdir()
    env = {
        **os.environ,
        "GIT_OPTIONAL_LOCKS": "0",
        "SOURCE_DATE_EPOCH": git(ROOT, "show", "-s", "--format=%ct", source_commit),
        "TZ": "UTC",
    }
    try:
        subprocess.run(["git", "clone", "--quiet", "--shared", "--no-checkout", str(ROOT), str(project)],
                       check=True, timeout=60)
        git(project, "checkout", "--quiet", "--detach", source_commit)
        config = yaml.safe_load((project / "docs/manuscript/config.yaml").read_text(encoding="utf-8"))
        if config["files"] != list(ARTICLE_FILES):
            raise ValueError("config.yaml files must match the numbered manuscript sections in order")
        native_output = project / "output"
        figure_output = native_output / "figures"
        figure_output.mkdir(parents=True)
        figure_inputs = project / "docs/manuscript/figures"
        for path in sorted(figure_inputs.iterdir()):
            if path.suffix == ".png" or path.name == REGISTRY.name:
                shutil.copyfile(path, figure_output / path.name)
        stage_measurement_evidence(project / "docs/manuscript/evidence", native_output / "data")
        stages = [
            ["-m", "infrastructure.validation.cli", "markdown", str(project / "docs/manuscript")],
            ["scripts/pipeline/stage_03_render.py", "--project", f"working/{PROJECT}"],
            ["scripts/pipeline/stage_04_validate.py", "--project", f"working/{PROJECT}"],
        ]
        for stage in stages:
            subprocess.run([sys.executable, *stage], check=True, cwd=template, env=env, timeout=300)
        pdf = native_output / "pdf" / f"{PROJECT}_combined.pdf"
        registry = json.loads((figure_inputs / REGISTRY.name).read_bytes())
        with TemporaryDirectory(prefix="h3-pdf-layout-") as temporary:
            probe = Path(temporary) / "article.pdf"
            shutil.copyfile(pdf, probe)
            xml = subprocess.check_output(["pdftohtml", "-q", "-xml", "-zoom", "1", "-stdout", str(probe)], timeout=30)
            placements = admitted_pdf_illustrations(xml, len(registry))
        if check_sources() != inputs or git(ROOT, "rev-parse", "HEAD") != source_commit or git(ROOT, "status", "--porcelain"):
            raise ValueError("Manuscript source changed during the render")
        output.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(prefix=".h3-dymaxion-", dir=output.parent) as temporary:
            deliverables = Path(temporary) / "edition"
            deliverables.mkdir()
            shutil.copyfile(pdf, deliverables / f"{PROJECT}.pdf")
            rendered = standalone_html(native_output / "web/index.html", config, int(env["SOURCE_DATE_EPOCH"]))
            (deliverables / f"{PROJECT}.html").write_text(rendered, encoding="utf-8")
            for name in REPORTS:
                shutil.copyfile(native_output / "reports" / name, deliverables / name)
            for path in sorted((native_output / "data").glob("*.json")):
                shutil.copyfile(path, deliverables / path.name)
            receipt = {
                "source_commit": source_commit,
                "template_commit": TEMPLATE_COMMIT,
                "template_lock_sha256": digest(template / "uv.lock"),
                "source_date_epoch": int(env["SOURCE_DATE_EPOCH"]),
                "python": sys.version.split()[0],
                "native_tools": {
                    tool: subprocess.check_output([tool, "--version"], text=True, timeout=10).splitlines()[0]
                    for tool in ("pandoc", "pandoc-crossref", "xelatex", "bibtex")
                },
                "manuscript_inputs_sha256": inputs,
                "pdf_illustrations": placements,
                "native_html_sha256": digest(native_output / "web/index.html"),
                "artifacts_sha256": {path.name: digest(path) for path in sorted(deliverables.iterdir())},
            }
            (deliverables / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")
            deliverables.rename(output)
    finally:
        shutil.rmtree(project)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check manuscript inputs without Template or network")
    parser.add_argument("--template", type=Path, help="clean scratch checkout of the pinned Template revision")
    parser.add_argument("--output", type=Path, help="new export directory outside both checkouts")
    args = parser.parse_args()
    try:
        inputs = check_sources()
        if args.check:
            print(f"Verified {len(inputs)} manuscript inputs")
            return
        if args.template is None or args.output is None:
            parser.error("rendering requires --template and --output")
        export_edition(args.template.resolve(), args.output.resolve(), inputs)
        print(f"Exported PDF, standalone HTML and receipts to {args.output}")
    except (OSError, ValueError, KeyError, ElementTree.ParseError, subprocess.SubprocessError) as error:
        parser.exit(1, f"Manuscript: {error}\n")


if __name__ == "__main__":
    main()
