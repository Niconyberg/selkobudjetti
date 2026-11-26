---
name: tarkista-luku
description: Verify a figure shown by Selkobudjetti against its source. Use when asked whether a number is right, or before a release.
---

1. Locate the figure in `data/*.json`. Fetched series have `lahde.api` (the PxWeb table) and `lahde.url` (the human-readable table); open the table and select the same year and code (`tunnus`).
2. Confirm value, unit, year and definition match the source. Check `ennakko` (preliminary years), `katkokset` and `revisiot`.
3. If it is computed (people covered, minutes, service units, top 1 %), recompute with `engine/selko.js` (`laskeVuosi`, `vaikutus`, `huippuryhma`, `palvelunHinta`) and the choices in `docs/menetelma.md`, and compare with what the site shows for the same year.
4. Report: matches / differs (with both values and the likely reason) / source unreachable. Never silently change a number; fix the fetch or the hand-kept file with its source.
