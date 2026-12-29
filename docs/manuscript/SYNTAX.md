# Writing the H3 Dymaxion manuscript

Edit the numbered Markdown files in this directory. Keep the paper title,
authors and publication details in [config.yaml](config.yaml) and sources in
[references.bib](references.bib). The [published edition](README.md#read-and-cite-the-published-paper)
has its own source revision and receipt.

## Reading order

The standard Markdown build follows `files` in [config.yaml](config.yaml).
The [edition source check](render.py) compares the numbered files in filename
order with `ARTICLE_FILES`. Files with the same number sort by the rest of
the filename. Keep both lists and the [example](config.yaml.example) in sync.

| Section | Top-level label |
| --- | --- |
| [Abstract](00_abstract.md) | `sec:abstract` |
| [Introduction](01_introduction.md) | `sec:introduction` |
| [How the client draws an H3 cell](02_architecture.md) | `sec:architecture` |
| [Methods](02_methods.md) | `sec:methods` |
| [Results](03_results.md) | `sec:results` |
| [Evaluating placement, sampling, and distortion](03_verification.md) | `sec:verification` |
| [Discussion](04_discussion.md) | `sec:discussion` |
| [What these results support](04_limitations.md) | `sec:limitations` |
| [References](99_references.md) | `sec:references` |

Start each section with a heading such as `# Methods {#sec:methods}`.
Use `##` for subsections and give each label a unique name. The references
section contains just its heading. The [LaTeX preamble](preamble.md) controls
print layout and stays outside the section list.

## Citations and cross-references

Use a BibTeX key such as `[@h3js]` to cite a source. Use a label such as
`[@sec:center-membership]` to refer to a section or `[@tbl:round-trip-results]`
to refer to a table. Put the table label at the end of its caption, as in
[the verification section](03_verification.md). The native editions use
Pandoc and pandoc-crossref. Leave the numbering to the renderer.

Give a figure a relative PNG path and the matching label from the
[figure registry](figures/figure_registry.json). For example, the
[architecture section](02_architecture.md) uses this pattern.

```markdown
![Two pieces of one H3 cell on the unfolded net.](figures/seam-paths.png){#fig:seam-paths}
```

Refer to that illustration with `[@fig:seam-paths]`. Keep the registry's
filename and alternative text, the generated SVG and the PNG together.
Follow the [figure workflow](README.md#update-the-figures) when they change.

## Measurements and checks

Write measured values directly in the article. The standard validator rejects
unresolved substitution tokens. Check the units, window, resolution and
denominator against the [measurement receipts](evidence/README.md).
For example, center precision divides matches by sampled indices and center
recall divides them by reference centers. The edition script stages the
receipts and selected rounded values for validation.

From the repository root, check the sources and run the renderer tests.

```sh
python3 docs/manuscript/render.py --check
python3 -B -m unittest discover -s docs/manuscript -p test_render.py
```

With the [development dependencies](../../pyproject.toml) installed, run
`python3 -B -m pytest tests/test_repository_standard.py` to compare the
configured Markdown assembly with the numbered sources and check the
article's citation keys and labels. For the PDF and self-contained HTML,
follow the [pinned edition procedure](README.md#render-both-editions).
