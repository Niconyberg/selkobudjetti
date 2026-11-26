// Selkobudjetin oma avoin tarina: verot maksajittain – tulonsaajat ja yritykset – valittuna vuonna. Ei nimettyjä yksityishenkilöitä.
// Vuosivalitsin ohjaa kaikkia palikoita: maksajat, vaikutus (saman vuoden menoilla), aikasarja ja alaviitteet.
import { luo, vuodeksi, vuodet, tuloluokat, yritykset, lahinRyhma, syva, esc } from '../engine/selko.js';
import * as ui from '../engine/ui.js';

const $ = id => document.getElementById(id);
const pohja = await luo('.');
const { U, D } = pohja;
const VUODET = { yritykset: vuodet(D.yrit).filter(v => pohja.vuodet.includes(v)), tuloluokat: vuodet(D.kymmenykset).filter(v => pohja.vuodet.includes(v)) };
// Oletusnäkymä: tulonsaajat ja mediaanikymmenys (5.) uusimmalta verovuodelta – ei ääripäätä.
let tila = 'tuloluokat', vuosi = VUODET.tuloluokat.at(-1), ctx, P = [], idx = 0, oma = null, liuku = null;
const oletus = () => tila === 'tuloluokat' ? Math.max(0, P.findIndex(p => p.id === '5')) : P.length - 1;

const sopiva = v => { const vs = VUODET[tila]; return vs.includes(v) ? v : (vs.filter(x => x <= v).pop() ?? vs.at(-1)); };

function nayta() {
  const p = P[idx];
  const nappi = ui.vaikutus($('nakyma'), oma !== null
    ? { nimi: U.jakauma.sina, ala: `${U.jakauma.lahin}: ${p.nimi}`, verot: oma }
    : { nimi: p.nimi, ala: p.ala, verot: p.verot, label: p.ryhma ? U.jakauma.keskiarvo : null, syva: syva(ctx, p.slug), jaa: p.slug ? { teksti: U.vaikutus.jaa } : null }, ctx);
  if (nappi) nappi.addEventListener('click', () => {
    const url = location.href.split('#')[0] + '#' + p.slug + '@' + vuosi;
    const ok = () => { nappi.textContent = U.vaikutus.kopioitu; setTimeout(() => { nappi.textContent = U.vaikutus.jaa; }, 1800); };
    try { navigator.clipboard.writeText(url).then(ok, () => { nappi.textContent = url; }); } catch (e) { nappi.textContent = url; }
  });
  try { history.replaceState(null, '', p.slug && oma === null ? `#${p.slug}@${vuosi}` : location.pathname + location.search); } catch (e) {}
}

// Vuoden vaihtuessa sama maksaja pysyy valittuna, jos se on mukana myös uutena vuonna.
const avain = p => p && (p.ytunnus || p.id);
function vaihdaVuosi(v) { const ed = avain(P[idx]); vuosi = v; ui.sailytaFokus(() => rakenna(undefined, ed)); }

function rakenna(valittu, ed) {
  vuosi = sopiva(vuosi);
  ctx = vuodeksi(pohja, vuosi);
  $('tag').textContent = U.tag.replace('{v}', vuosi);
  P = tila === 'yritykset' ? yritykset(ctx) : tuloluokat(ctx);
  if (valittu === undefined && ed) { const j = P.findIndex(p => avain(p) === ed); if (j >= 0) valittu = j; }
  idx = Math.max(0, Math.min(valittu ?? oletus(), P.length - 1)); oma = null;
  liuku = ui.jakauma($('liuku'), P, ctx, { valittu: idx, onValitse: i => { idx = i; oma = null; nayta(); }, syva: p => !!(p.slug && (syva(ctx, p.slug).historia || syva(ctx, p.slug).ketju)) });
  $('mode').innerHTML = [['yritykset', U.jakauma.yritykset], ['tuloluokat', U.jakauma.henkilot]].map(([m, t]) => `<button type="button" data-m="${m}" aria-pressed="${m === tila}">${esc(t)}</button>`).join('');
  ui.vuosivalitsin($('valitsin'), ctx, { vuodet: VUODET[tila], onVaihda: vaihdaVuosi });
  $('own').hidden = tila !== 'tuloluokat';
  nayta();
  ui.ajassa($('aika'), ctx, { onVaihda: aikaVaihto });
  ui.alaviitteet($('alaviitteet'), ctx);
}

// Aikasarjasta valittu vuosi: jos maksajatietoa on, koko sivu vaihtaa vuotta; muuten vain aikasarja.
function aikaVaihto(v) {
  if (VUODET[tila].includes(v)) vaihdaVuosi(v);
  else ui.sailytaFokus(() => ui.ajassa($('aika'), vuodeksi(pohja, v), { onVaihda: aikaVaihto }));
}

function hashista() {
  const [s, v] = decodeURIComponent(location.hash.slice(1)).split('@'); if (!s) return false;
  const vv = Number(v) || VUODET.yritykset.at(-1);
  const i = yritykset(vuodeksi(pohja, vv)).findIndex(p => p.slug === s);
  if (i < 0) return false;
  tila = 'yritykset'; vuosi = vv; rakenna(i); return true;
}

ui.tekstit(U);
document.title = U.nimi;
$('own').querySelector('button').setAttribute('aria-label', U.jakauma.nayta);
if (!hashista()) rakenna();
else $('vaikutus').scrollIntoView({ block: 'start' });

$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.m !== tila) { tila = b.dataset.m; ui.sailytaFokus(() => rakenna()); } });
$('own').addEventListener('submit', e => {
  e.preventDefault();
  const v = Number($('ownTax').value); if (!(v > 0)) return;
  idx = lahinRyhma(P, v); liuku.aseta(idx, false); oma = v; nayta();
  $('vaikutus').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
addEventListener('hashchange', hashista);
