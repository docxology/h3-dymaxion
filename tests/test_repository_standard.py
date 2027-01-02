"""Repository-standard conformance tests for h3-dymaxion."""

from datetime import date
import json
from pathlib import Path
import re
import subprocess
import sys
import tomllib

import yaml

from docs.manuscript.render import article_header, read_article
from scripts._docxology_standard.manuscript import render_manuscript

ROOT = Path(__file__).resolve().parents[1]
MANUSCRIPT = ROOT / "docs/manuscript"
VERSION = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))["project"]["version"]


def test_required_docs_exist() -> None:
    for rel in (
        "docs/README.md",
        "docs/documentation-index.md",
        "docs/repository-standard.md",
        "docs/verification.md",
        "docs/manuscript/README.md",
        "docs/manuscript/config.yaml",
        "docs/manuscript/references.bib",
        "docs/api/README.md",
        "docs/api/index.md",
        "CONTRIBUTING.md",
        "CHANGELOG.md",
        "CITATION.cff",
    ):
        assert (ROOT / rel).is_file(), rel
        assert (ROOT / rel).stat().st_size > 0, rel


def test_manuscript_declares_files_and_version(tmp_path: Path) -> None:
    sections, article = read_article(MANUSCRIPT)
    for name in ("config.yaml", "config.yaml.example"):
        config = yaml.safe_load((MANUSCRIPT / name).read_text(encoding="utf-8"))
        assert config["paper"]["version"] == VERSION
        assert config["files"] == [path.name for path in sections]
    render_manuscript(ROOT, tmp_path, formats=("md",))
    assert (tmp_path / "_combined_manuscript.md").read_text(encoding="utf-8") == article
    assert "{{" not in article


def test_article_references_resolve() -> None:
    sections, article = read_article(MANUSCRIPT)
    for path in sections[1:-1]:  # Each body section cites a source or a result.
        assert "[@" in path.read_text(encoding="utf-8"), path.name
    labels = re.findall(r"\{#((?:sec|fig|tbl):[\w-]+)\}", article)
    assert len(labels) == len(set(labels))
    bibliography = (MANUSCRIPT / "references.bib").read_text(encoding="utf-8")
    keys = re.findall(r"^@\w+\{([^,]+),", bibliography, re.MULTILINE)
    assert len(keys) == len(set(keys))
    references = set(re.findall(r"@([\w:-]+)", article))
    assert not references.difference(keys, labels)


def test_writing_guide_links_to_article_sources() -> None:
    guide = (MANUSCRIPT / "SYNTAX.md").read_text(encoding="utf-8")
    targets = re.findall(r"\]\(([^)#]+)(?:#[^)]*)?\)", guide)
    for target in targets:
        if "://" not in target:
            assert (MANUSCRIPT / target).is_file(), target
    sections, _ = read_article(MANUSCRIPT)
    assert all(path.name in targets for path in sections)


def test_software_metadata_agrees_with_citation_and_package() -> None:
    package = json.loads((ROOT / "package.json").read_bytes())
    citation = yaml.safe_load((ROOT / "CITATION.cff").read_text(encoding="utf-8"))
    metadata = json.loads((ROOT / "codemeta.json").read_bytes())
    assert metadata["name"] == package["name"]
    assert metadata["codeRepository"] == citation["repository-code"]
    assert package["license"] == citation["license"]
    assert metadata["license"] == f"https://spdx.org/licenses/{package['license']}"


def test_version_alignment() -> None:
    assert re.fullmatch(r"[0-9]{4}\.[0-9]{2}\.[0-9]{2}", VERSION)
    date.fromisoformat(VERSION.replace(".", "-"))
    for name in ("package.json", "codemeta.json"):
        assert json.loads((ROOT / name).read_bytes())["version"] == VERSION, name
    citation = yaml.safe_load((ROOT / "CITATION.cff").read_text(encoding="utf-8"))
    assert citation["version"] == VERSION
    api = (ROOT / "docs/api/index.md").read_text(encoding="utf-8")
    assert f"Package version: `{VERSION}`" in api.splitlines()

    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    headings = re.findall(r"^## \[[0-9].*$", changelog, re.MULTILINE)
    assert headings[0] == f"## [{VERSION}] (planned)"
    assert sum(line.startswith(f"## [{VERSION}]") for line in headings) == 1
    assert "## [1.0.0] - 2026-12-26" in headings
    assert "date-released" not in citation
    assert "doi" not in citation


def test_published_paper_is_separate_from_development_edition() -> None:
    citation = yaml.safe_load((ROOT / "CITATION.cff").read_text(encoding="utf-8"))
    preferred = citation["preferred-citation"]
    assert preferred["doi"] == "10.5281/zenodo.24796567"
    assert preferred["url"] == f"{citation['repository-code']}/releases/tag/manuscript-v1"

    config = yaml.safe_load((MANUSCRIPT / "config.yaml").read_text(encoding="utf-8"))
    publication = config["publication"]
    assert publication["release_status"] == "unreleased"
    assert not publication.get("doi")
    archive = publication["archived_edition"]
    assert archive["tag"] == "manuscript-v1"
    assert archive["doi"] == preferred["doi"]
    assert archive["source_commit"] == "90cf4cebbde493521f62861540dcb40287d786cf"

    header = article_header('<header id="title-block-header"></header>', config, 0)
    assert preferred["doi"] not in header
    assert "DOI: Not assigned" in header


def test_renderer_rejects_an_unknown_format_before_writing(tmp_path: Path) -> None:
    output = tmp_path / "render"
    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts/render_manuscript.py"),
            "--formats",
            "md,hmtl",
            "--output-dir",
            str(output),
        ],
        capture_output=True,
        text=True,
        cwd=ROOT,
        check=False,
    )
    assert result.returncode == 2, result.stderr
    assert "unsupported manuscript formats: hmtl" in result.stderr
    assert not result.stdout
    assert not output.exists()
