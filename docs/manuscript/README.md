# H3-Dymaxion technical manuscript

*Geographic coordinate contracts in the H3-Dymaxion map client* follows a cell boundary from H3 into the geographic Leaflet view and the projected Dymaxion view. The numbered Markdown files contain the article. [Configuration](config.yaml) · [References](references.bib) · [Documentation index](../README.md)

## Check the sources

From the repository root, run the source check with Python 3.12 or newer. It verifies the numbered files, bibliography, and links to registered figures using the standard library.

```sh
python3 docs/manuscript/render.py --check
```

Review changes to implementation claims against the corresponding tests and run the [client gates](../../AGENTS.md#gates).

## Render both editions

Use clean source and renderer checkouts. In a separate scratch checkout of the [pinned Docxology Template rendering pipeline](https://github.com/docxology/template/tree/87704feae0a4490ef7dad9c931d268e8c30273c2), check out commit `87704feae0a4490ef7dad9c931d268e8c30273c2`. Install its locked Python 3.14 or newer environment with `uv`. Put Pandoc, its matching pandoc-crossref build, XeLaTeX, BibTeX, and their fonts and packages on `PATH`. The verified Linux toolchain uses Pandoc 3.12.1 and pandoc-crossref 0.3.26.

From the h3-dymaxion repository root, set `template_dir` to that checkout and `edition_dir` to a new directory outside both checkouts.

```sh
uv sync --directory "$template_dir" --locked --no-default-groups
"$template_dir/.venv/bin/python" docs/manuscript/render.py \
  --template "$template_dir" --output "$edition_dir"
```

The renderer clones the exact source commit into the Template checkout's ignored working directory. It runs Markdown validation, Stage 03 rendering, and Stage 04 output validation, then removes the disposable checkout. The PDF and standalone HTML are exported with the native validation, manuscript composition, and rendered provenance records. The export receipt records source and Template commits, the dependency lock, native tool versions, and file hashes.

Open `h3-dymaxion.pdf` for print and `h3-dymaxion.html` for a self-contained browser copy. The HTML carries its own figure, favicon, and fonts. The references link to their published sources. Keep the complete export outside the repository.

## Update the figure

Edit [the source SVG](figures/coordinate-contract.svg) and regenerate its PNG with librsvg 2.60.0 and DejaVu fonts. The figure registry keeps the accessible description and stable label. [Figure registry](figures/figure_registry.json)

```sh
rsvg-convert --zoom 2 --output docs/manuscript/figures/coordinate-contract.png \
  docs/manuscript/figures/coordinate-contract.svg
```
