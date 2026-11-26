---
name: uusi-tarina
description: Build a new story (a page that tells something about Finland's public finances) on top of the Selkobudjetti engine. Use when someone wants their own view of the data.
---

1. Copy `template/` to a new folder or repo. Set `window.ENGINE` in `index.html` to the Selkobudjetti address (`..` inside this repo, `http://localhost:8000` with `node scripts/serve.mjs`, or the public URL).
2. Put the story's own content in its `data/tarina.json`: labels under `tekstit`, amounts under `pysahdykset`, and a `lahde` for anything not from the engine.
3. Use the engine for all maths: `luo(base, { vuosi })` for context (set the year your amounts are from, so conversions use that year's spending and costs), `vuodeksi()` to change year, `vaikutus()` for people/time/lifetimes/services, `tuloluokat()` / `yritykset()` / `konsernit()` for ready-made stops, `syva()` for multi-year data, `muutos()`, `reaali()`, `bktOsuus()` for comparisons. In Node pass `lataa` to `luo` to read files from disk. Do not recompute or restate engine numbers.
4. Compose with `engine/ui.js`: `vuosivalitsin`, `jakauma`, `vaikutus`, `ajassa`, `alaviitteet`, or single blocks (`kartta`, `vuosi`, `tilkut`).
5. Rules: show "powered by Selkobudjetti" with a link to the method (the `alaviitteet` block does this); never present changed numbers as Selkobudjetti's; personal data is the story owner's responsibility and never goes into the Selkobudjetti repo.
6. Keep the house style unless the story has its own: no hand-written prose in the page, labels in JSON.
