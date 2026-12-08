// Selkobudjetti-moottori, osa 2: näkymän rakennuspalikat. Jokainen funktio piirtää yhden palikan annettuun elementtiin.
// Tyylit: engine/style.css. Tekstit tulevat kontekstin U-oliosta (data/ui.json).
import { NF, nf, esc, eur, maara, kesto, jaa, pros, etumerkki, vaikutus as laske, vuodenOsat, tehtavat, laskeVuosi, rahoitusSarja, MITTARIT, muutos, onEnnakko, vuodet, arvo, TIEDOSTOT, henkilovuodet, vuodeksi } from './selko.js';

const KK = ['tammi', 'helmi', 'maalis', 'huhti', 'touko', 'kesä', 'heinä', 'elo', 'syys', 'loka', 'marras', 'joulu'];
const KK_PV = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// Linkit vain http(s)-osoitteisiin; muut (esim. javascript:) korvataan.
const url = u => /^https?:\/\//i.test(String(u || '')) ? esc(u) : '#';

// Säilyttää näppäimistöfokuksen, kun palikka piirretään uudelleen (WCAG 2.4.3): sama ohjain löytyy id:n ja data-määreiden avulla.
export function sailytaFokus(piirra) {
  const el = document.activeElement, juuri = el && el.closest && el.closest('[id]');
  const avain = el && el !== document.body && juuri ? `#${CSS.escape(juuri.id)} ${el.tagName.toLowerCase()}${[...el.attributes].filter(a => a.name.startsWith('data-')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('')}` : null;
  piirra();
  if (avain) { const uusi = document.querySelector(avain); if (uusi && uusi !== document.activeElement) uusi.focus(); }
}
// Suomen karkea ääriviiva (pituus, leveys) pistekarttaa varten
const SUOMI = [[22.9,59.85],[23.6,59.95],[24.9,60.15],[26,60.3],[27.2,60.5],[27.8,60.55],[28.6,61],[29.3,61.3],[30,61.9],[30.9,62.3],[31.58,62.9],[31.2,63.2],[30,63.75],[30.5,64.1],[29.7,64.8],[29.7,65.6],[30.1,65.7],[29.6,66.4],[29,66.95],[29.9,67.6],[29.3,68.1],[28.45,68.55],[28.93,69.05],[29.1,69.3],[28.9,69.7],[28,70.09],[27,69.93],[26,69.7],[25.7,69.4],[25.75,68.95],[25.1,68.65],[23.9,68.8],[23.2,68.65],[22.4,68.72],[21.6,69.3],[20.55,69.06],[22,68.5],[23,68.3],[23.65,67.95],[23.5,67.5],[23.75,67.3],[23.6,66.8],[23.9,66.2],[24.15,65.8],[24.6,65.7],[25.3,65.5],[25.4,65],[24.6,64.75],[24,64.3],[23,63.85],[22.3,63.3],[21.5,63.1],[21.3,62.6],[21.3,62],[21.6,61.5],[21.4,61],[21.3,60.7],[21.8,60.4],[22.3,60.25]];

// Täyttää data-t="avain.polku" -elementit teksteillä. `U` voi olla moottorin tai tarinan oma tekstiolio.
export function tekstit(U, juuri = document) {
  const pol = p => p.split('.').reduce((a, k) => a?.[k], U);
  juuri.querySelectorAll('[data-t]').forEach(el => { const v = pol(el.dataset.t); if (v != null) el.textContent = v; });
}

