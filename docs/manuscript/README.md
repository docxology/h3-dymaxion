# H3-Dymaxion technical manuscript

*Rendering H3 Cells on Mercator and Dymaxion Maps* follows an H3 cell boundary into a geographic Leaflet view and a planar Dymaxion view. The numbered Markdown files contain the article. [Configuration](config.yaml) · [References](references.bib) · [Citation](../../CITATION.cff) · [Zenodo draft metadata](zenodo-metadata.json)

## Check the sources

From the repository root, run the source check with Python 3.12 or newer. It verifies the numbered files, bibliography, and links to registered figures, and records the measurement and citation inputs for the render receipt.

```sh
python3 docs/manuscript/render.py --check
```

Review implementation claims against the corresponding tests and run the [client gates](../../AGENTS.md#install-and-verify). Use the same locked client installation to replay the manuscript measurements from the repository root.

```sh
node docs/manuscript/evidence/measure.mjs --check
```

The measurement script compares its results with the checked JSON record. [Measurement evidence](evidence/measurements.json)

## Render both editions

Use clean source and renderer checkouts. In a separate scratch checkout of the [pinned Docxology Template rendering pipeline](https://github.com/docxology/template/tree/87704feae0a4490ef7dad9c931d268e8c30273c2), check out commit `87704feae0a4490ef7dad9c931d268e8c30273c2`. Install its locked Python 3.14 or newer environment with `uv`. Put Pandoc, its matching pandoc-crossref build, XeLaTeX, BibTeX, and the Poppler utilities including `pdftohtml` on `PATH`. Install the corresponding TeX packages and fonts. The verified Linux toolchain uses Pandoc 3.12.1 and pandoc-crossref 0.3.26.

From the h3-dymaxion repository root, set `template_dir` to that checkout and `edition_dir` to a new directory outside both checkouts.

```sh
uv sync --directory "$template_dir" --locked --no-default-groups
"$template_dir/.venv/bin/python" docs/manuscript/render.py \
  --template "$template_dir" --output "$edition_dir"
```

The renderer clones the exact source commit into the Template checkout's ignored working directory. It runs Markdown validation, Stage 03 rendering, and Stage 04 output validation, checks that each PDF figure fits on its page, then removes the disposable checkout. Stage 04 checks the frozen measurements and a source-hashed record of the rounded scientific-notation mantissas and directional coordinate magnitudes printed in the article. The export includes both evidence files and the native validation, manuscript composition, and rendered provenance records. Its receipt records the source and Template commits, the dependency lock, native tool versions, figure positions, and file hashes.

Open `h3-dymaxion.pdf` for print and `h3-dymaxion.html` for a self-contained browser copy. The PDF flows from the title and overview figure into the article. Its outline carries the section links. The HTML includes a contents list, the attribution from `config.yaml`, the figures, and the fonts. Keep the complete export outside the repository.

## Update the figures

The figure producer reads the checked measurements and the installed client’s geometry helpers. Run it with `--check` to verify the tracked SVGs. Omit `--check` to regenerate them after updating the measurements or figure design. Rasterize each regenerated SVG with librsvg 2.60.0 and DejaVu fonts. [Figure registry](figures/figure_registry.json)

```sh
node docs/manuscript/figures/generate-figures.mjs --check
rsvg-convert --zoom 2 --output docs/manuscript/figures/coordinate-contract.png \
  docs/manuscript/figures/coordinate-contract.svg
```
