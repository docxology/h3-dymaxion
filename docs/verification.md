# Verification — H3 Dymaxion Map

Run these checks from a clean checkout with the Node.js version in
`.node-version`, Python 3.12 or newer and the Python development dependencies
in `pyproject.toml`.

```bash
npm --prefix client ci
npm run check
python -m pytest -q tests/test_repository_standard.py
python -B docs/manuscript/render.py --check
python -B -m unittest discover -s docs/manuscript -p test_render.py
python scripts/check_versioning.py --root .
python scripts/build_api_docs.py --check
python scripts/render_manuscript.py --root . --validate-only
python scripts/check_compliance.py --root .
```

| Surface | Verified by |
| --- | --- |
| Repository tests | `npm --prefix client ci && npm run check` |
| CI workflows | `.github/workflows/ci.yml` |
| Manuscript sources | `python scripts/render_manuscript.py --root . --validate-only` (and render/check when applicable) |
| API docs freshness | `python scripts/build_api_docs.py --check` |
| Version consistency | `python scripts/check_versioning.py --root .` |
| Standard conformance | `python scripts/check_compliance.py --root .` |

## What this proves

The checks establish that the code tests pass in the documented environment,
that `docs/manuscript/` sources are complete and have no unresolved
placeholders, that `docs/api/index.md` matches the generated source index,
that the planned calendar version agrees across package metadata, citation and
changelog, and that all required docxology public-repository standard surfaces
exist. They do not independently validate scientific claims or external
services; repository-specific evidence and limitations live in `docs/` and the
manuscript.