// Pistekartta: yksi pallo = 10 000 ihmistä, täyttö etelästä rahoituslähteen mukaan.
export function kartta(el, ctx) {
  const { K, U } = ctx;
  const pts = SUOMI.map(([lo, la]) => [(lo - 20) * 0.43, 70.3 - la]);
  const sisalla = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const tavoite = Math.round(K.vaki / 10000);
  const ruudukko = s => { const o = []; let r = 0; for (let y = 0.1; y < 10.7; y += s * 0.866, r++) for (let x = (r % 2 ? s / 2 : 0); x < 5.3; x += s) if (sisalla(x, y)) o.push([x, y]); return o; };
  let s = 0.26, p = ruudukko(s);
  while (p.length < tavoite && s > 0.12) { s -= 0.0005; p = ruudukko(s); }
  p = p.slice(0, tavoite);
  const [nV, nM, nD] = jaa(p.length, [K.pVerot, 1 - K.pVerot - K.pVelka, K.pVelka]);
  const jarj = p.map((q, i) => i).sort((a, b) => p[b][1] - p[a][1] || p[a][0] - p[b][0]);
  const luokka = {}; jarj.forEach((i, k) => { luokka[i] = k < nV ? 'd-v' : k < nV + nM ? 'd-m' : 'd-d'; });
  el.innerHTML = `<svg role="img" aria-label="${esc(`${nV} ${U.kartta.verot}, ${nM} ${U.kartta.tulot}, ${nD} ${U.kartta.velka}. ${U.kartta.pallo}`)}" viewBox="-0.2 -0.2 5.5 10.9">${p.map(([x, y], i) => `<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${(s * 0.36).toFixed(3)}" class="${luokka[i]}"/>`).join('')}</svg>
    <figcaption><ul class="legend">${[['var(--white)', `${nV} ${U.kartta.verot}`], ['var(--mustard)', `${nM} ${U.kartta.tulot}`], ['transparent;box-shadow:inset 0 0 0 1.5px var(--white)', `${nD} ${U.kartta.velka}`]]
      .map(([c, t]) => `<li><i style="background:${c}"></i>${esc(t)}</li>`).join('')}<li>${esc(U.kartta.pallo)}</li></ul></figcaption>`;
}

// Vuosikalenteri: 365 palloa rahoittajittain.
export function vuosi(el, ctx) {
  const osat = vuodenOsat(ctx), luokat = [];
  osat.forEach(x => { for (let k = 0; k < x.pv; k++) luokat.push(x.c); });
  let d = 0;
  el.innerHTML = `<div class="yeargrid"><div class="year" aria-hidden="true">${KK.map((kk, m) => `<div class="mrow"><span>${kk}</span>${Array.from({ length: KK_PV[m] }, () => `<i class="${luokat[d++]}"></i>`).join('')}</div>`).join('')}</div>
    <ul class="ylegend">${osat.map(x => `<li><i class="${x.c}"></i><span><b>${esc(x.nimi)}</b><small>${esc(x.ala)}</small></span><span class="num">${x.pv} ${esc(ctx.U.vuosi.pv)}</span></li>`).join('')}</ul></div>`;
}

// Tilkkutäkki: menot asukasta kohden tehtävittäin (COFOG), ilman velkaosuutta. Vuosi = lähin COFOG-vuosi ≤ valittu.
export function tilkut(el, ctx) {
  // Bruttomenot asukasta kohden suoraan COFOG-taulusta (ei velkaosuuden jakoa tehtäville; menetelmä §1).
  const { U } = ctx, T = tehtavat(ctx), vaki = arvo(ctx.D.vaesto, T.vuosi, 'keskivakiluku');
  if (!T.rivit.length || !vaki) { el.innerHTML = ''; return; }
  const t = T.rivit.map(r => ({ ...r, ...(U.tehtavat[r.id] || { nimi: r.id }) })), per = f => f.meur * 1e6 / vaki;
  const tilkku = (f, i, osuus, extra = '') => `<div class="q q${i}${osuus < 0.12 ? ' tiny' : ''}${extra}" style="flex:${f.meur} 1 0" title="${esc(f.nimi)}: ${esc(NF.format(Math.round(per(f))))} €">
    <b>${esc(f.nimi)}${f.tarkenne ? `<small>${esc(f.tarkenne)}</small>` : ''}</b><span class="num" aria-label="${esc(f.nimi)}: ${esc(NF.format(Math.round(per(f))))} €">${esc(NF.format(Math.round(per(f))))} €</span></div>`;
  el.innerHTML = `<p class="tag">${esc(U.palvelut.vuosi.replace('{v}', T.vuosi + (T.ennakko ? '*' : '')))}</p><div class="quilt"><div class="qcol">${tilkku(t[0], 0, 1, ' big1')}</div><div class="qcol">` + [[1, 2], [3, 4], [5, 6, 7, 8, 9]].map(r => {
    const sum = r.reduce((a, i) => a + t[i].meur, 0);
    return `<div class="qrow" style="flex:${sum} 1 0">${r.map(i => tilkku(t[i], i, t[i].meur / sum)).join('')}</div>`;
  }).join('') + `</div></div><p class="fine">${esc(t.slice(5).map(f => `${f.nimi} ${NF.format(Math.round(per(f)))} €`).join(' · ') + ` · ${U.palvelut.yht} ${eur(t.reduce((a, f) => a + per(f), 0))}`)}</p>`;
}

// Jakauma: pylväät (logaritminen) + liukusäädin. Palauttaa { aseta(i) }.
// opts: { valittu, onValitse(i), syva(pysahdys) → bool }
export function jakauma(el, pysahdykset, ctx, opts = {}) {
  const P = pysahdykset, U = ctx.U;
  if (!P.length) { el.innerHTML = ''; return { aseta() {} }; }
  const lo = Math.log10(Math.min(...P.map(p => p.verot)) / 3), hi = Math.log10(Math.max(...P.map(p => p.verot)));
  const m = `calc(${50 / P.length}% - 17px)`; // nuppi pylvään keskelle
  el.innerHTML = `<div class="cols">${P.map((p, i) => `<button type="button" tabindex="-1" class="col${p.yks ? ' yks' : ''}${opts.syva && opts.syva(p) ? ' syva' : ''}" data-i="${i}" title="${esc(p.nimi)}: ${esc(eur(p.verot))}">
      <span>${esc(eur(p.verot))}</span><i style="height:${((Math.log10(p.verot) - lo) / (hi - lo) * 86).toFixed(1)}%"></i></button>`).join('')}</div>
    <input type="range" class="slider" min="0" max="${P.length - 1}" step="1" style="margin-inline:${m};width:calc(100% - 2 * ${m})" aria-label="${esc(U.jakauma.otsikko)}">
    <div class="ends"><span>${esc(P[0].nimi)}</span><span class="scale">${esc(U.jakauma.asteikko)}${opts.syva && P.some(opts.syva) ? ' · ' + esc(U.syva.merkki) : ''}</span><span>${esc(P[P.length - 1].nimi)}</span></div>`;
  const s = el.querySelector('.slider'), cols = [...el.querySelectorAll('.col')];
  const merkitse = (i, korosta = true) => { s.value = i; s.setAttribute('aria-valuetext', `${P[i].nimi}, ${eur(P[i].verot)}`); cols.forEach((c, k) => c.setAttribute('aria-pressed', korosta && k === i)); };
  s.addEventListener('input', () => { merkitse(Number(s.value)); opts.onValitse && opts.onValitse(Number(s.value)); });
  el.querySelector('.cols').addEventListener('click', e => { const c = e.target.closest('.col'); if (c) { merkitse(Number(c.dataset.i)); opts.onValitse && opts.onValitse(Number(c.dataset.i)); } });
  merkitse(opts.valittu ?? P.length - 1);
  return { aseta: merkitse };
}

// n kokonaisina (● = per) tai osana yhdestä (ympyrä täyttyy osuuden verran). teksti(k) = selite pallolle, osa = selite ympyrälle. Palauttaa { kuva, selite }.
function pallot(n, teksti, osa, vari = '') {
  if (n < 1) return { kuva: `<div class="solo${vari}" style="--p:${(n * 100).toFixed(2)}" aria-hidden="true"></div>`, selite: osa };
  const per = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(a => n / a <= 320) || 500, k = Math.round(n / per), w = k > 200 ? 14 : k > 80 ? 18 : 26;
  return { kuva: `<div class="dots${vari}" aria-hidden="true" style="--w:${w}px;--g:${Math.round(w / 3.5)}px">${Array.from({ length: k }, (_, i) => `<i${i === 0 && per === 1 ? ' class="one"' : ''}></i>`).join('')}</div>`, selite: teksti(per) };
}

function palkit(rivit, ctx) {
  const { U } = ctx, max = Math.max(...rivit.map(x => x.verot));
  const hv = (v, j, o) => { const h = henkilovuodet(ctx, v, j, o); return `${h.arvio ? '~' : ''}${NF.format(Math.round(h.arvo))} ${U.syva.hv}`; };
  return `<div class="hbars">${rivit.map(x => `<div class="hbar"><b>${esc(x.otsikko)}<small><a href="${url(x.lahde.url)}" rel="noopener">${esc(x.lahde.nimi)}</a></small></b>
    <i style="width:${(x.verot / max * 100).toFixed(1)}%"></i><span class="v"><span class="num">${esc((x.vahintaan ? '≥ ' : '') + eur(x.verot))}</span><small>${esc(hv(x.verot, x.jakso, x.osat))}</small></span></div>`).join('')}</div>`;
}

// Vaikutusnäkymä yhdelle valinnalle.
// v: { nimi, ala, verot, label?, syva?: { historia, ketju, huomio }, jaa?: { teksti } }
export function vaikutus(el, v, ctx) {
  if (v.vuosi && v.vuosi !== ctx.vuosi && ctx.vuodet.includes(v.vuosi)) ctx = vuodeksi(ctx, v.vuosi); // muunnos aina summan omalla vuodella
  const { K, U } = ctx, V = U.vaikutus, O = V.otsikot, L = laske(v.verot, ctx), n = L.ihmiset, min = L.minuutit, ela = L.elamat;
  const a = Math.min(0.9999, min / 1440) * 2 * Math.PI, x = 60 + 56 * Math.sin(a), y = 60 - 56 * Math.cos(a);
  const pros = t => nf(t * 100, t < 0.1 ? 1 : 0) + ' %';
  const pa = eur(K.perAsukas), tayta = t => t.replace('{pa}', pa).replace('{v}', ctx.vuosi).replace('{pm}', eur(K.perMin));
  const P1 = pallot(n, k => tayta(V.pallo.replace('{n}', NF.format(k))), tayta(V.palloOsa));
  const P2 = pallot(ela, k => tayta(V.elamaPallo.replace('{n}', NF.format(k))), tayta(V.elamaSelite), ' light');
  const h = v.syva?.historia, k = v.syva?.ketju, hSum = h ? h.reduce((s, r) => s + r.verot, 0) : 0;
  const hvSum = h ? h.reduce((a, r) => a + henkilovuodet(ctx, r.verot, r.jakso).arvo, 0) : 0, hvArvio = h ? h.some(r => henkilovuodet(ctx, r.verot, r.jakso).arvio) : false;
  el.innerHTML = `
    <div class="vhead"><div>
      <p class="tag">${esc(v.ala || '')}</p>
      <h2>${esc(v.nimi)}</h2>
      <p class="vtax">${esc(v.label || V.verot)} <b class="num">${esc(eur(v.verot))}</b></p>
      <p class="sr" role="status">${esc(`${v.nimi}: ${eur(v.verot)} = ${n >= 1 ? maara(n) : pros(n)} ${n >= 1 ? V.ihmiset : V.ihmisetOsa}`)}</p>
    </div>${v.jaa ? `<button type="button" class="share" aria-live="polite">${esc(v.jaa.teksti)}</button>` : ''}</div>
    <div class="blocks">
      <div class="block mustard wide"><div>
        <h3 class="bh">${esc(O.ihmiset)}</h3>
        <p class="say pre">${esc(V.ennen)}</p>
        <p class="big">${esc(n >= 1 ? maara(n) : pros(n))}</p>
        <p class="say">${esc(n >= 1 ? V.ihmiset : V.ihmisetOsa)}</p>
        <p class="note">${esc(tayta(V.ihmisetSelite))}</p>
        <p class="kunta">${L.kunta ? esc(V.kunta.replace('{n}', NF.format(L.kunta.asukkaat)).replace('{v}', L.kuntavuosi)).replace('{kunta}', `<b>${esc(L.kunta.nimi)}</b>`) : ''}</p>
      </div><div>${P1.kuva}<p class="note">${esc(P1.selite)}</p></div></div>
      <div class="block cobalt">
        <h3 class="bh">${esc(O.aika)}</h3>
        <svg class="pie" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" class="pbg"/><path class="pfg" d="M60 60 L60 4 A56 56 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z"/></svg>
        <p class="big">${esc(kesto(min))}</p><p class="say">${esc(V.aika)}</p><p class="note">${esc(tayta(V.vrk))}</p>
      </div>
      <div class="block red">
        <h3 class="bh">${esc(O.elama)}</h3>
        ${P2.kuva}
        <p class="say pre">${esc(V.ennen)}</p>
        <p class="big">${esc(ela >= 1 ? maara(ela) : pros(ela))}</p><p class="say">${esc(ela >= 1 ? V.elama : V.elamaOsa)}</p>
        <p class="note">${esc(P2.selite)}</p>
      </div>
      ${h ? `<div class="block paper wide2"><h3>${esc(U.syva.historia)}</h3><p class="big">≥ ${esc(eur(hSum))}</p><p class="say">${esc(`${hvArvio ? '~' : ''}${NF.format(Math.round(hvSum))} ${U.syva.hv} · ${h.map(r => r.jakso).join(', ')}`)}</p>
        ${palkit(h.map(r => ({ ...r, otsikko: r.jakso })), ctx)}<p class="note">${esc(U.syva.tiedossa)}</p></div>` : ''}
      ${k ? `<div class="block paper wide2"><h3>${esc(`${k.nimi} · ${U.syva.ketju}`)}</h3>${palkit(k.kerrokset.map(r => ({ ...r, otsikko: `${r.nimi} · ${r.jakso}` })), ctx)}<p class="note">${esc(v.syva.huomio || '')}</p></div>` : ''}
    </div>
    <p class="fine">${esc(V.jako.replace('{v}', ctx.vuosi).replace('{menot}', eur(K.perAsukasMenot)).replace('{verot}', eur(K.perAsukas)).replace('{muut}', eur(K.perAsukasMuut)).replace('{velka}', eur(K.perAsukasVelka)))}${v.rajaus === false ? '' : ` ${esc(V.rajaus)}`}</p>
    <h3 class="arkih">${esc(V.arki.replace('{v}', ctx.vuosi))}</h3>
    <div class="arki">${L.palvelut.map(s => `<div><span class="num">${esc(maara(s.maara))}</span><b>${esc(s.yksikko)}</b><small>${esc(s.selite)}${s.arvio ? ` · ${esc(V.arvio.replace('{v}', s.lahdeVuosi))}` : ''}</small></div>`).join('')}</div>`;
  return el.querySelector('.share');
}

// Alaviitteet: koko maa, vuosi, menot, luvut, laskenta, huomiot ja aineistot avattavina osioina (valitulle vuodelle).
// lisalahteet: [[tiedosto, { nimi, url, huomio? }], …] tarinan omille aineistoille.
export function alaviitteet(el, ctx, lisalahteet = []) {
  const { K, D, U, vuosi: v } = ctx, A = U.alaviitteet;
  const arvot = { perAsukas: eur(K.perAsukas), perMin: eur(K.perMin), v };
  const rivit = [...Object.entries(TIEDOSTOT).filter(([k]) => D[k]?.lahde?.url).map(([k, f]) => [f, D[k].lahde]),
    ...D.palv.palvelut.map(p => ['palvelut.json', p.lahde]), ...lisalahteet];
  const nahty = new Set();
  el.innerHTML = `<h3>${esc(A.otsikko.replace('{v}', v))}</h3>
    <details><summary>${esc(A.maa)}</summary><div class="herogrid fn"><div class="stats">${[[nf(K.vaki / 1e6, 2) + ' milj.', U.stats[0]], [eur(K.menot * 1e6), U.stats[1]], [eur(K.alijaama * 1e6), U.stats[2]]]
      .map(([n, t]) => `<div class="stat"><b class="num">${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div><figure class="map" data-osa="kartta"></figure></div></details>
    <details><summary>${esc(U.vuosi.otsikko)}</summary><div data-osa="vuosi"></div></details>
    <details><summary>${esc(U.palvelut.otsikko)}</summary><div data-osa="tilkut"></div></details>
    <details><summary>${esc(U.laskenta.otsikko)}</summary><dl class="dl">${U.laskenta.rivit.map(r => `<dt>${esc(r.nimi)}</dt><dd>${esc(r.kaava.replace(/\{(\w+)\}/g, (_, k) => arvot[k] ?? ''))}</dd>`).join('')}</dl></details>
    <details><summary>${esc(A.huomiot)}</summary>${huomiot(ctx)}</details>
    <details><summary>${esc(U.aineistot)}</summary><table class="src"><tbody>${rivit.filter(([, l]) => l && !nahty.has(l.url) && nahty.add(l.url)).map(([f, l]) =>
      `<tr><td>${esc(f)}</td><td><a href="${url(l.url)}" rel="noopener">${esc(l.nimi)}</a>${l.paivitetty ? `<small> · ${esc(A.paivitetty)} ${esc(l.paivitetty.slice(0, 10))}</small>` : ''}</td><td>${esc(l.huomio || '')}${l.lisenssi ? ` ${esc(l.lisenssi.nimi)}` : ''}</td></tr>`).join('')}</tbody></table></details>`;
  kartta(el.querySelector('[data-osa=kartta]'), ctx);
  vuosi(el.querySelector('[data-osa=vuosi]'), ctx);
  tilkut(el.querySelector('[data-osa=tilkut]'), ctx);
}

// Huomiot aineistoista: ennakkotiedot, määritelmämuutokset, julkaisujen ero ja tarkentuneet luvut.
function huomiot(ctx) {
  const { D, U, vuosi: v } = ctx, A = U.alaviitteet, H = U.huomiot, o = [];
  Object.entries(TIEDOSTOT).forEach(([k, f]) => { const F = D[k]; if (F?.ennakko?.length) o.push(H.ennakko.replace('{f}', f).replace('{v}', F.ennakko.join(', '))); });
  const kat = new Map(); Object.values(D).forEach(F => (F?.katkokset || []).forEach(k => kat.set(k.avain, k)));
  kat.forEach(k => o.push(`${k.vuosi}: ${H.katkokset[k.avain] || k.avain}`));
  const T = tehtavat(ctx), ot = arvo(D.talous, T.vuosi, 'OTES');
  if (T.yhteensa && ot && T.yhteensa !== ot) o.push(H.julkaisuero.replace('{v}', T.vuosi).replace('{a}', NF.format(T.yhteensa)).replace('{b}', NF.format(ot)));
  const rev = Object.entries(TIEDOSTOT).flatMap(([k, f]) => (D[k]?.revisiot || []).map(r => ({ ...r, f }))).slice(-12).reverse();
  (H.yleiset || []).forEach(t => o.push(t));
  return `<ul class="huom">${o.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` + (rev.length ? `<h4>${esc(H.revisiot)}</h4><ul class="huom">${rev.map(r =>
    `<li>${esc(`${r.f} ${r.avain}: ${NF.format(r.vanha)} → ${NF.format(r.uusi)} (${r.haettu})`)}</li>`).join('')}</ul>` : `<p class="note">${esc(H.eiRevisioita)}</p>`);
}

// Vuosivalitsin: edellinen / valinta / seuraava. Ennakkovuodet merkitään tähdellä. Palauttaa { aseta(v) }.
// opts: { vuodet?: [..] (oletus ctx.vuodet), onVaihda(v) }
export function vuosivalitsin(el, ctx, opts = {}) {
  const { U } = ctx, Y = U.valitsin, vs = opts.vuodet || ctx.vuodet;
  const merkki = v => (laskeVuosi(ctx.D, v)?.ennakko ? `${v}*` : String(v));
  el.innerHTML = `<div class="ysel" role="group" aria-label="${esc(Y.otsikko)}"><span class="ylab">${esc(Y.otsikko)}</span>
    <button type="button" data-d="-1" aria-label="${esc(Y.ed)}">←</button>
    <select aria-label="${esc(Y.otsikko)}">${vs.map(v => `<option value="${v}">${esc(merkki(v))}</option>`).join('')}</select>
    <button type="button" data-d="1" aria-label="${esc(Y.seur)}">→</button></div>`;
  const sel = el.querySelector('select'), napit = el.querySelectorAll('button');
  const aseta = v => { sel.value = String(v); const i = vs.indexOf(Number(sel.value)); napit[0].disabled = i <= 0; napit[1].disabled = i >= vs.length - 1; };
  const vaihda = v => { aseta(v); opts.onVaihda && opts.onVaihda(Number(sel.value)); };
  sel.addEventListener('change', () => vaihda(Number(sel.value)));
  napit.forEach(b => b.addEventListener('click', () => { const i = vs.indexOf(Number(sel.value)) + Number(b.dataset.d); if (i >= 0 && i < vs.length) vaihda(vs[i]); }));
  aseta(ctx.vuosi);
  return { aseta };
}

// Ajassa: menot ja rahoitus vuosittain (tai yksi tehtävä) valitulla mittarilla. Valittu vuosi korostetaan; pylvästä napauttamalla vaihtuu vuosi.
// opts: { onVaihda(v) }
export function ajassa(el, ctx, opts = {}) {
  const { U, D } = ctx, A = U.ajassa;
  const tila = el._tila || (el._tila = { mittari: 'asukas', sarja: 'rahoitus' });
  if (!MITTARIT[tila.mittari]) tila.mittari = 'asukas';
  const mit = MITTARIT[tila.mittari];
  let data;
  if (tila.sarja === 'rahoitus') data = rahoitusSarja(ctx).map(r => ({ vuosi: r.vuosi, ennakko: r.ennakko, osat: [['verot', r.verot], ['muut', r.muut], ['velka', r.velka]].map(([k, m]) => [k, mit(ctx, m, r.vuosi)]) }));
  else data = vuodet(D.tehtavat).map(v => ({ vuosi: v, ennakko: onEnnakko(D.tehtavat, v), osat: [['tehtava', mit(ctx, arvo(D.tehtavat, v, tila.sarja), v)]] }));
  data = data.filter(d => d.osat.every(([, x]) => x !== null && x !== undefined));
  const max = Math.max(...data.map(d => d.osat.reduce((a, [, x]) => a + x, 0)));
  const fmt = x => tila.mittari === 'bkt' ? pros(x, 1) : tila.mittari === 'asukas' ? NF.format(Math.round(x)) + ' €' : eur(x);
  const W = 1000, H = 260, n = data.length, bw = W / n, lab0 = tila.sarja === 'rahoitus' ? A.menot : (U.tehtavat[tila.sarja]?.nimi || tila.sarja);
  const valittu = data.find(d => d.vuosi === ctx.vuosi) || data[data.length - 1];
  const yht = d => d.osat.reduce((a, [, x]) => a + x, 0);
  const iv = data.indexOf(valittu), lahi = i => { const dx = Math.abs(i - iv) * bw; return dx < 60 ? ' lahi' : dx < 110 ? ' lahi2' : ''; }; // valitun vuoden nimiö peittäisi viereisen
  // Vaaka-apuviivat: 3–5 pyöreää arvoa, jotta pylväiden korkeuden voi lukea.
  const askel = (() => { const r = max / 4, e = 10 ** Math.floor(Math.log10(r)), m = r / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e; })();
  const viivat = Array.from({ length: Math.floor(max / askel) }, (_, i) => (i + 1) * askel);
  const svg = `<svg class="tchart" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="${esc(A.otsikko)}">${viivat.map(t => { const yy = H - t / max * (H - 8); return `<g class="grid" aria-hidden="true"><line x1="0" x2="${W}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}"/><text x="2" y="${(yy - 5).toFixed(1)}">${esc(fmt(t))}</text></g>`; }).join('')}${data.map((d, i) => {
    let y = H; const x = i * bw + bw * 0.12, w = bw * 0.76;
    return `<g data-v="${d.vuosi}" tabindex="${d === valittu ? 0 : -1}" role="button" aria-label="${esc(`${d.vuosi}${d.ennakko ? '*' : ''}: ${fmt(yht(d))}`)}" class="${d.vuosi === valittu.vuosi ? 'on' : ''}${d.ennakko ? ' enn' : ''}"><title>${esc(`${d.vuosi}${d.ennakko ? '*' : ''}: ${fmt(yht(d))}`)}</title>
      <rect class="hit" x="${(i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}"/>${d.osat.map(([k, v]) => { const h = v / max * (H - 8); y -= h; return `<rect class="s-${k}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}"/>`; }).join('')}
      ${(d.vuosi % 5 === 0 || d === valittu) ? `<text class="${d.vuosi % 10 === 0 || d === valittu ? 'y10' : 'y5'}${d === valittu ? '' : lahi(i)}${i >= n - 2 ? ' loppu' : i <= 1 ? ' alku' : ''}" x="${(i >= n - 2 ? (i + 1) * bw : i <= 1 ? i * bw : i * bw + bw / 2).toFixed(1)}" y="${H + 17}">${d.vuosi}</text>` : ''}${d === valittu ? `<rect class="mark" x="${(i * bw).toFixed(1)}" y="${H + 1}" width="${bw.toFixed(1)}" height="3"/>` : ''}</g>`;
  }).join('')}</svg>
    <div class="sr"><table><caption>${esc(A.otsikko)}</caption><thead><tr><th>${esc(U.valitsin.otsikko)}</th>${data[0] ? data[0].osat.map(([k]) => `<th>${esc(A[k] || lab0)}</th>`).join('') : ''}</tr></thead>
      <tbody>${data.map(d => `<tr><td>${d.vuosi}${d.ennakko ? '*' : ''}</td>${d.osat.map(([, x]) => `<td>${esc(fmt(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const M = tila.sarja === 'rahoitus' ? D.talous : D.tehtavat, tunnus = tila.sarja === 'rahoitus' ? 'OTES' : tila.sarja;
  const mu = muutos(ctx, M, valittu.vuosi, tunnus), vaki0 = arvo(D.vaesto, valittu.vuosi - 1, 'keskivakiluku'), vaki1 = arvo(D.vaesto, valittu.vuosi, 'keskivakiluku');
  const bkt0 = arvo(D.bkt, valittu.vuosi - 1, 'bkt'), bkt1 = arvo(D.bkt, valittu.vuosi, 'bkt');
  const m = mu ? [[A.nimellinen, etumerkki(mu.nimellinen, x => pros(x, 1))], [A.reaalinen, mu.reaalinen === null ? '–' : etumerkki(mu.reaalinen, x => pros(x, 1))],
    [A.perAsukasReaali, mu.reaalinen === null || !vaki0 ? '–' : etumerkki((1 + mu.reaalinen) * vaki0 / vaki1 - 1, x => pros(x, 1))],
    [A.bktOsuus, bkt0 && bkt1 ? `${pros(mu.edellinen / bkt0, 1)} → ${pros(mu.arvo / bkt1, 1)}` : '–']] : [];
  const lab = tila.sarja === 'rahoitus' ? A.menot : (U.tehtavat[tila.sarja]?.nimi || tila.sarja);
  el.innerHTML = `<div class="thead"><h2>${esc(A.otsikko)}</h2>
      <div class="tctl"><select data-k="sarja" aria-label="${esc(A.sarja)}">${[['rahoitus', A.rahoitus], ...vuodet(D.tehtavat).length ? Object.entries(U.tehtavat).map(([k, t]) => [k, t.nimi]) : []].map(([k, t]) => `<option value="${esc(k)}"${k === tila.sarja ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <div class="mode">${Object.entries(A.mittarit).map(([k, t]) => `<button type="button" data-m="${esc(k)}" aria-pressed="${k === tila.mittari}">${esc(t.lyhyt)}</button>`).join('')}</div></div></div>
    <p class="tag">${esc(A.mittarit[tila.mittari].pitka.replace('{perus}', ctx.perusvuosi))}</p>
    ${tila.sarja === 'rahoitus' ? `<ul class="legend tleg">${[['s-verot', A.verot], ['s-muut', A.muut], ['s-velka', A.velka]].map(([c, t]) => `<li><i class="${c}"></i>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${svg}
    <div class="tval"><p><b class="num">${esc(`${valittu.vuosi}${valittu.ennakko ? '*' : ''}`)}</b> ${esc(lab)} <b class="num">${esc(fmt(yht(valittu)))}</b></p>
      ${m.length ? `<dl class="tchg"><dt>${esc(A.muutos)}</dt>${m.map(([a, b]) => `<dd><span>${esc(a)}</span><b class="num">${esc(b)}</b></dd>`).join('')}</dl>` : ''}</div>
    <p class="fine">${esc(A.selite)}</p>`;
  el.querySelector('[data-k=sarja]').addEventListener('change', e => { tila.sarja = e.target.value; sailytaFokus(() => ajassa(el, ctx, opts)); });
  el.querySelectorAll('.mode button').forEach(b => b.addEventListener('click', () => { tila.mittari = b.dataset.m; sailytaFokus(() => ajassa(el, ctx, opts)); }));
  const valitse = g => opts.onVaihda && opts.onVaihda(Number(g.dataset.v));
  const gs = [...el.querySelectorAll('svg g[data-v]')];
  gs.forEach((g, i) => {
    g.addEventListener('click', () => valitse(g));
    g.addEventListener('keydown', e => { // Enter/välilyönti valitsee, nuolet liikkuvat vuodesta toiseen
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); valitse(g); }
      const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
      if (j >= 0 && j < gs.length) { e.preventDefault(); gs[i].tabIndex = -1; gs[j].tabIndex = 0; gs[j].focus(); }
    });
  });
}
