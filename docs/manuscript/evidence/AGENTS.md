# Measurement evidence

Follow the [manuscript guide](../AGENTS.md) and the [measurement index](README.md).
For a byte-for-byte replay, use a separate checkout of the [archived source
commit](https://github.com/docxology/h3-dymaxion/tree/0ce33aa2e3289725a40a4b8e53d065285280e90c)
on Linux x64 with Node.js 26.14.0. Install from that checkout's client lockfile
and run each measurement producer with `--check`. The receipts include the
archive lockfile digest, so a different client lock changes the replay output.

When updating receipts, review their input digests, corresponding figure data,
and article claims together. Keep the measurement environment recorded.
