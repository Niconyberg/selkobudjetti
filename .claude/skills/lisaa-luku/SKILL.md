---
name: lisaa-luku
description: Add or correct a number in Selkobudjetti's data (unit cost, spending figure, company tax, municipality population). Use when someone has a figure and a source.
---

1. Fetched datasets (README table, "haettu") are never edited by hand: if one is wrong, fix `scripts/hae.mjs` and re-run it. Hand-kept files: `palvelut.json`, `ketjut.json` (company-level only), `konsernit.json`.
2. Every figure needs `lahde` with `nimi` and a working `url` to the primary source (statistics office, agency report). Media articles only when no primary source exists; say so in `huomio`.
3. Keep units and year explicit. A unit cost needs `vuosi` and `indeksi` (`kuphi` for services, `khi` for cash benefits, `null` if it must not be rolled to other years) so other years can be estimated; a cost derived from spending uses `laskettu`.
4. No named private individuals, ever (validator rejects person files). Companies only above the threshold in `scripts/hae/yhteisot.json`; no founders or owners, not even as an unnamed group.
5. Run `node scripts/validate.mjs`. Open the site (`node scripts/serve.mjs`) and check the number renders where expected, for more than one year.
6. If the change alters a result a reader sees, note the before/after in the PR description.
