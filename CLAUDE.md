# Selkobudjetti

Open-source engine for making Finland's public finances legible: where public money comes from, where it goes, and what a given tax payment corresponds to. Site language: Finnish. Maintainer: see README.

Selkobudjetti is neutral infrastructure; others build their own stories on top of it. The expected builder works with a coding agent, so this repo is designed agent-first.

## Rules (do not drift)

- **Data-driven, no prose.** Pages visualize data. No hand-written narrative. Labels live in `data/ui.json`; every number lives in a `data/*.json` with a `lahde` (name + url). HTML holds no content.
- **Neutral.** No opinion, no commentary. Anyone must be able to reproduce every figure. The engine does not police how stories frame things, only attribution and accuracy.
- **No named private individuals in the data, ever** – not in data, docs, tests or commit messages (the maintainer's credit is fine). `scripts/validate.mjs` rejects person files and person layers. Companies: the Tax Administration's public list as is, above the threshold (`scripts/hae/yhteisot.json`); it can include one-owner investment companies, so never name or hint at owners. Linking a company to a named founder or owner is editorial and belongs to stories, not here – also not as an unnamed group ("founders").
- **Words match the statistics.** The per-resident figure is *spending* (incl. pensions, benefits, interest), not "services"; the deficit is net borrowing; payers are legal payers, income tax or corporate tax only. Read `docs/menetelma.md` before changing any calculation or label.
- **Conversions use tax-funded spending** per resident (spending × tax share ÷ mean population); other income and the deficit are shown separately, never mixed in.
- **Look: classic Finnish modernism.** Flat colour fields (cobalt, linen, black, poppy red, mustard), circles and squares, one geometric grotesk (Jost). No gradients, shadows or decoration. Do not copy specific protected designs.
- **No dependencies, no build step.** Plain HTML/CSS/ES modules; scripts use Node stdlib only.
- **No scraping of media sites.** Fetch only from official open-data sources.

## Run

```bash
node scripts/serve.mjs        # http://localhost:8000, with CORS so other stories can load the engine
node scripts/hae.mjs [id …]   # fetch series from official APIs; HAE_TALLENNA=.cache/hae records, HAE_TOISTA=.cache/hae replays offline
node scripts/validate.mjs     # data + accounting identities + engine smoke test (also in CI)
node --test scripts/testit.mjs
```

Method choices (contestable, for reviewers): `docs/menetelma.md`. Read it before changing any calculation.

Deploy: `.github/workflows/pages.yml` validates and publishes to GitHub Pages on push to `main`. `.github/workflows/hae.yml` fetches monthly and opens a PR (never pushes to `main`); needs "Allow GitHub Actions to create and approve pull requests".

## Layout

- `engine/selko.js` – data loading and all maths, no UI. Everything is a yearly series; a context is one year. `luo(base, { vuosi, lataa })` → `{ U, D, vuodet, vuosi, K, perusvuosi }`; `vuodeksi(ctx, v)`; `laskeVuosi(D, v)` → year figures (menot, tulot, verot, alijäämä, keskiväkiluku, perAsukas, funding shares); `arvo/vuodet/lahinVuosi` series access; `muutos` (nominal + real), `reaali` (CPI), `perAsukas`, `bktOsuus`; `vaikutus(verot, ctx)` → people, minutes, lifetimes, municipality, service units at that year's costs (`palvelunHinta`); `tuloluokat` (deciles + top 1 % / 0.1 % by official brackets), `yritykset` (entities, open data), `konsernit` (media group list) → slider stops; `yhtioSlugit` (unique company slugs); `syva` (official years replace overlapping media periods; `henkilovuodet` per period's own years); `vuodenOsat`; `rahoitusSarja`, `tehtavat`, `MITTARIT` for time views.
- `engine/ui.js` – building blocks, each renders into an element: `vuosivalitsin`, `jakauma` (bars + slider), `vaikutus` (impact view), `ajassa` (time series: funding or one function; € per resident real / % GDP / nominal), `alaviitteet` (footnotes incl. preliminary years, breaks, revisions, sources with update dates), `kartta`, `vuosi`, `tilkut`, `tekstit`.
- `engine/style.css` – tokens and all component styles.
- `index.html` + `assets/app.js` – Selkobudjetti's own open story: taxes by payer (companies, income groups) for a selected year; the year selector drives every block.
- `template/` – minimal starter for a new story (with year selector). `.claude/skills/` – skills for recurring jobs.
- `scripts/hae.mjs` + `scripts/hae/` – fetchers (PxWeb, company CSV), dataset definitions, revision log. `scripts/hae/yhteisot.json` – yearly company-list URLs and the 10 M€ threshold.
- `data/` (fetched; never hand-edit) – `julkinen-talous` (15ah: OTES, OTRS, B9) · `verot` (15aj) · `bkt` (15a9) · `vaesto` (11s1 mean population) · `khi` (CPI) · `kuphi` (basic-services price index) · `menot-tehtavittain` (COFOG 12a6) · `kunnat` (11ra) · `tuloverot-kymmenyksittain` · `tuloverot-huipputulot` (both incl. church tax as its own column; the engine subtracts it) · `yritykset` (with business-register industry codes). Format: `{ id, kuvaus, lahde{nimi,url,api,paivitetty,lisenssi,haettu}, yksikko, sarakkeet, tunnukset?, ennakko[], katkokset[], revisiot[], rivit[[vuosi, …, arvo]] }`.
- `data/` (hand-kept) – `ui.json` labels · `palvelut.json` unit costs (vuosi + indeksi, or laskettu) · `ketjut.json` (company-level only) · `konsernit.json` · `site.json`. `data/LICENSE.md` – CC BY 4.0.

