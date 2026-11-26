// Verohallinnon yhteisöluettelon (CSV) jäsennys. Vain Noden vakiokirjasto.

// Tunnistaa merkistön: UTF-8 jos tavut ovat kelvollista UTF-8:aa, muuten Windows-1252.
export function pura(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
  catch { return new TextDecoder('windows-1252').decode(buf); }
}

// Jakaa CSV-rivin, tukee lainausmerkkejä ja kahdennettuja lainausmerkkejä.
export function rivi(s, erotin) {
  const out = []; let kentta = '', lainaus = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (lainaus) { if (c === '"') { if (s[i + 1] === '"') { kentta += '"'; i++; } else lainaus = false; } else kentta += c; }
    else if (c === '"') lainaus = true;
    else if (c === erotin) { out.push(kentta); kentta = ''; }
    else kentta += c;
  }
  out.push(kentta);
  return out.map(x => x.trim());
}

export const luku = s => { const v = parseFloat(String(s ?? '').replace(/\s| /g, '').replace(',', '.')); return Number.isFinite(v) ? v : 0; };

// Palauttaa [{ vuosi, ytunnus, nimi, kunta, verot }] riveistä, joiden maksuunpannut verot ≥ raja.
// Sarakkeet tunnistetaan otsikoista, koska niiden järjestys ja nimet vaihtelevat vuosittain.
export function yhteisot(teksti, raja) {
  const rivit = teksti.split(/\r?\n/).filter(r => r.trim());
  const erotin = (rivit[0].match(/;/g) || []).length >= (rivit[0].match(/,/g) || []).length ? ';' : ',';
  const otsikot = rivit[0].split(erotin).map(s => s.replace(/"/g, '').trim().toLowerCase());
  const sarake = re => { const i = otsikot.findIndex(o => re.test(o)); if (i < 0) throw new Error(`sarake puuttuu: ${re} (${otsikot.join(' | ')})`); return i; };
  const s = { vuosi: sarake(/verovuosi/), yt: sarake(/y-tunnus/), nimi: sarake(/nimi/), kunta: sarake(/kunta/), verot: sarake(/maksuunpan/) };
  const out = [];
  for (let i = 1; i < rivit.length; i++) {
    const k = rivi(rivit[i], erotin), verot = luku(k[s.verot]);
    if (verot >= raja) out.push({ vuosi: Number(k[s.vuosi]), ytunnus: k[s.yt], nimi: k[s.nimi], kunta: k[s.kunta].replace(/^\d+\s+/, ''), verot: Math.round(verot) });
  }
  return { rivit: out, yhteensa: rivit.length - 1 };
}
