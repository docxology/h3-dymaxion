# Manuscript source

*Geographic coordinate contracts in the H3-Dymaxion map client* is an unreleased technical manuscript. The numbered files contain the article, and
`references.bib` links primary repository sources at the reviewed base. Review implementation
claims against the accompanying local change when applying the patch.

## Render the manuscript

Use a separate [docxology/template checkout](https://github.com/docxology/template/tree/87704feae0a4490ef7dad9c931d268e8c30273c2) at
`87704feae0a4490ef7dad9c931d268e8c30273c2` with its locked Python environment, Pandoc, matching pandoc-crossref and TeX toolchain.

From that renderer checkout, set `project_checkout` to the absolute path of a disposable project
checkout with this documentation, then run the source, render and validation stages.

```sh
uv sync --locked
mkdir -p projects/working
ln -s "$project_checkout" "projects/working/h3-dymaxion"
uv run --no-sync python -m infrastructure.validation.cli markdown "$project_checkout/docs/manuscript"
uv run --no-sync python scripts/pipeline/stage_03_render.py --project working/h3-dymaxion
uv run --no-sync python scripts/pipeline/stage_04_validate.py --project working/h3-dymaxion
```

Review the combined PDF under `output/pdf/`, the HTML entry at `output/web/index.html`,
and the validation and provenance records under `output/reports/`. Keep generated editions
separate from the manuscript source. Run the project checks described in the documentation
index when updating an implementation claim. [Documentation index](../README.md)