## How a story consumes the engine

A story sets one address (`window.ENGINE`), then `import()`s `engine/selko.js` and `engine/ui.js` from it and loads the engine CSS from it. Locally that is `http://localhost:8000`; in production the public Selkobudjetti URL (GitHub Pages serves with CORS). Stories keep their own data and labels in their own repo and pass extra sources to `alaviitteet`. See `template/` and the `uusi-tarina` skill.

Rules for stories: show "powered by Selkobudjetti" with a link to the method; never present changed numbers as Selkobudjetti's; personal data is the story owner's responsibility and never flows back here.

## State

Yearly series 1981–2025 fetched from Statistics Finland, the Tax Administration and the business register; engine with year selector, time view, real/GDP measures, preliminary/break/revision flags; validator checks accounting identities and cross-table consistency. Reviewed before first release by four independent reviews (statistics, public finance, engineering, neutrality/privacy/accessibility).

Known weaknesses (shown on the site as notes):

- COFOG (12a6) lags the national accounts; the latest year's total differs.
- Top 1 % / 0.1 % use the nearest official bracket boundary (actual share shown), not exact percentiles.
- Company data per legal entity from 2020; groups only in the media-sourced `konsernit.json`.
- Service unit costs come from single years and are index-rolled (KUPHI, a municipal index) to other years, marked as estimates; none before 2015. Several cite media summaries of THL figures; replace with THL tables.

## Next tasks

1. Companies as the full open story: by industry and municipality, over years; company open data 2011–2019 (avoindata.fi); payroll and other tax layers only from sourced tax-footprint reports.
2. Open-source project: issue templates (incl. a non-coder "this number is wrong" form), starter issues, a versioned engine path for stories (`/v1/engine/`). Check what the State Treasury already publishes (tutkihallintoa.fi / tutkibudjettia.fi) and build on it.
3. Measures: public-consumption volume as a service-quantity measure; a view without social-security funds (S1314).
4. Later: "my receipt" (salary → all taxes incl. VAT estimate → where each euro goes); revenue → spending flow drillable to budget lines; municipality and wellbeing-county views.

Decided: spending is always shown in three parts (taxes / other income / deficit); conversions use the tax-funded part (2024: 20 712 € per resident).
