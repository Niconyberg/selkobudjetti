// Yksikkötestit ilman verkkoa: node --test scripts/testit.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { solut, ennakkovuodet, kysely } from './hae/px.mjs';
import { pura, rivi, luku, yhteisot } from './hae/csv.mjs';

const js = { id: ['a', 'timeperiod_y'], size: [2, 2], role: { time: ['timeperiod_y'] },
  dimension: { a: { category: { index: { X: 0, Y: 1 }, label: { X: 'x', Y: 'y' } } }, timeperiod_y: { category: { index: { 2023: 0, 2024: 1 }, label: { 2023: '2023', 2024: '2024*' } } } },
  value: [1, 2, null, 4] };

test('json-stat2 → solut viimeinen muuttuja nopeimmin, tyhjät pois', () => {
  assert.deepEqual(solut(js), [[{ a: 'X', timeperiod_y: '2023' }, 1], [{ a: 'X', timeperiod_y: '2024' }, 2], [{ a: 'Y', timeperiod_y: '2024' }, 4]]);
});
test('ennakkovuodet tähdestä', () => assert.deepEqual(ennakkovuodet(js), [2024]));
test('kysely: kaikki ja valitut', () => assert.deepEqual(kysely({ a: '*', b: ['1'] }).query, [{ code: 'a', selection: { filter: 'all', values: ['*'] } }, { code: 'b', selection: { filter: 'item', values: ['1'] } }]));
test('CSV: lainausmerkit ja desimaalipilkku', () => {
  assert.deepEqual(rivi('a;"b;c";"d ""e"""', ';'), ['a', 'b;c', 'd "e"']);
  assert.equal(luku('121 402,93'), 121402.93);
});
test('merkistö: Windows-1252 tunnistetaan', () => assert.equal(pura(Buffer.from([0x4b, 0xe4, 0x72, 0x6b, 0xf6])), 'Kärkö'));
test('yhteisöt: raja ja sarakkeet otsikoista', () => {
  const t = 'Verovuosi | Skatteår;Y-tunnus | FO-nummer;Verovelvollisen nimi | Namn;Verotuskunta | Kommun;Verotettava tulo;Maksuunpannut verot yhteensä | Debiterade;Veronpalautus;Jäännösvero\n' +
    '2025;1-1;Iso Oy;091 Helsinki;100000000,00;20000000,00;0;0\n2025;2-2;Pieni Oy;837 Tampere;1000,00;200,00;0;0\n';
  assert.deepEqual(yhteisot(t, 10e6), { rivit: [{ vuosi: 2025, ytunnus: '1-1', nimi: 'Iso Oy', kunta: 'Helsinki', verot: 20000000 }], yhteensa: 2 });
});

import { yhdista, vertaa } from './hae/kirjoita.mjs';
const pohja = { kuvaus: 'k', lahde: { nimi: 'n', url: 'https://x' }, sarakkeet: ['vuosi', 'tunnus', 'arvo'] };
test('järjestys: numerot numeroina', () => assert.deepEqual([[2024, 1020000, 1], [2024, 100000, 1], [2023, 5, 1]].sort(vertaa), [[2023, 5, 1], [2024, 100000, 1], [2024, 1020000, 1]]));
test('revisiot: muuttunut ja poistunut arvo kirjataan, haettu päivittyy', () => {
  const vanha = JSON.parse(yhdista('a', null, { ...pohja, rivit: [[2023, 'X', 1], [2024, 'X', 2]] }, '2026-01-01').teksti);
  const r = yhdista('a', vanha, { ...pohja, rivit: [[2024, 'X', 3]] }, '2026-02-01');
  assert.deepEqual(r.uudet, [{ avain: '2024|X', vanha: 2, uusi: 3, haettu: '2026-02-01' }, { avain: '2023|X', vanha: 1, uusi: null, haettu: '2026-02-01' }]);
  assert.equal(JSON.parse(r.teksti).lahde.haettu, '2026-02-01');
});
test('ei muutoksia → sama teksti (ei turhaa kirjoitusta)', () => {
  const a = yhdista('a', null, { ...pohja, rivit: [[2024, 'X', 2]] }, '2026-01-01');
  const b = yhdista('a', JSON.parse(a.teksti), { ...pohja, rivit: [[2024, 'X', 2]] }, '2026-03-01');
  assert.equal(b.teksti, a.teksti);
});
