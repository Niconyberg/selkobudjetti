---
name: vuosipaivitys
description: Yearly update of Selkobudjetti when new official figures are published (tax data in November, spending and deficit from Statistics Finland).
---

Most data is fetched, not hand-kept. The scheduled GitHub Action (`.github/workflows/hae.yml`) runs `scripts/hae.mjs` monthly and opens a PR; this skill covers what it cannot do.

1. Company list: in November the Tax Administration publishes a new CSV on https://vero.fi/tietoa-verohallinnosta/tilastot/avoin_dat/. Add its URL under the new tax year in `scripts/hae/yhteisot.json`, then run `node scripts/hae.mjs yritykset`. A year is refetched only if its URL changes (the data is final).
2. Run `node scripts/hae.mjs` (or trigger the Action). Review the diff: new years, `ennakko` years, and every entry added to `revisiot`. A large revision deserves a look at the source before merging.
3. New definition break (e.g. a classification change): add it to `katkokset` in the dataset definition in `scripts/hae.mjs`, with a source, and its label in `data/ui.json` → `huomiot.katkokset`.
4. Unit costs in `data/palvelut.json`: check each source for a newer year; update `hinta` and `vuosi` together.
5. Run `node --test scripts/testit.mjs` and `node scripts/validate.mjs`, then the `tarkista-luku` skill on the headline figures.
