# Osallistu

Kiitos, että autat pitämään luvut oikeina. Kaikki muutokset tehdään issueina ja pull requesteina.

## Luku on väärin

Avaa issue ja kerro:

- mikä luku ja missä näkymässä (vuosi, maksaja)
- mikä sen pitäisi olla
- lähde, josta oikean luvun voi tarkistaa

Lähteen jäljittäminen: jokaisen luvun tiedosto ja lähde näkyvät sivun Alaviitteet → Aineistot -osiossa ja tiedostossa `data/*.json` (`lahde.url`, `lahde.api`).

## Poistopyyntö

Moottorissa ei ole nimettyjä yksityishenkilöitä. Jos jokin yhtiötieto mielestäsi yksilöi yksityishenkilön, avaa issue tai ota yhteyttä ylläpitäjään (README). Pyyntö käsitellään 30 päivän kuluessa.

## Kehitys

```bash
node scripts/serve.mjs          # http://localhost:8000
node scripts/hae.mjs [aineisto] # hae aineistot (vaatii verkon)
node scripts/validate.mjs
node --test scripts/testit.mjs
```

- Haettuja aineistoja (`data/`, katso README) ei muokata käsin: korjaa haku `scripts/hae.mjs`-tiedostossa ja aja se uudelleen.
- Käsin ylläpidetyt: `data/palvelut.json`, `data/ketjut.json`, `data/konsernit.json`, `data/ui.json`.
- Laskenta on yhdessä paikassa, `engine/selko.js`. Laskentaa muuttava PR päivittää myös `docs/menetelma.md`:n.

## Pull requestin tarkistuslista

- `node scripts/validate.mjs` ja testit menevät läpi.
- Jokaisella uudella luvulla on `lahde` (nimi + toimiva url ensisijaiseen lähteeseen).
- Jos sivulla näkyvä tulos muuttuu, kuvauksessa on luku ennen ja jälkeen.
- Ei tekstiä HTML:ään: tekstit ovat `data/ui.json`-tiedostossa.

## Säännöt

- **Neutraali.** Ei mielipiteitä eikä kommentteja; sivu kuvaa, ei arvioi.
- **Jokainen luku lähteestä**, ja kenen tahansa on voitava toistaa se.
- **Ei nimettyjä yksityishenkilöitä** datassa, dokumenteissa, testeissä tai commit-viesteissä. Yhtiöt vain rajan yläpuolella. Yhtiön yhdistäminen nimettyyn henkilöön kuuluu tarinoihin, ei moottoriin.
- **Ei riippuvuuksia eikä build-vaihetta.** Skriptit käyttävät vain Noden vakiokirjastoa.
- **Haku vain virallisista avoimista lähteistä**, ei mediasivustoilta.
