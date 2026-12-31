# Versioning and releases

The planned development version is `2026.12.31`. New versions use calendar
dates in `YYYY.MM.DD` form. A planned version identifies a development
edition and does not establish a publication date.

Set the version in `pyproject.toml` and align the root `package.json`,
`codemeta.json`, `CITATION.cff`, both manuscript configuration files and
the first numbered heading in [the changelog](../../CHANGELOG.md).
Run `python scripts/build_api_docs.py --write` to refresh the API index.
The private client has its own version and lockfile.

The [1.0.0 software release](../releases/v1.0.0.md) retains its original
version and date. The [archived preprint](../manuscript/README.md#read-and-cite-the-published-paper)
is tagged `manuscript-v1`. Its [DOI](https://doi.org/10.5281/zenodo.24796567)
belongs to that edition. Keep its citation separate from development metadata.

Before release, run the [verification checks](../verification.md), update the
release notes under `docs/releases/`, and obtain maintainer authorization
for the tag. Never move or delete tags or minted DOIs.
