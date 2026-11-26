// PxWeb-apurit (Tilastokeskus ja Verohallinto). Vain Noden vakiokirjasto.
// Tallennus- ja toistotila: HAE_TALLENNA=hakemisto kirjoittaa jokaisen vastauksen levylle,
// HAE_TOISTA=hakemisto lukee vastaukset levyltä ilman verkkoa (testit).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TALLENNA = process.env.HAE_TALLENNA, TOISTA = process.env.HAE_TOISTA;
const avain = (url, body) => createHash('sha1').update(url + '\n' + (body || '')).digest('hex').slice(0, 16);
const odota = ms => new Promise(r => setTimeout(r, ms));
let viimeksi = 0;

// Hakee URL:n; POST jos body on annettu. Palauttaa Bufferin. Uusii 3 kertaa, jarruttaa (≤ 3 pyyntöä / s).
export async function hae(url, body) {
  const k = avain(url, body);
  if (TOISTA) {
    const f = join(TOISTA, k);
    if (!existsSync(f)) throw new Error(`toistotila: ei tallennettua vastausta: ${url}`);
    return readFileSync(f);
  }
  for (let yritys = 1; ; yritys++) {
    const tauko = viimeksi + 350 - Date.now(); if (tauko > 0) await odota(tauko);
    viimeksi = Date.now();
    try {
      const r = await fetch(url, { ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body } : {}), signal: AbortSignal.timeout(90000) });
      if (r.status === 429) { await odota(Math.max(11000, (Number(r.headers.get('retry-after')) || 0) * 1000)); throw new Error('HTTP 429'); } // PxWeb: 30 kyselyä / 10 s
      if (r.status >= 500) throw new Error(`HTTP ${r.status}`);
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${url}\n${(await r.text()).slice(0, 300)}`), { pysyva: true });
      const buf = Buffer.from(await r.arrayBuffer());
      if (TALLENNA) { mkdirSync(TALLENNA, { recursive: true }); writeFileSync(join(TALLENNA, k), buf); }
      return buf;
    } catch (e) {
      if (e.pysyva || yritys >= 4) throw e;
      await odota(2000 * yritys);
    }
  }
}

export const haeJson = async (url, body) => JSON.parse((await hae(url, body)).toString('utf8'));

// Taulun metatiedot (muuttujat ja arvot).
export const metatiedot = url => haeJson(url);

// Muuttujakoodit etuliitteellä, koska Tilastokeskus versioi koodit (esim. sektoriluokitus_7_20230101 → uusi versio luokituksen muuttuessa).
// muuttujat(meta)('sektoriluokitus') → 'sektoriluokitus_7_20230101'
export const muuttujat = meta => etu => { const v = meta.variables.find(x => x.code === etu || x.code.startsWith(etu + '_')); if (!v) throw Object.assign(new Error(`muuttuja puuttuu: ${etu}`), { pysyva: true }); return v.code; };

// PxWeb-kysely: valinnat = { muuttuja: ['arvo', …] | '*' }. '*' = kaikki arvot.
export function kysely(valinnat) {
  return {
    query: Object.entries(valinnat).map(([code, v]) => ({ code, selection: v === '*' ? { filter: 'all', values: ['*'] } : { filter: 'item', values: v } })),
    response: { format: 'json-stat2' }
  };
}

export const haeTaulu = (url, valinnat) => haeJson(url, JSON.stringify(kysely(valinnat)));

// json-stat2 → solut: [{ muuttuja: koodi, … }, arvo]. Tyhjät (null) jätetään pois.
export function solut(js) {
  const ids = js.id, size = js.size;
  const koodit = ids.map(id => { const ix = js.dimension[id].category.index; return Array.isArray(ix) ? ix : Object.keys(ix).sort((a, b) => ix[a] - ix[b]); });
  const n = size.reduce((a, b) => a * b, 1), out = [];
  for (let i = 0; i < n; i++) {
    const v = js.value[i]; if (v === null || v === undefined) continue;
    let r = i; const c = {};
    for (let k = ids.length - 1; k >= 0; k--) { c[ids[k]] = koodit[k][r % size[k]]; r = Math.floor(r / size[k]); }
    out.push([c, v]);
  }
  return out;
}

export const nimiketaulu = (js, muuttuja) => ({ ...js.dimension[muuttuja].category.label });

// Ennakkovuodet: Tilastokeskus merkitsee aikamuuttujan nimikkeeseen tähden (esim. "2024*").
export function ennakkovuodet(js) {
  const aika = (js.role && js.role.time && js.role.time[0]) || js.id.find(i => /timeperiod|vuosi/i.test(i));
  if (!aika) return [];
  return Object.entries(js.dimension[aika].category.label).filter(([, l]) => /\*/.test(l)).map(([k]) => Number(k.slice(0, 4)));
}
