# Changelog

All notable changes to `h3-dymaxion` are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
New development uses [calendar versions](docs/guides/versioning-and-releases.md).

## [Unreleased]

## [2026.12.31] (planned)

### Changed

- Align software metadata and manuscript sources on a planned calendar version.
  The published preprint remains available as `manuscript-v1`.
- Read the generated API version from `pyproject.toml`.

### Fixed

- Replaced manuscript boilerplate with an account of H3 cell selection,
  seam clipping and the recorded sampling comparison. Documented the article
  syntax and added checks for section order and references.
- Corrected the project name, repository link and MIT license metadata.
- Added ignore rules for Python bytecode.

## [1.0.0] - 2026-12-26

### Added

- Docxology public-repository standard surfaces: `docs/`, `docs/manuscript/`,
  `docs/api/`, `docs/guides/`, verification notes, citation metadata, tests/CI
  baseline, and version alignment.
