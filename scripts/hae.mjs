// Hakee kaikki sarja-aineistot virallisista avoimista rajapinnoista ja kirjoittaa data/*.json.
// Käyttö: node scripts/hae.mjs [aineisto …]     (oletus: kaikki)
//   HAE_TALLENNA=.cache/hae  tallentaa vastaukset (toistoa varten)
//   HAE_TOISTA=.cache/hae    ajaa ilman verkkoa tallennetuista vastauksista
//   HAE_VIRHEET=tiedosto     kirjoittaa epäonnistuneet aineistot tiedostoon (CI:n PR-kuvaukseen)
// Yhden aineiston virhe ei estä muita. Tiedosto kirjoitetaan vain, jos sisältö muuttui; muuttuneet ja poistuneet arvot kirjataan `revisiot`-listaan.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { hae, haeJson, metatiedot, muuttujat, haeTaulu, solut, nimiketaulu, ennakkovuodet } from './hae/px.mjs';
import { pura, yhteisot } from './hae/csv.mjs';
import { yhdista } from './hae/kirjoita.mjs';

const SF = 'https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/';
const VERO = 'https://vero2.stat.fi/PXWeb/api/v1/fi/Vero/Henkiloasiakkaiden_tuloverot/lopulliset/';
const YTJ = 'https://avoindata.prh.fi/opendata-ytj-api/v3/companies?businessId=';
const CC = { nimi: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/deed.fi' };
const TK = 'Tilastokeskus', VH = 'Verohallinto';
// Selattava taulukkosivu PxWeb-käyttöliittymässä (ihmisen tarkistettavaksi).
const sfSivu = (aihe, taulu) => `https://pxdata.stat.fi/PxWeb/pxweb/fi/StatFin/StatFin__${aihe}/statfin_${aihe}_pxt_${taulu}.px/`;

// Kysely muuttujien etuliitteillä: { 'sektoriluokitus': ['S13'], 'timeperiod_y': '*' } → koodit taulun metatiedoista.
async function taulu(url, valinnat) {
  const k = muuttujat(await metatiedot(url));
  const js = await haeTaulu(url, Object.fromEntries(Object.entries(valinnat).map(([e, v]) => [k(e), v])));
  return { js, k };
}

const hyvinvointialueet = { vuosi: 2023, avain: 'hyvinvointialueet', koskee: 'alasektorit',
  lahde: { nimi: 'Tilastokeskus: julkisyhteisöjen menot tehtävittäin, dokumentaatio', url: 'https://stat.fi/tilasto/jmete' } };
const G = ['SSS', ...Array.from({ length: 10 }, (_, i) => 'G' + String(i + 1).padStart(2, '0'))];

// Aineistot. Jokainen palauttaa { kuvaus, lahde, yksikko, sarakkeet, tunnukset?, ennakko?, katkokset?, rivit }.
const AINEISTOT = {
  'julkinen-talous': async () => {
    const url = SF + 'ntp/15ah.px', { js, k } = await taulu(url, { sektoriluokitus: ['S13'], taloustoimi: ['OTES', 'OTRS', 'B9'], timeperiod_y: '*', contentscode: ['ntp-cp'] });
    return {
      kuvaus: 'Julkisyhteisöjen (S13) sulautetut menot (OTES) ja tulot (OTRS) sekä nettoluotonanto (B9, alijäämä negatiivisena) käyvin hinnoin. Yksi taulu, joten menot = tulot − B9 pätee joka vuodelle.',
      lahde: { nimi: `${TK}: kansantalouden tilinpito, julkisyhteisöjen tulot ja menot (15ah)`, url: sfSivu('vtp', '15ah'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'milj. €', sarakkeet: ['vuosi', 'tunnus', 'arvo'], tunnukset: nimiketaulu(js, k('taloustoimi')),
      ennakko: ennakkovuodet(js), katkokset: [hyvinvointialueet],
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), c[k('taloustoimi')], v])
    };
  },
  verot: async () => {
    const url = SF + 'ntp/15aj.px', { js, k } = await taulu(url, { sektoriluokitus: ['S13'], verolaji: ['SSS', '1100', '1200', '2000', '4000', '5000'], timeperiod_y: '*', contentscode: ['ntp-cp'] });
    return {
      kuvaus: 'Julkisyhteisöjen (S13) saamat verot ja veronluonteiset maksut (pakolliset sosiaaliturvamaksut, myös työeläkemaksut) verolajeittain. SSS = kaikki yhteensä; muut ovat osia, eivätkä kata kaikkea.',
      lahde: { nimi: `${TK}: kansantalouden tilinpito, verot ja veronluonteiset maksut (15aj)`, url: sfSivu('vtp', '15aj'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'milj. €', sarakkeet: ['vuosi', 'tunnus', 'arvo'], tunnukset: nimiketaulu(js, k('verolaji')), ennakko: ennakkovuodet(js),
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), c[k('verolaji')], v])
    };
  },
  bkt: async () => {
    const url = SF + 'ntp/15a9.px', { js } = await taulu(url, { taloustoimi: ['B1GMH'], timeperiod_y: '*', contentscode: ['ntp-cp'] });
    return {
      kuvaus: 'Bruttokansantuote markkinahintaan, käyvin hinnoin.',
      lahde: { nimi: `${TK}: kansantalouden tilinpito, BKT (15a9)`, url: sfSivu('vtp', '15a9'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'milj. €', sarakkeet: ['vuosi', 'tunnus', 'arvo'], ennakko: ennakkovuodet(js),
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), 'bkt', v])
    };
  },
  vaesto: async () => {
    const url = SF + 'vaerak/11s1.px', { js } = await taulu(url, { alue: ['SSS'], timeperiod_y: '*', sukupuoli: ['SSS'], ikaryhma: ['SSS'], contentscode: ['vaerak-keskiv'] });
    return {
      kuvaus: 'Koko maan keskiväkiluku. Vuoden menojen ja verojen jakaja (sama käsite kuin Tilastokeskuksen henkeä kohden -luvuissa).',
      lahde: { nimi: `${TK}: väestörakenne, keskiväkiluku (11s1)`, url: sfSivu('vaerak', '11s1'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'henkeä', sarakkeet: ['vuosi', 'tunnus', 'arvo'], ennakko: ennakkovuodet(js),
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), 'keskivakiluku', v])
    };
  },
  khi: async () => {
    // Pisin yhtenäinen sarja (1972 = 100). Muunnoksissa käytetään vain vuosien välistä suhdetta, joten perusvuodella ei ole merkitystä.
    const url = SF + 'khi/11xt.px', { js } = await taulu(url, { timeperiod_y: '*', indeksisarja: ['0_1972'], contentscode: ['Pisteluku'] });
    return {
      kuvaus: 'Kuluttajahintaindeksi 1972 = 100, vuosikeskiarvo. Euromäärät muunnetaan toisen vuoden rahaksi tällä indeksillä (vain vuosien välinen suhde merkitsee).',
      lahde: { nimi: `${TK}: kuluttajahintaindeksi (11xt)`, url: sfSivu('khi', '11xt'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'indeksi 1972 = 100', sarakkeet: ['vuosi', 'tunnus', 'arvo'], ennakko: ennakkovuodet(js),
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), 'khi', v])
    };
  },
  kuphi: async () => {
    const url = SF + 'jmhi/11m7.px', { js, k } = await taulu(url, { timeperiod_q: '*', jmhi: ['SSS'], contentscode: ['pojo_kuphimeno'] });
    const v = {}, enn = new Set();
    solut(js).forEach(([c, a]) => { const y = Number(c.timeperiod_q.slice(0, 4)); (v[y] = v[y] || []).push(a); });
    Object.entries(js.dimension.timeperiod_q.category.label).forEach(([q, l]) => { if (/\*/.test(l)) enn.add(Number(q.slice(0, 4))); });
    return {
      kuvaus: 'Kuntatalouden peruspalvelujen hintaindeksi (KUPHI) 2015 = 100, neljännesvuosien keskiarvo; vain täydet vuodet. Palvelujen yksikkökustannukset muunnetaan toiselle vuodelle tällä indeksillä. Kuvaa kuntatalouden kustannuksia; vuodesta 2023 sote-palvelut tuottavat hyvinvointialueet, joille ei ole vastaavaa julkaistua hintaindeksiä.',
      lahde: { nimi: `${TK}: julkisten menojen hintaindeksi, KUPHI (11m7)`, url: sfSivu('jmhi', '11m7'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'indeksi 2015 = 100', sarakkeet: ['vuosi', 'tunnus', 'arvo'],
      ennakko: [...enn].filter(y => v[y] && v[y].length === 4),
      rivit: Object.entries(v).filter(([, a]) => a.length === 4).map(([y, a]) => [Number(y), 'kuphi', Math.round(a.reduce((s, x) => s + x, 0) / 4 * 100) / 100])
    };
  },
  'menot-tehtavittain': async () => {
    const url = SF + 'jmete/12a6.px', { js, k } = await taulu(url, { sektoriluokitus: ['S13'], taloustoimi: ['OTES'], julkisyht_teht: G, timeperiod_y: '*', contentscode: ['jmete-cp'] });
    return {
      kuvaus: 'Julkisyhteisöjen (S13) sulautetut kokonaismenot tehtävittäin (COFOG, pääluokat). Oma julkaisunsa: viimeisin vuosi voi poiketa kansantalouden tilinpidon kokonaismenoista (julkinen-talous.json), koska taulut päivittyvät eri aikaan.',
      lahde: { nimi: `${TK}: julkisyhteisöjen menot tehtävittäin (12a6)`, url: sfSivu('jmete', '12a6'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'milj. €', sarakkeet: ['vuosi', 'tunnus', 'arvo'], tunnukset: nimiketaulu(js, k('julkisyht_teht')),
      ennakko: ennakkovuodet(js), katkokset: [hyvinvointialueet],
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), c[k('julkisyht_teht')], v])
    };
  },
  kunnat: async () => {
    const url = SF + 'vaerak/11ra.px', m = await metatiedot(url), k = muuttujat(m);
    const alue = m.variables.find(v => v.code === k('alue')), aika = m.variables.find(v => v.code === 'timeperiod_y');
    const js = await haeTaulu(url, { [alue.code]: alue.values.filter(v => v.startsWith('KU')), contentscode: ['vaerak-vaesto'], timeperiod_y: aika.values.filter(y => Number(y) >= 2010) });
    return {
      kuvaus: 'Kuntien väkiluku 31.12. Nykyinen kuntajako koko sarjalle, joten kuntaliitokset eivät katkaise sarjaa.',
      lahde: { nimi: `${TK}: väestörakenne, tunnuslukuja alueittain (11ra)`, url: sfSivu('vaerak', '11ra'), api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'asukasta', sarakkeet: ['vuosi', 'tunnus', 'arvo'], tunnukset: nimiketaulu(js, alue.code), ennakko: ennakkovuodet(js),
      rivit: solut(js).map(([c, v]) => [Number(c.timeperiod_y), c[alue.code], v])
    };
  },
  'tuloverot-kymmenyksittain': async () => {
    const url = VERO + 'tulokymmenys/tulokymmenys_101.px';
    const js = await haeTaulu(url, { Verovuosi: '*', 'Erä': ['HVT_TULOT_10', 'HVT_TULOT_60', 'HVT_VEROT_20', 'HVT_VEROT_90'], 'Tulonsaajaryhmä': ['Y'], Tulokymmenys: '*', Tunnusluvut: ['N', 'Sum'] });
    const MIT = { 'HVT_TULOT_10|N': 'henkilot', 'HVT_TULOT_60|Sum': 'tulot', 'HVT_VEROT_20|Sum': 'tuloverot', 'HVT_VEROT_90|Sum': 'kirkollisvero' };
    return {
      kuvaus: 'Henkilöasiakkaiden veronalaiset tulot ja tuloverot koko maan tulokymmenyksittäin (veronalaisista tuloista). Kymmenykset jakavat ne, joilla on veronalaisia tuloja; 99 = ei veronalaisia tuloja; SS = kaikki. tuloverot = Verohallinnon erä "Tuloverot yhteensä" (valtion ja kunnan tulovero, kirkollisvero, sairausvakuutusmaksut, Yle-vero); kirkollisvero erikseen, koska seurakunnat eivät kuulu julkisyhteisöihin ja moottori vähentää sen.',
      lahde: { nimi: `${VH}: tulot, vähennykset ja verot tulokymmenyksittäin (14.1)`, url: 'https://vero2.stat.fi/PXWeb/pxweb/fi/Vero/', api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'henkilöä / euroa', sarakkeet: ['vuosi', 'ryhma', 'mittari', 'arvo'], tunnukset: nimiketaulu(js, 'Tulokymmenys'),
      rivit: solut(js).filter(([c]) => MIT[c['Erä'] + '|' + c.Tunnusluvut]).map(([c, v]) => [Number(c.Verovuosi), c.Tulokymmenys, MIT[c['Erä'] + '|' + c.Tunnusluvut], v])
    };
  },
  'tuloverot-huipputulot': async () => {
    const url = VERO + 'tulotaso/tulotaso_101.px';
    const js = await haeTaulu(url, { 'Erä': ['HVT_TULOT_10', 'HVT_VEROT_20', 'HVT_VEROT_90'], Verovuosi: '*', Tuloluokka: '*', Tunnusluvut: ['N', 'Sum'] });
    // Luokan alaraja nimikkeestä "150 000 - 154 999" tai "10 000 000 -": ensimmäinen numeroryhmä ennen väli- tai ajatusviivaa.
    const nim = nimiketaulu(js, 'Tuloluokka'), raja = k => { const m = String(nim[k]).match(/^\s*([\d\s ]+)/); return m ? Number(m[1].replace(/\D/g, '')) : NaN; };
    const MIT = { 'HVT_TULOT_10|N': 'henkilot', 'HVT_VEROT_20|Sum': 'tuloverot', 'HVT_VEROT_90|Sum': 'kirkollisvero' };
    return {
      kuvaus: 'Veronalaisten tulojen tuloluokat 50 000 eurosta ylöspäin: henkilöt, tuloverot ja niihin sisältyvä kirkollisvero luokittain. alaraja = luokan alaraja euroina. Ylimmät ryhmät (esim. ylin 1 %) lasketaan virallisten luokkarajojen mukaan ilman interpolointia.',
      lahde: { nimi: `${VH}: tulotasotilasto veronalaisista tuloista (15.1)`, url: 'https://vero2.stat.fi/PXWeb/pxweb/fi/Vero/', api: url, paivitetty: js.updated, lisenssi: CC },
      yksikko: 'henkilöä / euroa', sarakkeet: ['vuosi', 'alaraja', 'mittari', 'arvo'],
      rivit: solut(js).filter(([c]) => MIT[c['Erä'] + '|' + c.Tunnusluvut] && c.Tuloluokka !== 'SSS' && raja(c.Tuloluokka) >= 50000)
        .map(([c, v]) => [Number(c.Verovuosi), raja(c.Tuloluokka), MIT[c['Erä'] + '|' + c.Tunnusluvut], v])
    };
  },
  yritykset: async vanha => {
    const conf = JSON.parse(readFileSync(new URL('./hae/yhteisot.json', import.meta.url)));
    let rivit = (vanha?.rivit || []).slice();
    const nimet = { ...(vanha?.nimet || {}) }, lahteet = { ...(vanha?.luettelot || {}) }, toimialat = { ...(vanha?.toimialat || {}) };
    const pois = re => conf.poisToimialat.some(p => String(re).startsWith(p));
    for (const [v, url] of Object.entries(conf.luettelot)) {
      if (lahteet[v] === url) continue; // säännönmukaisen verotuksen tiedot eivät muutu julkaisun jälkeen; uusi osoite → haetaan uudelleen
      const { rivit: r, yhteensa } = yhteisot(pura(await hae(url)), conf.raja);
      const omat = r.filter(x => x.vuosi === Number(v));
      if (!yhteensa || !omat.length) throw new Error(`yhteisöluettelo ${v}: ei rivejä verovuodelta ${v}`);
      rivit = rivit.filter(x => x[0] !== Number(v));
      omat.forEach(x => { rivit.push([x.vuosi, x.ytunnus, x.verot]); if (!nimet[x.ytunnus] || x.vuosi >= nimet[x.ytunnus].vuosi) nimet[x.ytunnus] = { nimi: x.nimi, kunta: x.kunta, vuosi: x.vuosi }; });
      lahteet[v] = url;
    }
    // Päätoimiala avoimesta yritysrekisteristä (YTJ) vain, jos toimialarajaus on käytössä. Haetaan vain puuttuvat.
    if (conf.poisToimialat.length) for (const yt of new Set(rivit.map(r => r[1]))) {
      if (toimialat[yt]) continue;
      await new Promise(r => setTimeout(r, 1000)); // YTJ rajoittaa nopeita peräkkäisiä kyselyjä
      const j = await haeJson(YTJ + encodeURIComponent(yt));
      toimialat[yt] = j.companies?.[0]?.mainBusinessLine?.type || 'tuntematon';
    }
    const ennen = rivit.length;
    rivit = rivit.filter(r => !pois(toimialat[r[1]]));
    const mukana = new Set(rivit.map(r => r[1]));
    rivit.sort((a, b) => a[0] - b[0] || b[2] - a[2]);
    return {
      kuvaus: `Yhteisöt, joiden maksuunpannut tuloverot olivat verovuonna vähintään ${conf.raja / 1e6} milj. €, Verohallinnon avoimesta datasta sellaisenaan (oikeudellinen yksikkö, ei konserni). Mukana voi olla myös sijoitusyhtiöitä. Säännönmukaisen verotuksen tiedot verotuksen päättymishetkeltä; myöhempiä muutoksia ei ole mukana.${conf.poisToimialat.length ? ` Pois jätetty päätoimialat TOL ${conf.poisToimialat.join(', ')} (${ennen - rivit.length} riviä).` : ''}`,
      lahde: { nimi: `${VH}: yhteisöjen tuloverotuksen julkiset tiedot (avoin data)`, url: 'https://vero.fi/tietoa-verohallinnosta/tilastot/avoin_dat/', lisenssi: CC },
      ...(conf.poisToimialat.length ? { toimialaLahde: { nimi: 'Patentti- ja rekisterihallitus: YTJ avoin data (päätoimiala)', url: 'https://avoindata.prh.fi/', lisenssi: CC } } : {}),
      raja: conf.raja, poisToimialat: conf.poisToimialat, yksikko: 'euroa', sarakkeet: ['vuosi', 'ytunnus', 'arvo'], luettelot: lahteet,
      nimet: Object.fromEntries(Object.entries(nimet).filter(([k]) => mukana.has(k)).sort()),
      ...(conf.poisToimialat.length ? { toimialat: Object.fromEntries(Object.entries(toimialat).filter(([k]) => mukana.has(k)).sort()) } : {}), rivit
    };
  }
};

// ---------- kirjoitus (scripts/hae/kirjoita.mjs): rivit yksi per rivi, revisiot, kirjoitus vain jos muuttui ----------
async function aja(id) {
  const tiedosto = new URL(`../data/${id}.json`, import.meta.url);
  const vanhaTeksti = existsSync(tiedosto) ? readFileSync(tiedosto, 'utf8') : null, vanha = vanhaTeksti ? JSON.parse(vanhaTeksti) : null;
  const uusi = await AINEISTOT[id](vanha);
  if (!uusi.rivit.length) throw new Error(`${id}: ei rivejä`);
  const { teksti, uudet, rivit } = yhdista(id, vanha, uusi, new Date().toISOString().slice(0, 10));
  if (vanhaTeksti === teksti) { console.log(`${id}: ei muutoksia`); return; }
  writeFileSync(tiedosto, teksti);
  console.log(`${id}: ${rivit.length} riviä, vuodet ${rivit[0][0]}–${rivit[rivit.length - 1][0]}${uudet.length ? `, ${uudet.length} tarkentunutta tai poistunutta arvoa` : ''}`);
}

const pyydetyt = process.argv.slice(2).filter(a => !a.startsWith('-'));
const ajettavat = pyydetyt.length ? pyydetyt : Object.keys(AINEISTOT);
const virheet = [];
for (const id of ajettavat) {
  if (!AINEISTOT[id]) { virheet.push(`${id}: tuntematon aineisto`); continue; }
  try { await aja(id); } catch (e) { virheet.push(`${id}: ${e.message.split('\n')[0]}`); }
}
if (virheet.length) {
  console.error(virheet.join('\n'));
  if (process.env.HAE_VIRHEET) writeFileSync(process.env.HAE_VIRHEET, virheet.join('\n') + '\n');
}
// Kaikki epäonnistui → virhe (CI ilmoittaa). Osittainen onnistuminen → onnistuneet kirjoitetaan ja virheet raportoidaan.
process.exit(virheet.length && virheet.length >= ajettavat.length ? 1 : 0);
