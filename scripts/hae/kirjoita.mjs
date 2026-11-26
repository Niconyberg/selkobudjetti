// Aineistotiedoston kokoaminen: järjestys, revisiot ja muotoilu. Puhdas funktio (testattava ilman verkkoa).

// Rivien järjestys: sarakkeittain, numerot numeroina, tekstit suomen aakkosjärjestyksessä.
export const vertaa = (a, b) => { for (let i = 0; i < Math.min(a.length, b.length) - 1; i++) { const x = a[i], y = b[i]; const d = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fi'); if (d) return d; } return 0; };
const avainOsat = r => r.slice(0, -1).join('|');

// Rivit yksi per rivi, jotta muutokset näkyvät selvästi diffissä.
export function muotoile(o) {
  const { rivit, ...muut } = o;
  const alku = JSON.stringify(muut, null, 1).replace(/\n}$/, '');
  return `${alku},\n "rivit": [\n${rivit.map(r => '  ' + JSON.stringify(r)).join(',\n')}\n ]\n}\n`;
}

// Yhdistää uuden haun vanhaan tiedostoon. Muuttuneet ja poistuneet arvot kirjataan revisioiksi; `haettu` päivittyy vain, jos rivit muuttuivat.
export function yhdista(id, vanha, uusi, tanaan, enintaan = 2000) {
  const rivit = [...uusi.rivit].sort(vertaa);
  const ennen = new Map((vanha?.rivit || []).map(r => [avainOsat(r), r[r.length - 1]])), nyt = new Set(rivit.map(avainOsat)), uudet = [];
  for (const r of rivit) { const k = avainOsat(r), a = ennen.get(k), b = r[r.length - 1]; if (a !== undefined && a !== b) uudet.push({ avain: k, vanha: a, uusi: b, haettu: tanaan }); }
  for (const [k, a] of ennen) if (!nyt.has(k)) uudet.push({ avain: k, vanha: a, uusi: null, haettu: tanaan });
  const muuttui = !vanha || JSON.stringify(vanha.rivit) !== JSON.stringify(rivit);
  const { kuvaus, lahde, rivit: _, ...loput } = uusi;
  const teksti = muotoile({ id, kuvaus, lahde: { ...lahde, haettu: muuttui ? tanaan : vanha.lahde?.haettu || tanaan }, ...loput,
    revisiot: [...(vanha?.revisiot || []), ...uudet].slice(-enintaan), rivit });
  return { teksti, uudet, rivit, muuttui };
}
