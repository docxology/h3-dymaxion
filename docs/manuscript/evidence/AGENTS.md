# Measurement evidence

Follow the [manuscript guide](../AGENTS.md) and the [measurement index](README.md).
For a byte-for-byte replay, use a Linux x64 checkout with the Node.js release
in `.node-version`, install the checked client lockfile with
`npm --prefix client ci`, and run each measurement producer with `--check`. The
receipts include the checked lockfile digest, so a different client lock
changes the replay output.

When updating receipts, review their input digests, corresponding figure data,
and article claims together. Keep the measurement environment recorded.
