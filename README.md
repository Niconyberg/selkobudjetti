# Selkobudjetti

Avoin moottori Suomen julkisen talouden havainnollistamiseen: mistä julkiset rahat tulevat, mihin ne menevät ja mitä tietty verosumma vastaa. Kaikki luvut tulevat virallisista avoimista lähteistä (Tilastokeskus, Verohallinto), ja jokainen luku on toistettavissa lähteestään.

*An open engine that makes Finland's public finances legible: where public money comes from, where it goes, and what a given tax payment corresponds to. Every figure comes from official open data and can be reproduced from its source.*

## Käyttö

```bash
node scripts/serve.mjs          # sivu: http://localhost:8000
node scripts/hae.mjs            # hae aineistot rajapinnoista
node scripts/validate.mjs       # tarkista data ja laskenta
node --test scripts/testit.mjs  # testit
```

Ei riippuvuuksia eikä build-vaihetta: HTML, CSS ja JavaScript-moduulit sekä Node 22.

## Oma tarina moottorin päälle

Kopioi `template/`, aseta `window.ENGINE` Selkobudjetin osoitteeksi ja muokkaa `data/tarina.json`. Moottori laskee, tarina valitsee, mitä näytetään.

```js
const { luo } = await import(`${ENGINE}/engine/selko.js`);
const ui = await import(`${ENGINE}/engine/ui.js`);
const ctx = await luo(ENGINE, { vuosi: 2024 });   // muunnokset vuoden 2024 menoilla
ui.vaikutus(el, { nimi: 'Esimerkki', verot: 1_000_000 }, ctx);
```

Kerro, että luvut ja laskenta tulevat Selkobudjetista, äläkä esitä muutettuja lukuja Selkobudjetin lukuina.

## Menetelmä

Laskentavalinnat on kirjattu haastettaviksi: [docs/menetelma.md](docs/menetelma.md).

## Osallistu

Väärä luku, puuttuva lähde tai parannusehdotus: avaa issue tai pull request. Ohjeet: [CONTRIBUTING.md](CONTRIBUTING.md).

## Lisenssi

Koodi: [MIT](LICENSE). Data: [CC BY 4.0](data/LICENSE.md) – lähteenä Tilastokeskus ja Verohallinto. Käyttäessäsi lukuja mainitse lähde: "Lähde: Selkobudjetti" ja linkki.

## Ylläpitäjä

[Nico Nyberg](https://github.com/Niconyberg). Moottorin päälle rakennettavat palvelut ja muokatut näkymät onnistuvat myös tilaustyönä; sponsorointi on tervetullutta.
