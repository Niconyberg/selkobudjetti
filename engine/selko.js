// Selkobudjetti-moottori, osa 1: datan lataus ja laskenta. Ei käyttöliittymää, ei riippuvuuksia.
// Käyttö: import { luo, vaikutus } from '<osoite>/engine/selko.js'; const ctx = await luo('<osoite>', { vuosi: 2024 });
// Kaikki aineistot ovat vuosisarjoja (data/*.json, rivit [vuosi, …, arvo]). Konteksti on aina yhden vuoden näkymä:
// ctx.vuosi, ctx.K (sen vuoden tunnusluvut). Toiselle vuodelle: vuodeksi(ctx, v).

export const NF = new Intl.NumberFormat('fi-FI');
export const nf = (v, d = 0) => new Intl.NumberFormat('fi-FI', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const eur = v => Math.abs(v) >= 1e9 ? nf(v / 1e9, 1) + ' mrd €' : Math.abs(v) >= 1e6 ? nf(v / 1e6, 1) + ' M€' : NF.format(Math.round(v)) + ' €';
export const maara = v => v >= 10 ? NF.format(Math.round(v)) : v >= 1 ? nf(v, 1) : v >= 0.1 ? nf(v, 2) : nf(v, 3);
export const pros = (v, d) => (v > 0 ? '' : '') + nf(v * 100, d ?? (Math.abs(v) < 0.1 ? 1 : 0)) + ' %';
export const etumerkki = (v, f) => (v > 0 ? '+' : v < 0 ? '−' : '±') + f(Math.abs(v));
export const slug = s => s.toLowerCase().replace(/[äå]/g, 'a').replace(/ö/g, 'o').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Yhtiön nimi ilman yhtiömuotoa ja sivuliikemerkintää: "Supercell Oy" → "Supercell". Käytetään slugiin (syvätiedot, linkit).
export const lyhytnimi = s => s.replace(/,?\s+(suomen sivuliike|filial i finland)\b.*$/i, '').replace(/,?\s+(oyj|oy|abp|ab|a\/s|asa|se|plc|ltd|ky|ay|osk|ry)\.?$/i, '').trim();
export const ELAMA_V = 80;
const minuutit = v => ((v % 4 === 0 && v % 100 !== 0) || v % 400 === 0 ? 366 : 365) * 1440;

export function kesto(min) {
  if (min < 1) return nf(min * 60, min * 60 < 10 ? 1 : 0) + ' s';
  if (min < 60) return nf(min, min < 10 ? 1 : 0) + ' min';
  const h = Math.floor(min / 60), m = Math.round(min - h * 60);
  return h < 24 ? `${h} t ${m} min` : `${Math.floor(h / 24)} vrk ${h % 24} t`;
}

// Jakaa kokonaisluvun n osuuksien suhteessa (suurimman jakojäännöksen menetelmä)
export function jaa(n, osuudet) {
  const raaka = osuudet.map(o => o * n), pohja = raaka.map(Math.floor);
  let jaljella = n - pohja.reduce((a, b) => a + b, 0);
  raaka.map((r, i) => [r - pohja[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (jaljella-- > 0) pohja[i]++; });
  return pohja;
}

// ---------- sarjat ----------
// Indeksoi aineiston: avain = kaikki sarakkeet paitsi viimeinen (arvo).
function indeksoi(F) {
  if (!F || !F.rivit || F._ix) return F;
  Object.defineProperty(F, '_ix', { value: new Map(F.rivit.map(r => [r.slice(0, -1).join('|'), r[r.length - 1]])) });
  Object.defineProperty(F, '_vuodet', { value: [...new Set(F.rivit.map(r => r[0]))].sort((a, b) => a - b) });
  return F;
}
// Arvo vuodelta ja tunnuksilta, esim. arvo(D.talous, 2024, 'OTES'). Puuttuva → undefined.
export const arvo = (F, ...avain) => indeksoi(F)._ix.get(avain.join('|'));
export const vuodet = F => indeksoi(F)._vuodet;
// Viimeisin vuosi ≤ v, jolta aineistossa on tietoa (esim. verotilastot valmistuvat vuoden viiveellä).
export const lahinVuosi = (F, v) => { const vs = vuodet(F).filter(x => x <= v); return vs.length ? vs[vs.length - 1] : null; };
export const onEnnakko = (F, v) => !!(F.ennakko && F.ennakko.includes(v));
export const katkokset = (F, v) => (F.katkokset || []).filter(k => v === undefined || k.vuosi === v);

// Muutos edellisestä vuodesta: nimellinen ja reaalinen (kuluttajahintaindeksillä).
export function muutos(ctx, F, v, ...tunnus) {
  const a = arvo(F, v, ...tunnus), b = arvo(F, v - 1, ...tunnus);
  if (a === undefined || b === undefined || !b) return null;
  const k1 = arvo(ctx.D.khi, v, 'khi'), k0 = arvo(ctx.D.khi, v - 1, 'khi');
  return { vuosi: v, arvo: a, edellinen: b, erotus: a - b, nimellinen: a / b - 1, reaalinen: k1 && k0 ? (a / k1) / (b / k0) - 1 : null };
}
// Euromäärä vuodelta v perusvuoden rahaksi (kuluttajahintaindeksi). null, jos indeksiä ei ole.
export function reaali(ctx, euroa, v, perusvuosi = ctx.perusvuosi) {
  const a = arvo(ctx.D.khi, v, 'khi'), b = arvo(ctx.D.khi, perusvuosi, 'khi');
  return a && b ? euroa * b / a : null;
}
export const keskivakiluku = (ctx, v) => arvo(ctx.D.vaesto, v, 'keskivakiluku');
export const perAsukas = (ctx, euroa, v) => { const n = keskivakiluku(ctx, v); return n ? euroa / n : null; };
export const bktOsuus = (ctx, meur, v) => { const b = arvo(ctx.D.bkt, v, 'bkt'); return b ? meur / b : null; };

// ---------- vuoden tunnusluvut ----------
// Rahoitus samasta taulusta (kansantalouden tilinpito 15ah), joten menot = tulot + alijäämä pätee.
// Menot jaetaan kolmeen: veroilla, muilla tuloilla (maksut, myynti, omaisuustulot) ja alijäämällä rahoitettu osa.
// Muunnosten perusta on veroilla rahoitettu meno asukasta kohden (alijäämävuosina = verot ÷ keskiväkiluku).
// Ylijäämävuosina mitään ei rahoitettu alijäämällä; menot jaetaan verojen ja muiden tulojen kesken tulojen suhteessa.
export function laskeVuosi(D, v) {
  const menot = arvo(D.talous, v, 'OTES'), tulot = arvo(D.talous, v, 'OTRS'), b9 = arvo(D.talous, v, 'B9');
  const verot = arvo(D.verot, v, 'SSS'), vaki = arvo(D.vaesto, v, 'keskivakiluku');
  if ([menot, tulot, b9, verot, vaki].some(x => x === undefined)) return null;
  const alijaama = Math.max(0, -b9), ylijaama = Math.max(0, b9);
  const pVerot = b9 < 0 ? verot / menot : verot / tulot, pVelka = alijaama / menot;
  const omat = menot - alijaama;
  return {
    vuosi: v, menot, tulot, verot, alijaama, ylijaama, vaki, bkt: arvo(D.bkt, v, 'bkt') ?? null,
    omaOsuus: omat / menot, perAsukas: menot * pVerot * 1e6 / vaki, perAsukasMenot: menot * 1e6 / vaki,
    perAsukasMuut: menot * (1 - pVerot - pVelka) * 1e6 / vaki, perAsukasVelka: alijaama * 1e6 / vaki, perMin: menot * 1e6 / minuutit(v),
    pVerot, pVelka, pMuut: 1 - pVerot - pVelka,
    ennakko: onEnnakko(D.talous, v) || onEnnakko(D.verot, v) || onEnnakko(D.vaesto, v)
  };
}

// Tiedostot data/-hakemistossa. Avain → tiedoston nimi.
const AINEISTOT = { U: 'ui', talous: 'julkinen-talous', verot: 'verot', bkt: 'bkt', vaesto: 'vaesto', khi: 'khi', kuphi: 'kuphi',
  tehtavat: 'menot-tehtavittain', kunnat: 'kunnat', kymmenykset: 'tuloverot-kymmenyksittain', huiput: 'tuloverot-huipputulot',
  yrit: 'yritykset', konsernit: 'konsernit', palv: 'palvelut', site: 'site', ketjut: 'ketjut' };
export const TIEDOSTOT = Object.fromEntries(Object.entries(AINEISTOT).filter(([k]) => k !== 'U').map(([k, f]) => [k, f + '.json']));

// Lataa kaikki aineistot osoitteesta `base`. opts.vuosi = näytettävä vuosi (oletus: viimeisin vuosi).
// opts.lataa(tiedosto) → Promise<json> korvaa fetchin (esim. Node-skripteissä levyltä luku).
export async function luo(base = '.', opts = {}) {
  const nimet = Object.keys(AINEISTOT);
  const lataa = opts.lataa || (f => fetch(`${base}/data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.json(); }));
  // Käsin ylläpidetyt lisäaineistot ovat valinnaisia: niiden puuttuminen ei kaada tarinoita.
  const VALINNAISET = { konsernit: { yritykset: [], lahde: null }, ketjut: { historia: {}, ketjut: [], lahde: {} } };
  const arvot = await Promise.all(nimet.map(k => lataa(`${AINEISTOT[k]}.json`).catch(e => { if (VALINNAISET[k]) return VALINNAISET[k]; throw e; })));
  const D = Object.fromEntries(nimet.map((k, i) => [k, indeksoi(arvot[i])]));
  const U = D.U; delete D.U;
  const ydin = vuodet(D.talous).filter(v => laskeVuosi(D, v));
  const ctx = { base, U, D, vuodet: ydin, perusvuosi: Math.min(ydin[ydin.length - 1], vuodet(D.khi).slice(-1)[0]) };
  return vuodeksi(ctx, opts.vuosi ?? ydin[ydin.length - 1]);
}

// Sama konteksti toiselle vuodelle. Vuosi rajataan saatavilla oleviin.
export function vuodeksi(ctx, v) {
  const vs = ctx.vuodet, vuosi = vs.includes(v) ? v : (vs.filter(x => x <= v).pop() ?? vs[0]);
  return { ...ctx, vuosi, K: laskeVuosi(ctx.D, vuosi) };
}

// ---------- palvelujen yksikkökustannukset vuodelle ----------
// Lähteistetty hinta on omalta vuodeltaan. Muille vuosille se muunnetaan indeksillä (KUPHI palveluille, KHI rahaetuuksille) ja merkitään arvioksi.
// `laskettu` = hinta johdetaan saman vuoden menoista (esim. koko poliisin ja pelastuksen tunti = tehtävän menot ÷ vuoden tunnit).
export function palvelunHinta(ctx, s, v = ctx.vuosi) {
  if (s.laskettu) { const m = arvo(ctx.D.tehtavat, v, s.laskettu.tehtava); return m === undefined ? null : { hinta: m * 1e6 / (minuutit(v) / 60), vuosi: v, arvio: false }; }
  if (v === s.vuosi) return { hinta: s.hinta, vuosi: v, arvio: false };
  if (!s.indeksi) return null; // ei luotettavaa indeksiä (esim. keskieläke kasvaa myös ikäluokkien vaihtuessa)
  const I = ctx.D[s.indeksi], a = arvo(I, v, s.indeksi), b = arvo(I, s.vuosi, s.indeksi);
  return a && b ? { hinta: s.hinta * a / b, vuosi: v, arvio: true } : null;
}

// Kunnat valitulta vuodelta (lähin saatavilla oleva), pienimmästä suurimpaan.
export function kunnat(ctx) {
  const F = ctx.D.kunnat, v = lahinVuosi(F, ctx.vuosi);
  return { vuosi: v, lista: F.rivit.filter(r => r[0] === v).map(r => ({ nimi: F.tunnukset[r[1]], asukkaat: r[2] })).sort((a, b) => a.asukkaat - b.asukkaat) };
}

// Mitä verosumma tarkoittaa valitun vuoden menoilla: ihmiset, aika, elämät, kunta ja palvelut.
export function vaikutus(verot, ctx) {
  const { K, D } = ctx, ihmiset = verot / K.perAsukas, ku = kunnat(ctx);
  return {
    verot, ihmiset, vuosi: ctx.vuosi,
    minuutit: verot / K.perMin,
    elamat: verot / (K.perAsukas * ELAMA_V),
    kunta: [...ku.lista].reverse().find(k => k.asukkaat <= ihmiset) || null, kuntavuosi: ku.vuosi,
    palvelut: D.palv.palvelut.filter(s => s.arki).map(s => {
      const h = palvelunHinta(ctx, s); if (!h) return null;
      const iso = verot / h.hinta / s.arki.jakaja, pieni = iso < 1; // pienillä summilla näytetään perusyksikkö
      return { id: s.id, maara: pieni ? verot / h.hinta : iso, yksikko: pieni ? s.yksikko : s.arki.yksikko, hinta: h.hinta, arvio: h.arvio, lahdeVuosi: s.vuosi,
        selite: (pieni && s.arki.seliteYksi || s.arki.selite).replace('{hinta}', NF.format(Math.round(h.hinta))) };
    }).filter(Boolean)
  };
}

// ---------- tuloverot ryhmittäin ----------
// Kymmenykset valitulta (tai lähimmältä aiemmalta) verovuodelta.
export function kymmenykset(ctx, v = ctx.vuosi) {
  const F = ctx.D.kymmenykset, vv = lahinVuosi(F, v); if (vv === null) return null;
  // Tuloverot ilman kirkollisveroa: seurakunnat eivät kuulu julkisyhteisöihin, joten kirkollisvero ei rahoita julkisia menoja.
  const g = (r, m) => arvo(F, vv, r, m) ?? 0, tv = r => g(r, 'tuloverot') - g(r, 'kirkollisvero');
  const ryhmat = Array.from({ length: 10 }, (_, i) => String(i + 1)).map(r => ({ id: r, nimi: ctx.U?.jakauma?.ryhmat?.[r] || F.tunnukset[r], henkilot: g(r, 'henkilot'), tulot: g(r, 'tulot'), tuloverot: tv(r) }));
  return { vuosi: vv, ryhmat, kaikki: { henkilot: g('SS', 'henkilot'), tuloverot: tv('SS') }, ilman: { henkilot: g('99', 'henkilot'), tuloverot: tv('99') },
    tulollisia: ryhmat.reduce((a, r) => a + r.henkilot, 0) };
}

// Ylin ryhmä virallisen tuloluokkarajan mukaan: raja, jonka yläpuolella olevien osuus on lähimpänä tavoitetta (esim. 0,01).
// Ei interpolointia: ryhmän todellinen koko kerrotaan (esim. "ylin 1,0 %: veronalaiset tulot ≥ 150 000 €").
export function huippuryhma(ctx, tavoite, v = ctx.vuosi) {
  const H = ctx.D.huiput, k = kymmenykset(ctx, v); if (!k) return null;
  const vv = k.vuosi, rajat = [...new Set(H.rivit.filter(r => r[0] === vv).map(r => r[1]))].sort((a, b) => b - a);
  if (!rajat.length) return null;
  let n = 0, t = 0, paras = null;
  for (const r of rajat) {
    n += arvo(H, vv, r, 'henkilot') ?? 0; t += (arvo(H, vv, r, 'tuloverot') ?? 0) - (arvo(H, vv, r, 'kirkollisvero') ?? 0);
    const o = n / k.tulollisia;
    if (!paras || Math.abs(Math.log(o / tavoite)) < Math.abs(Math.log(paras.osuus / tavoite))) paras = { raja: r, henkilot: n, tuloverot: t, osuus: o };
  }
  return { ...paras, vuosi: vv };
}

// Pysähdykset liukusäätimeen, pienimmästä suurimpaan: { nimi, ala, verot, ryhma?, yks?, slug?, vuosi }
export function tuloluokat(ctx) {
  const { U } = ctx, J = U.jakauma, k = kymmenykset(ctx); if (!k) return [];
  const ala = (n, t, osuus) => [osuus, `${NF.format(n)} ${J.hloa}`, `${J.tuloverot} ${J.yht} ${eur(t)} (${k.vuosi})`].filter(Boolean).join(' · ');
  const p = k.ryhmat.map(r => ({ id: r.id, nimi: r.nimi, verot: r.tuloverot / r.henkilot, ryhma: true, vuosi: k.vuosi, ala: ala(r.henkilot, r.tuloverot, J.kymmenys) }));
  [0.01, 0.001].forEach(t => {
    const h = huippuryhma(ctx, t); if (!h) return;
    p.push({ nimi: J.ylin.replace('{p}', (h.osuus * 100).toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 2 })), verot: h.tuloverot / h.henkilot, ryhma: true, vuosi: k.vuosi,
      ala: ala(h.henkilot, h.tuloverot, J.raja.replace('{raja}', NF.format(h.raja))) });
  });
  return p.filter(x => x.verot > 0).sort((a, b) => a.verot - b.verot);
}

// ---------- yritykset ----------
// Slug yhtiön nimestä ilman yhtiömuotoa; jos kaksi yhtiötä saisi saman, molempiin lisätään Y-tunnus.
export function yhtioSlugit(Y) {
  if (Y._slugit) return Y._slugit;
  const pohja = Object.fromEntries(Object.entries(Y.nimet).map(([k, v]) => [k, slug(lyhytnimi(v.nimi))])), n = {};
  Object.values(pohja).forEach(x => { n[x] = (n[x] || 0) + 1; });
  const m = Object.fromEntries(Object.entries(pohja).map(([k, x]) => [k, n[x] > 1 ? `${x}-${k}` : x]));
  Object.defineProperty(Y, '_slugit', { value: m });
  return m;
}
// Yhteisöt avoimesta datasta valitulta verovuodelta: n suurinta maksuunpannun veron mukaan.
export function yritykset(ctx, n = 20) {
  const { D, U } = ctx, Y = D.yrit, v = lahinVuosi(Y, ctx.vuosi); if (v === null) return [];
  return Y.rivit.filter(r => r[0] === v).sort((a, b) => b[2] - a[2]).slice(0, n).map((r, i) => {
    const t = Y.nimet[r[1]] || { nimi: r[1] };
    return { nimi: t.nimi, verot: r[2], yks: true, vuosi: v, ytunnus: r[1], slug: yhtioSlugit(Y)[r[1]], ala: `${i + 1}. ${U.jakauma.sija} · ${U.jakauma.yhteisovero} ${v}${t.kunta ? ' · ' + t.kunta : ''}` };
  }).reverse();
}
// Yhtiön verot vuosittain avoimesta datasta (vain vuodet, joina se ylitti rajan).
export const yrityksenVuodet = (ctx, ytunnus) => ctx.D.yrit.rivit.filter(r => r[1] === ytunnus).map(r => ({ vuosi: r[0], verot: r[2] }));

// Konsernitason lista (mediassa julkaistu koonti, käsin ylläpidetty). Tarinoita varten.
export function konsernit(ctx) {
  const { D, U } = ctx, Y = D.konsernit;
  if (!Y.yritykset.length) return [];
  return Y.yritykset.map((x, i) => ({ nimi: x.nimi, verot: x.verot, yks: true, vuosi: Y.verovuosi, slug: slug(x.nimi), ala: `${i + 1}. ${U.jakauma.sija} · ${Y.vero} ${Y.verovuosi}` })).reverse();
}

// Lähin ryhmäpysähdys annetulle verosummalle (logaritminen etäisyys)
export function lahinRyhma(pysahdykset, verot) {
  let paras = -1;
  pysahdykset.forEach((p, i) => { if (p.ryhma && (paras < 0 || Math.abs(Math.log(p.verot / verot)) < Math.abs(Math.log(pysahdykset[paras].verot / verot)))) paras = i; });
  return paras;
}

// ---------- vuoden päivät rahoittajittain ----------
// Henkilöiden tuloverot Verohallinnon kymmenystilastosta (verovuosi), muut verot = kansantalouden tilinpidon verot − nämä.
// Jos kymmenystilasto ei vielä kata vuotta, käytetään viimeisimmän tilastovuoden tuloveron osuutta veroista ja kerrotaan se.
export function vuodenOsat(ctx) {
  const { K, U } = ctx; if (!K) return [];
  let k = kymmenykset(ctx); const verotVv = k ? arvo(ctx.D.verot, k.vuosi, 'SSS') * 1e6 : NaN;
  if (!(verotVv > 0)) k = null;
  const osat = [];
  if (k) {
    const tv = k.kaikki.tuloverot / verotVv; // henkilöiden tuloverojen (ilman kirkollisveroa) osuus kaikista veroista tilastovuonna
    const ryh = [['c-top', U.vuosi.ylin10, [10]], ['c-seur', U.vuosi.seur40, [6, 7, 8, 9]], ['c-muut', U.vuosi.alin50, [1, 2, 3, 4, 5]]];
    const ilmanOsuus = k.ilman.tuloverot / k.kaikki.tuloverot;
    ryh.forEach(([c, nimi, ix], j) => {
      let o = ix.reduce((a, i) => a + k.ryhmat[i - 1].tuloverot, 0) / k.kaikki.tuloverot; if (j === 2) o += ilmanOsuus;
      osat.push({ c, nimi: `${U.vuosi.tulovero} ${k.vuosi}: ${nimi}`, ala: `${pros(o)} ${U.vuosi.tuloveroista}`, o: K.pVerot * tv * o });
    });
    osat.push({ c: 'c-verot', nimi: U.vuosi.verot, ala: eur(K.verot * 1e6 * (1 - tv)), o: K.pVerot * (1 - tv) });
  } else osat.push({ c: 'c-verot', nimi: U.vuosi.verot, ala: eur(K.verot * 1e6), o: K.pVerot });
  osat.push({ c: 'c-tulot', nimi: U.vuosi.tulot, ala: eur((K.tulot - K.verot) * 1e6), o: K.pMuut });
  osat.push({ c: 'c-velka', nimi: U.vuosi.velka, ala: eur(K.alijaama * 1e6), o: K.pVelka });
  const pv = jaa(minuutit(ctx.vuosi) / 1440, osat.map(x => x.o));
  return osat.map((x, i) => ({ ...x, pv: pv[i] }));
}

// ---------- aikasarjat näkymille ----------
// Rahoitus vuosittain: [{ vuosi, menot, verot, muut, velka, ylijaama, ennakko }] (milj. €).
export function rahoitusSarja(ctx) {
  return ctx.vuodet.map(v => { const k = laskeVuosi(ctx.D, v); return { vuosi: v, menot: k.menot, verot: k.menot * k.pVerot, muut: k.menot * k.pMuut, velka: k.alijaama, ylijaama: k.ylijaama, ennakko: k.ennakko }; });
}
// Menot tehtävittäin vuodelle (lähin COFOG-vuosi ≤ v): [{ id, meur }], suurimmasta pienimpään. Julkaisu voi olla eri kuin 15ah.
export function tehtavat(ctx, v = ctx.vuosi) {
  const F = ctx.D.tehtavat, vv = lahinVuosi(F, v);
  const rivit = F.rivit.filter(r => r[0] === vv && r[1] !== 'SSS').map(r => ({ id: r[1], meur: r[2] })).sort((a, b) => b.meur - a.meur);
  return { vuosi: vv, yhteensa: arvo(F, vv, 'SSS'), rivit, ennakko: onEnnakko(F, vv) };
}

// Mittarit aikasarjanäkymään: muuntaa milj. euron arvon vuodelta v valittuun mittariin.
export const MITTARIT = {
  asukas: (ctx, meur, v) => { const r = reaali(ctx, meur * 1e6, v); const n = keskivakiluku(ctx, v); return r !== null && n ? r / n : null; },
  bkt: (ctx, meur, v) => bktOsuus(ctx, meur, v),
  nimellinen: (ctx, meur) => meur * 1e6
};

// Syvätiedot yhdelle slugille: verot ajan yli ja ketju. `lisa` = tarinan omat lisätiedot samassa muodossa.
// Yhtiöillä Verohallinnon avoimen datan vuodet (virallinen lähde) korvaavat mediakoonnin jaksot, jotka osuvat samoille vuosille.
export function syva(ctx, sl, lisa = {}) {
  if (!sl) return {};
  const K = ctx.D.ketjut, Y = ctx.D.yrit;
  let historia = (lisa.historia && lisa.historia[sl]) || K.historia[sl] || null;
  const ys = yhtioSlugit(Y), yt = Object.keys(ys).find(k => ys[k] === sl);
  if (yt) {
    const viralliset = yrityksenVuodet(ctx, yt), vv = new Set(viralliset.map(r => r.vuosi));
    const vuosiin = jaksonVuodet;
    const muut = (historia || []).filter(r => !vuosiin(r.jakso).some(y => vv.has(y)));
    historia = [...muut, ...viralliset.map(r => ({ jakso: String(r.vuosi), verot: r.verot, lahde: { nimi: `${Y.lahde.nimi}, ${r.vuosi}`, url: Y.luettelot?.[r.vuosi] || Y.lahde.url } }))]
      .sort((a, b) => vuosiin(a.jakso)[0] - vuosiin(b.jakso)[0]);
  }
  // Tarinan lisäkerrokset: henkilön oma kerros (jasenet sisältää slugin) ja yhtiön näkymään lisättävät kerrokset (jasenet tyhjä).
  const oma = (lisa.ketjut || []).find(x => x.jasenet.includes(sl));
  const yhtio = oma ? oma.yhtio : sl, lisat = (lisa.ketjut || []).filter(x => x.yhtio === yhtio && !x.jasenet.length).map(x => x.kerros);
  const perus = K.ketjut.find(x => x.jasenet.includes(sl) || (oma && x.jasenet.includes(oma.yhtio)));
  // Kerros, jonka `laskettu` = "historia", lasketaan yllä olevista vuosista (ei käsin kirjattua summaa).
  const kerros = x => x.laskettu === 'historia' && historia?.length
    ? { ...x, verot: historia.reduce((a, r) => a + r.verot, 0), jakso: historia.map(r => r.jakso).join(', '), vahintaan: true, osat: historia,
        lahde: yt ? { nimi: `${Y.lahde.nimi} + ${x.lahde.nimi}`, url: Y.lahde.url } : x.lahde } : x;
  const kk = perus ? [...(oma ? [oma.kerros] : []), ...lisat, ...perus.kerrokset].map(kerros) : [];
  const ketju = kk.length > 1 ? { nimi: perus.nimi, kerrokset: kk } : null; // yksi kerros toistaisi historian
  return { historia: historia && historia.length ? historia : null, ketju, huomio: K.lahde.huomio };
}

// Jakson vuodet: "2012–2016" → [2012…2016], "2024" → [2024], "2012–2016, 2024–2025" → kaikki.
export function jaksonVuodet(jakso) {
  const o = [];
  String(jakso).split(',').forEach(osa => { const m = (osa.match(/\d{4}/g) || []).map(Number); if (m.length === 1) o.push(m[0]); else if (m.length >= 2) for (let y = m[0]; y <= m[1]; y++) o.push(y); });
  return o;
}
// Henkilövuodet: verot ÷ velaton meno asukasta kohden niiden vuosien menoilla, joita jakso koskee (vuosien keskiarvo).
// Jos vuodet ovat sarjan ulkopuolella, käytetään valitun vuoden menoja ja palautetaan arvio = true.
export function henkilovuodet(ctx, verot, jakso, osat) {
  if (osat) { const h = osat.map(r => henkilovuodet(ctx, r.verot, r.jakso)); return { arvo: h.reduce((a, x) => a + x.arvo, 0), arvio: h.some(x => x.arvio) }; }
  const vs = jaksonVuodet(jakso), k = vs.map(v => laskeVuosi(ctx.D, v)).filter(Boolean);
  if (!k.length) return { arvo: verot / ctx.K.perAsukas, arvio: true };
  return { arvo: verot / (k.reduce((a, x) => a + x.perAsukas, 0) / k.length), arvio: k.length < vs.length };
}
