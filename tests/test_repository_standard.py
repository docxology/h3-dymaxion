"""Repository-standard conformance tests for h3-dymaxion."""

import json
from pathlib import Path
import re

import yaml

from docs.manuscript.render import read_article
from scripts._docxology_standard.manuscript import render_manuscript

ROOT = Path(__file__).resolve().parents[1]
MANUSCRIPT = ROOT / "docs/manuscript"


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
        assert config["paper"]["version"] == "1.0.0"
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
    assert "1.0.0" in (ROOT / "CITATION.cff").read_text(encoding="utf-8")
    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    headings = [m.group(1) for m in re.finditer(r"^##\s+\[?([^\]\s]+)\]?", changelog, re.M) if m.group(1).lower() != "unreleased"]
    assert headings and headings[0] == "1.0.0"
