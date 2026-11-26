// Tarkistaa data/*.json-tiedostojen rakenteen, lähteet ja sisäisen johdonmukaisuuden. Ei riippuvuuksia.
// Ajetaan CI:ssä ja hae.mjs:n jälkeen. Tarkistaa myös, että moottori laskee jokaiselle vuodelle järkevät luvut.
import { readFileSync, readdirSync } from 'node:fs';

const DATA = new URL('../data/', import.meta.url);
const lataa = f => JSON.parse(readFileSync(new URL(f, DATA)));
const virheet = [];
const vaadi = (ehto, viesti) => { if (!ehto) virheet.push(viesti); };
const lahde = (s, missa) => vaadi(s && s.nimi && /^https?:\/\//.test(s.url || ''), `${missa}: lähde (nimi + url) puuttuu`);

// Nimetyt yksityishenkilöt eivät kuulu tähän repoon (ks. CLAUDE.md): tiedostoa ei saa olla.
readdirSync(DATA).forEach(f => vaadi(!/taxpayer|henkilo/i.test(f), `data/${f}: henkilötiedostot eivät kuulu avoimeen repoon`));

// ---------- sarja-aineistot ----------
const SARJAT = ['julkinen-talous', 'verot', 'bkt', 'vaesto', 'khi', 'kuphi', 'menot-tehtavittain', 'kunnat', 'tuloverot-kymmenyksittain', 'tuloverot-huipputulot', 'yritykset'];
const S = {};
for (const id of SARJAT) {
  const F = S[id] = lataa(`${id}.json`), m = `${id}.json`;
  vaadi(F.id === id, `${m}: id ≠ tiedostonimi`);
  lahde(F.lahde, m);
  vaadi(F.lahde?.lisenssi?.nimi, `${m}: lisenssi puuttuu`);
  vaadi(Array.isArray(F.sarakkeet) && F.sarakkeet[0] === 'vuosi' && F.sarakkeet.at(-1) === 'arvo', `${m}: sarakkeet [vuosi, …, arvo]`);
  vaadi(Array.isArray(F.rivit) && F.rivit.length > 0, `${m}: ei rivejä`);
  const avaimet = new Set();
  (F.rivit || []).forEach((r, i) => {
    const a = r.slice(0, -1).join('|');
    if (r.length !== F.sarakkeet.length || !Number.isInteger(r[0]) || r[0] < 1700 || r[0] > 2100 || !Number.isFinite(r.at(-1)) || avaimet.has(a))
      virheet.push(`${m} rivi ${i}: virheellinen tai toistuva ${JSON.stringify(r)}`);
    avaimet.add(a);
  });
  const vs = new Set((F.rivit || []).map(r => r[0]));
  (F.ennakko || []).forEach(v => vaadi(vs.has(v), `${m}: ennakkovuosi ${v} puuttuu riveistä`));
  (F.katkokset || []).forEach(k => { vaadi(Number.isInteger(k.vuosi) && k.avain, `${m}: katkos ilman vuotta tai avainta`); lahde(k.lahde, `${m} katkos ${k.avain}`); });
  (F.revisiot || []).forEach(r => vaadi(r.avain && r.haettu, `${m}: revisio ilman avainta tai päivää`));
}
const ix = F => new Map(F.rivit.map(r => [r.slice(0, -1).join('|'), r.at(-1)]));
const vuodet = F => [...new Set(F.rivit.map(r => r[0]))].sort((a, b) => a - b);

// Kansantalouden tilinpito: tulot − menot = nettoluotonanto (sama taulu).
{ const I = ix(S['julkinen-talous']);
  vuodet(S['julkinen-talous']).forEach(v => { const e = I.get(`${v}|OTES`), t = I.get(`${v}|OTRS`), b = I.get(`${v}|B9`);
    if (e !== undefined && t !== undefined && b !== undefined) vaadi(Math.abs(t - e - b) <= 2, `julkinen-talous ${v}: OTRS − OTES (${t - e}) ≠ B9 (${b})`); }); }
// COFOG: pääluokkien summa = yhteensä.
{ const I = ix(S['menot-tehtavittain']);
  vuodet(S['menot-tehtavittain']).forEach(v => { const tot = I.get(`${v}|SSS`), sum = Array.from({ length: 10 }, (_, i) => I.get(`${v}|G${String(i + 1).padStart(2, '0')}`) ?? 0).reduce((a, b) => a + b, 0);
    vaadi(tot && Math.abs(sum - tot) <= 10, `menot-tehtavittain ${v}: tehtävien summa ${sum} ≠ yhteensä ${tot}`); }); }
// Kymmenykset: yhtä suuret ryhmät, ja kymmenykset + tulottomat = kaikki.
{ const F = S['tuloverot-kymmenyksittain'], I = ix(F);
  vuodet(F).forEach(v => {
    const n = Array.from({ length: 10 }, (_, i) => I.get(`${v}|${i + 1}|henkilot`));
    if (n.some(x => x === undefined)) { virheet.push(`kymmenykset ${v}: ryhmä puuttuu`); return; }
    const ka = n.reduce((a, b) => a + b, 0) / 10;
    vaadi(n.every(x => Math.abs(x - ka) / ka < 0.01), `kymmenykset ${v}: ryhmät eivät ole yhtä suuria`);
    const kaikki = I.get(`${v}|SS|henkilot`), ilman = I.get(`${v}|99|henkilot`) ?? 0;
    vaadi(Math.abs(ka * 10 + ilman - kaikki) / kaikki < 0.001, `kymmenykset ${v}: kymmenykset + tulottomat ≠ kaikki`);
    vaadi(F.tunnukset?.[1], 'kymmenykset: tunnukset puuttuvat');
  }); }
// Yritykset: kaikki rajan yläpuolella, kaikilla nimi.
{ const Y = S.yritykset;
  vaadi(Y.raja >= 1e6, 'yritykset: raja puuttuu tai alle 1 milj. € (yhden henkilön yhtiöt)');
  Y.rivit.forEach(r => { vaadi(r[2] >= Y.raja, `yritykset ${r[0]} ${r[1]}: alle rajan`); vaadi(Y.nimet?.[r[1]]?.nimi, `yritykset ${r[1]}: nimi puuttuu`); }); }
{ const K = S.kunnat; K.rivit.forEach(r => vaadi(K.tunnukset?.[r[1]], `kunnat: nimi puuttuu koodille ${r[1]}`)); }
// Yritykset: holding- ja sijoitusyhtiöt pois (toimiala tiedossa → ei poissuljettu).
{ const Y = S.yritykset; if (Y.toimialat) Object.keys(Y.nimet).forEach(k => { const t = Y.toimialat[k]; vaadi(t, `yritykset ${k}: toimiala puuttuu`); vaadi(!(Y.poisToimialat || []).some(p => String(t).startsWith(p)), `yritykset ${k}: poissuljettu toimiala ${t}`); }); }

// ---------- taulujen väliset tarkistukset (realistiset virheet: väärä yksikkö, väärä taulu, puuttuva vuosi) ----------
{ const T = ix(S['julkinen-talous']), V = ix(S.verot), C = ix(S['menot-tehtavittain']), P = ix(S.vaesto), Kd = ix(S['tuloverot-kymmenyksittain']);
  vuodet(S['julkinen-talous']).forEach(v => {
    const tulot = T.get(`${v}|OTRS`), verot = V.get(`${v}|SSS`), otes = T.get(`${v}|OTES`), cof = C.get(`${v}|SSS`);
    if (tulot && verot) vaadi(verot / tulot > 0.7 && verot / tulot < 0.9, `${v}: verot / tulot ${(verot / tulot).toFixed(2)} epätavallinen (yksikkö tai taulu?)`);
    if (otes && cof) vaadi(Math.abs(cof / otes - 1) < 0.03, `${v}: COFOG-menot ${cof} poikkeavat yli 3 % kokonaismenoista ${otes}`);
    const e = T.get(`${v - 1}|OTES`); if (otes && e) vaadi(otes / e > 0.85 && otes / e < 1.25, `${v}: menojen muutos ${(otes / e - 1) * 100 | 0} % epätavallinen`);
  });
  vuodet(S['tuloverot-kymmenyksittain']).forEach(v => {
    const hk = Kd.get(`${v}|SS|tuloverot`), na = V.get(`${v}|1100`);
    if (hk && na) vaadi(hk / 1e6 / na > 0.9 && hk / 1e6 / na < 1.2, `${v}: Verohallinnon tuloverot ${hk / 1e9 | 0} mrd poikkeavat kansantalouden tilinpidon kotitalouksien tuloveroista ${na / 1000 | 0} mrd`);
  });
  // Kuntien väkilukujen summa ≈ koko maan väkiluku.
  vuodet(S.kunnat).forEach(v => { const sum = S.kunnat.rivit.filter(r => r[0] === v).reduce((a, r) => a + r[2], 0), kv = P.get(`${v}|keskivakiluku`);
    if (kv) vaadi(Math.abs(sum / kv - 1) < 0.01, `kunnat ${v}: summa ${sum} ≠ keskiväkiluku ${kv} (±1 %)`); });
  // Sarjoissa ei aukkoja.
  ['julkinen-talous', 'verot', 'bkt', 'vaesto', 'khi', 'menot-tehtavittain'].forEach(id => { const vs = vuodet(S[id]); for (let i = 1; i < vs.length; i++) vaadi(vs[i] === vs[i - 1] + 1, `${id}: vuosi puuttuu ${vs[i - 1]}–${vs[i]}`); });
  // Ylimmät tuloluokat: rajat kasvavat, ja ylhäältä kertyvät henkilöt eivät ylitä ylintä kymmenystä.
  const Hh = S['tuloverot-huipputulot'];
  vuodet(Hh).forEach(v => { const rajat = [...new Set(Hh.rivit.filter(r => r[0] === v).map(r => r[1]))].sort((a, b) => a - b);
    vaadi(rajat.every(r => Number.isFinite(r) && r >= 50000 && r < 1e8), `huipputulot ${v}: virheellinen luokkaraja`);
    const n = Hh.rivit.filter(r => r[0] === v && r[2] === 'henkilot' && r[1] >= 150000).reduce((a, r) => a + r[3], 0), d10 = Kd.get(`${v}|10|henkilot`);
    if (d10) vaadi(n < d10, `huipputulot ${v}: ≥150 000 € saajia (${n}) enemmän kuin ylimmässä kymmenyksessä (${d10})`); });
}

// ---------- käsin ylläpidetyt ----------
const palv = lataa('palvelut.json');
const idt = new Set();
palv.palvelut.forEach(p => {
  vaadi(p.id && !idt.has(p.id), `palvelu ${p.id}: id puuttuu tai on jo käytössä`); idt.add(p.id);
  vaadi(p.hinta > 0, `palvelu ${p.id}: hinta > 0`);
  vaadi(p.laskettu ? /^G\d\d$/.test(p.laskettu.tehtava) : Number.isInteger(p.vuosi) && ['kuphi', 'khi', null].includes(p.indeksi), `palvelu ${p.id}: vuosi + indeksi (kuphi|khi|null) tai laskettu.tehtava vaaditaan`);
  vaadi(p.otsikko && p.yksikko && p.selite, `palvelu ${p.id}: otsikko, yksikko ja selite vaaditaan`);
  lahde(p.lahde, `palvelu ${p.id}`);
});
const kon = lataa('konsernit.json'); lahde(kon.lahde, 'konsernit');
kon.yritykset.forEach((y, i) => { vaadi(y.nimi && y.verot > 0, `konserni ${i}: nimi ja verot vaaditaan`); if (i) vaadi(y.verot <= kon.yritykset[i - 1].verot, `konserni ${y.nimi}: lista on järjestettävä verojen mukaan`); });
const kj = lataa('ketjut.json'); lahde(kj.lahde, 'ketjut');
Object.entries(kj.historia).forEach(([k, j]) => j.forEach(x => { vaadi(x.jakso && x.verot > 0, `historia ${k}: jakso ja verot vaaditaan`); lahde(x.lahde, `historia ${k} ${x.jakso}`); }));
kj.ketjut.forEach(k => k.kerrokset.forEach(x => { vaadi(x.nimi && x.jakso && x.verot > 0, `ketju ${k.nimi}: kerroksen nimi, jakso ja verot vaaditaan`); lahde(x.lahde, `ketju ${k.nimi} ${x.nimi}`);
  vaadi(!/perustaj|työntekij|henkil|omistaj|osakka/i.test(x.nimi), `ketju ${k.nimi}: kerros "${x.nimi}" koskee henkilöitä – kuuluu tarinaan, ei tähän repoon`); }));
const U = lataa('ui.json');
vaadi(U.nimi && U.otsikko, 'ui.json: nimi tai otsikko puuttuu');
Array.from({ length: 10 }, (_, i) => 'G' + String(i + 1).padStart(2, '0')).forEach(g => vaadi(U.tehtavat?.[g]?.nimi, `ui.json: tehtavat.${g} puuttuu`));
SARJAT.forEach(id => (S[id].katkokset || []).forEach(k => vaadi(U.huomiot?.katkokset?.[k.avain], `ui.json: huomiot.katkokset.${k.avain} puuttuu`)));

// ---------- moottori: jokainen vuosi laskettavissa ----------
const { luo, vuodeksi, laskeVuosi, tuloluokat, yritykset, vaikutus, rahoitusSarja, MITTARIT, yhtioSlugit } = await import('../engine/selko.js');
const ctx = await luo('', { lataa: async f => lataa(f) });
vaadi(ctx.vuodet.length >= 10, `moottori: vain ${ctx.vuodet.length} laskettavaa vuotta`);
for (const v of ctx.vuodet) {
  const k = laskeVuosi(ctx.D, v), c = vuodeksi(ctx, v);
  vaadi(k.perAsukas > 1000 && k.perAsukas < 100000 && Math.abs(k.pVerot + k.pMuut + k.pVelka - 1) < 1e-9 && k.pMuut >= 0, `moottori ${v}: epäjohdonmukaiset tunnusluvut`);
  const vk = vaikutus(1e6, c); vaadi(vk.ihmiset > 0 && Number.isFinite(vk.minuutit), `moottori ${v}: vaikutus ei laske`);
  for (const s of vaikutus(1000, c).palvelut) vaadi(!/×/.test(s.selite) || s.yksikko !== ctx.D.palv.palvelut.find(p => p.id === s.id).yksikko, `moottori ${v}: ${s.id} perusyksikkö, mutta selite kertoo vuoden`);
}
const viim = vuodeksi(ctx, ctx.vuodet.at(-1));
// Aikasarja piirtää jokaisen vuoden jokaisella mittarilla.
Object.entries(MITTARIT).forEach(([m, f]) => rahoitusSarja(ctx).forEach(r => ['verot', 'muut', 'velka'].forEach(k => vaadi(f(ctx, r[k], r.vuosi) !== null, `aikasarja: ${r.vuosi} puuttuu mittarilla ${m} (${k})`))));
// Yhtiöiden linkit (slugit) ovat yksikäsitteisiä.
{ const sl = Object.values(yhtioSlugit(ctx.D.yrit)); vaadi(new Set(sl).size === sl.length, 'yritykset: kaksi yhtiötä samalla slugilla'); }
vaadi(tuloluokat(vuodeksi(ctx, S['tuloverot-kymmenyksittain'].rivit.at(-1)[0])).length >= 10, 'moottori: tulonsaajaryhmät puuttuvat');
vaadi(yritykset(viim).length > 0, 'moottori: yritykset puuttuvat viimeisimmältä vuodelta');

if (virheet.length) { console.error(virheet.join('\n')); process.exit(1); }
console.log(`OK: ${SARJAT.length} sarjaa, vuodet ${ctx.vuodet[0]}–${ctx.vuodet.at(-1)}, ${palv.palvelut.length} palvelua, ${yritykset(viim).length} yritystä (${viim.vuosi})`);
