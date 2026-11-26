// Tarinapohja: oma lista verosummia Selkobudjetti-moottorin päällä.
// Muokkaa data/tarina.json (tekstit + pysähdykset). Lukuja ei lasketa täällä – moottori laskee valitun vuoden menoilla.
const ENGINE = window.ENGINE;
const { luo, vuodeksi } = await import(`${ENGINE}/engine/selko.js`);
const ui = await import(`${ENGINE}/engine/ui.js`);

const $ = id => document.getElementById(id);
const [pohja, T] = await Promise.all([luo(ENGINE), fetch('data/tarina.json').then(r => r.json())]);
const P = [...T.pysahdykset].sort((a, b) => a.verot - b.verot);
// Jos tarinan summat ovat tietyltä vuodelta, aseta T.vuosi – muunnokset tehdään silloin sen vuoden menoilla.
let ctx = vuodeksi(pohja, T.vuosi ?? pohja.vuosi), i = P.length - 1;

const nayta = () => ui.vaikutus($('nakyma'), { nimi: P[i].nimi, ala: P[i].ala, verot: P[i].verot }, ctx);
function rakenna() {
  ui.jakauma($('liuku'), P, ctx, { valittu: i, onValitse: k => { i = k; nayta(); } });
  ui.vuosivalitsin($('valitsin'), ctx, { onVaihda: v => { ctx = vuodeksi(pohja, v); ui.sailytaFokus(rakenna); } });
  nayta();
  ui.alaviitteet($('alaviitteet'), ctx, [['tarina.json', T.lahde]]);
}

ui.tekstit(T.tekstit);
document.title = T.tekstit.otsikko;
$('moottori').href = ENGINE;
rakenna();
