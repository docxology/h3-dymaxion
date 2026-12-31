# H3-Dymaxion technical manuscript

*Rendering H3 Cells on Mercator and Dymaxion Maps* follows an H3 cell boundary into a geographic Leaflet view and a planar Dymaxion view. The numbered Markdown files contain the article. See the [writing guide](SYNTAX.md) for section order, citations and figure labels. [Configuration](config.yaml) · [References](references.bib) · [Citation](../../CITATION.cff)

The [development edition](config.yaml) follows the repository’s
[calendar version](../guides/versioning-and-releases.md). It is unreleased
and has no assigned DOI. Local exports identify their source commit in the receipt.

## Read and cite the published paper

Zenodo published the open-access, MIT-licensed preprint on 2026-12-03.
Cite this archived edition with version DOI `10.5281/zenodo.24796567`.
The concept DOI is `10.5281/zenodo.24796566`. Both records leave the
version field empty. [Zenodo record](https://zenodo.org/records/24796567) ·
[DataCite metadata](https://api.datacite.org/dois/10.5281/zenodo.24796567)

Both records identify Daniel Ari Friedman by ORCID
`0000-0001-6232-9096`. Zenodo lists FractiAI as the affiliation.
DataCite lists FractiAI and Active Inference Institute.
[Zenodo record](https://zenodo.org/records/24796567) ·
[DataCite metadata](https://api.datacite.org/dois/10.5281/zenodo.24796567)

The records link the repository, exact source commit
`90cf4cebbde493521f62861540dcb40287d786cf`, and the `manuscript-v1`
release. Download the archived PDF, standalone HTML, evidence, and receipt
from that release. The build instructions below render the local checked-out
source revision. [Repository](https://github.com/docxology/h3-dymaxion) ·
[Published source](https://github.com/docxology/h3-dymaxion/commit/90cf4cebbde493521f62861540dcb40287d786cf) ·
[GitHub release](https://github.com/docxology/h3-dymaxion/releases/tag/manuscript-v1) ·
[Published receipt](https://github.com/docxology/h3-dymaxion/releases/download/manuscript-v1/receipt.json)

## Check the sources

From the repository root, run the source check with Python 3.12 or newer. It checks the exact set of numbered files, their opening labels and bodies, and the registered figure references. Rendering also hashes the source, measurement, figure, and citation inputs for its receipt.

```sh
python3 docs/manuscript/render.py --check
```

Review implementation claims against the corresponding tests and run the [client gates](../../AGENTS.md#install-and-verify). The locked client installation also replays the coordinate, coverage, and distortion experiments. [Reproduction commands](../README.md#reproduce-the-papers-evidence) · [Measurement methods](evidence/README.md)

## Render both editions

Use clean source and renderer checkouts. The [Docxology Template renderer](https://github.com/docxology/template/tree/87704feae0a4490ef7dad9c931d268e8c30273c2) is pinned to commit `87704feae0a4490ef7dad9c931d268e8c30273c2`. Install `uv`, Python 3.14, Pandoc with a `pandoc-crossref` build for that same Pandoc version, XeLaTeX, BibTeX, and Poppler's `pdftohtml`. The Linux verification used Python 3.14.10, Pandoc 3.14, pandoc-crossref 0.3.26 built against Pandoc 3.14, and TeX Live 2025. Install the TeX packages and fonts required by the pinned Template.

From the h3-dymaxion repository root, set `template_dir` to a new scratch checkout path and `edition_dir` to a new path outside both checkouts.

```sh
git clone https://github.com/docxology/template.git "$template_dir"
git -C "$template_dir" checkout --detach 87704feae0a4490ef7dad9c931d268e8c30273c2
uv sync --directory "$template_dir" --locked --no-default-groups --python 3.14
UV_OFFLINE=1 "$template_dir/.venv/bin/python" docs/manuscript/render.py \
  --template "$template_dir" --output "$edition_dir"
```

The renderer clones the exact source commit into the Template checkout's ignored working directory. It runs Markdown validation, Stage 03 rendering, and Stage 04 output validation, checks that each PDF figure fits on its page, then removes the disposable checkout. Stage 04 checks the frozen measurement receipts and source-hashed display values for the rounded quantities printed in the article. The export includes the evidence and the native validation, manuscript composition, and rendered provenance records. Its receipt records the source and Template commits, the dependency lock, native tool versions, figure positions, and file hashes.

Open `h3-dymaxion.pdf` for print and `h3-dymaxion.html` for a self-contained browser copy. The PDF flows from the title and overview figure into the article. Its outline carries the section links. The HTML includes a contents list, the attribution from `config.yaml`, and the embedded figures. Keep the complete export outside the repository.

## Update the figures

The figure producer reads the checked measurements and the installed client’s geometry helpers. Run it with `--check` to verify the tracked SVGs and confirm that every registered PNG matches the raster manifest, which records each SVG digest and PNG byte size and digest. Omit `--check` to regenerate the SVGs after updating the measurements or figure design. Rasterize each regenerated SVG with librsvg 2.60.0 and DejaVu fonts at 2x zoom, refresh the raster manifest, and rerun the check. [Figure registry](figures/figure_registry.json) · [Raster manifest](figures/raster_manifest.json)

```sh
node docs/manuscript/figures/generate-figures.mjs --check
rsvg-convert --zoom 2 --output docs/manuscript/figures/coordinate-contract.png \
  docs/manuscript/figures/coordinate-contract.svg
node docs/manuscript/figures/generate-figures.mjs --write-raster-manifest
node docs/manuscript/figures/generate-figures.mjs --check
```
