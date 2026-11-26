# Menetelmä

Jokainen kohta on valinta, josta voi olla eri mieltä. Kirjattu, jotta tilastotieteilijä, taloustieteilijä tai kuka tahansa voi tarkistaa ja haastaa sen. Muutosehdotus: issue tai pull request, jossa perustelu ja lähde.

Laskenta on yhdessä paikassa: `engine/selko.js`. Data tulee `scripts/hae.mjs`-skriptillä virallisista rajapinnoista; käsin ylläpidetään vain `palvelut.json`, `ketjut.json` ja `konsernit.json`.

Valinnat on käynyt läpi neljä riippumatonta arviota (tilastotiede, julkistalous, ohjelmistotekniikka, neutraalius/tietosuoja/saavutettavuus) ennen ensimmäistä julkaisua.

## 1. Yksi laskelma, yksi taulu

**Valinta.** Jokainen tunnusluku lasketaan yhden julkaisun luvuista. Rahoitus (verot / muut tulot / velka) ja asukaskohtainen meno lasketaan kansantalouden tilinpidon taulusta 15ah (menot OTES, tulot OTRS, nettoluotonanto B9), jossa tulot − menot = B9 pätee jokaiselle vuodelle (validaattori tarkistaa). Menot tehtävittäin (COFOG, taulu 12a6) näytetään omana julkaisunaan ja sen päivityspäivällä; sitä ei skaalata vastaamaan 15ah:ta.

**Miksi.** Taulut päivittyvät eri aikaan. Esimerkki (haettu 26.11.2026): vuoden 2024 menot ovat 12a6:ssa 159 373 milj. € (päivitetty 18.12.2025) ja 15ah:ssa 159 790 milj. € (18.9.2026). Sekoittaminen tuottaisi lukuja, joita ei voi toistaa kummastakaan lähteestä. Ero näytetään sivulla huomiona.

**Vaihtoehto.** Kaikki COFOG-taulusta (tehtävät summautuvat), mutta rahoitusta ei ole siinä taulussa, ja se on 9 kuukautta jäljessä.

**Tehtävät (COFOG)** näytetään bruttomenoina asukasta kohden suoraan taulusta 12a6, eikä alijäämää jaeta tehtäville (velka ei kohdistu mihinkään tiettyyn tehtävään).

**Poikkeus.** Vuoden menot rahoituslähteittäin yhdistää Verohallinnon henkilöverot (verovuosi, maksuunpano) ja kansantalouden tilinpidon verot (suoriteperuste). Henkilöiden tuloverojen osuus lasketaan samana vuonna molemmista ja kerrotaan verojen osuudella menoista. Jos verotilasto ei vielä kata vuotta, käytetään viimeisimmän tilastovuoden osuutta ja vuosi näytetään. Tulonsaajaryhmille jaetaan vain tuloverot; muut verot (arvonlisävero, sosiaaliturvamaksut, yhteisövero) näytetään jakamattomina, koska niiden maksajia ei voi kohdistaa tulonsaajaryhmiin samoista tilastoista.

## 2. Asukasta kohden: keskiväkiluku

**Valinta.** Vuoden virrat (menot, verot) jaetaan saman vuoden keskiväkiluvulla (taulu 11s1).

**Miksi.** Virta kertyy koko vuoden; keskiväkiluku on Tilastokeskuksen omien henkeä kohden -lukujen jakaja. Vuodenvaihteen väkiluku (31.12.) on varanto, ja sitä käytetään vain kuntien vertailussa (väkiluku on tavallinen tapa ilmoittaa kunnan koko).

## 3. Menot kolmessa osassa; muunnokset veroilla rahoitetulla osalla

Vuoden menot asukasta kohden jaetaan aina kolmeen osaan, jotka näytetään erikseen: **veroilla** (verot ja veronluonteiset maksut), **muilla tuloilla** (maksut, myynti, omaisuustulot – enimmäkseen toistuvia, eivät kertaluonteisia) ja **alijäämällä** (nettoluotonotto) rahoitettu osa. 2024: 28 433 € = 20 712 € + 5 537 € + 2 185 €.

Muunnokset ("verosi vastaa N asukkaan …") käyttävät **veroilla rahoitettua osaa**: `menot × verojen osuus menoista ÷ keskiväkiluku`, alijäämävuosina sama kuin `verot ÷ keskiväkiluku`. Näin osoittaja ja nimittäjä ovat samaa lajia (veroja). Ylijäämävuosina menot jaetaan verojen ja muiden tulojen kesken tulojen suhteessa.

**Menot, eivät palvelut.** Menot ovat kaikki julkisyhteisöjen sulautetut menot: palvelut, eläkkeet, sosiaalietuudet, korot ja tuet (2024: sosiaaliturva 46 %). Siksi tekstit puhuvat "veroilla rahoitetuista julkisista menoista", ei "palveluista". Palveluja kuvaavat vain yksikkökustannuskortit.

**Alijäämä = nettoluotonotto (B9)** koko julkiselle sektorille. Työeläkelaitosten ylijäämä pienentää sitä; valtion ja kuntien oma lainanotto on suurempi.

**Työeläkelaitokset kuuluvat julkisyhteisöihin** (EKT 2010): työeläkemaksut ovat veroja ja veronluonteisia maksuja, eläkkeet menoja, eläkerahastojen tuotot muita tuloja. Tämä vaikuttaa kaikkiin osuuksiin; vaihtoehtoinen näkymä ilman sosiaaliturvarahastoja on mahdollinen laajennus.

## 4. Inflaatio ja vertailu vuosien välillä

- **Euromäärät toisen vuoden rahassa:** kuluttajahintaindeksi (11xt, 1972 = 100; vain vuosien suhde merkitsee). Valittu, koska kysymys on, mitä raha merkitsee lukijalle.
- **Rinnalla osuus BKT:sta,** joka ei tarvitse hintaindeksiä ja kertoo julkisen sektorin koon suhteessa talouteen.
- **Ei käytetty:** BKT:n tai julkisen kulutuksen deflaattoria. Ne kuvaavat volyymia, eivät lukijan ostovoimaa. Jos tarkoitus on mitata palvelujen määrää, julkisen kulutuksen volyymi olisi oikea mittari; se on tuleva laajennus.
- **Reaalinen muutos asukasta kohden** = (1 + reaalimuutos) × keskiväkiluku(v−1) ÷ keskiväkiluku(v) − 1.

## 5. Palvelujen yksikkökustannukset muille vuosille

Lähteistetty hinta on omalta vuodeltaan (`palvelut.json` → `vuosi`). Muille vuosille se muunnetaan kuntatalouden peruspalvelujen hintaindeksillä (KUPHI, 11m7; palkkapainotteinen, kuvaa palvelujen hintakehitystä paremmin kuin KHI) tai rahaetuuksissa kuluttajahintaindeksillä, ja kortti merkitään arvioksi. Oletus: reaalinen yksikkökustannus pysyy samana. KUPHI kuvaa kuntataloutta; vuodesta 2023 sote-palvelut tuottavat hyvinvointialueet, joille ei ole vastaavaa julkaistua hintaindeksiä. KUPHI alkaa 2015; sitä aiemmille vuosille palvelukortteja ei näytetä. Keskieläkettä ei muunneta (`indeksi: null`): se kasvaa myös ikäluokkien vaihtuessa, joten indeksillä saatu luku ei olisi kyseisen vuoden keskieläke. Poliisin, pelastuksen, oikeuslaitoksen ja vankiloiden (G03) sekä puolustuksen (G02) tuntihinta lasketaan valitun vuoden COFOG-menoista ja vuoden todellisista tunneista (karkausvuosi 8 784 h). Kortit ovat yksikköhinnan mukaisessa järjestyksessä.

## 6. Tulonsaajaryhmät

- **Kymmenykset** Verohallinnon tilastosta (veronalaiset tulot, koko maa). Ryhmät jakavat ne, joilla on veronalaisia tuloja; tulottomat erikseen.
- **Tuloverot** = valtion ja kunnan tulovero, sairausvakuutusmaksut ja Yle-vero (Verohallinnon erä "Tuloverot yhteensä" miinus kirkollisvero). Kirkollisvero vähennetään, koska seurakunnat eivät kuulu julkisyhteisöihin (kansantalouden tilinpidossa julkisyhteisöjen kirkollisverotulo on 0 €), joten se ei rahoita julkisia menoja. Ei arvonlisäveroa, työntekijän eläke- ja työttömyysvakuutusmaksuja eikä työnantajamaksuja.
- **Laskelma vertaa tuloveroja kaikkiin menoihin**, joita rahoitetaan myös muilla veroilla ja maksuilla. Luku kertoo, montaako keskimääräistä asukasmenoa veroerä vastaa, ei sitä, kuka menot kokonaisuudessaan rahoittaa.
- **Ylin 1 % ja 0,1 % tulonsaajista** ilman interpolointia: valitaan virallinen tuloluokkaraja, jonka yläpuolella olevien osuus on lähimpänä tavoitetta, ja näytetään todellinen osuus (esim. 2024: tulot ≥ 150 000 € = 1,0 %). Perusjoukko on henkilöt, joilla on veronalaisia tuloja (myös alaikäiset ja eläkeläiset) – ei Tilastokeskuksen kotitalouksien ekvivalentteihin tuloihin perustuva ylin 1 %. Interpolointi luokan sisällä olisi arvio, jota lähde ei julkaise.
- **Henkilöitä on enemmän kuin asukkaita:** verotilastossa ovat myös vuoden aikana kuolleet, muuttaneet ja rajoitetusti verovelvolliset.
- **Lakisääteinen maksaja, ei veronkantaja.** Maksajittain näytetään se, joka veron maksaa. Esimerkiksi yhteisöveron lopullisesti kantavat osin omistajat, työntekijät ja asiakkaat.

## 7. Yritykset

Verohallinnon avoin data on oikeudellisen yksikön tasolla, ei konsernin. Mukana ovat yhteisöt, joiden maksuunpannut tuloverot (yhteisövero) olivat vähintään 10 milj. €. Kaikki yhtiöt käsitellään samoin: jokaisella on avoimen datan vuodet syvätietoina ja jakolinkki. Konsernisummat ovat mediassa julkaistuja koonteja (`konsernit.json`), eivät Verohallinnon lukuja, ja ne pidetään erillään.

**Sijoitusyhtiöt.** Lista on Verohallinnon julkinen tieto sellaisenaan, ja Verohallinto julkaisee sen itse avoimena datana. Mukana voi olla yhden henkilön tai perheen sijoitusyhtiöitä, joiden vero kuvaa käytännössä omistajan pääomatuloa. Moottori ei nimeä omistajia eikä yhdistä yhtiöitä henkilöihin. Toimialarajaus on mahdollinen (`poisToimialat` tiedostossa `scripts/hae/yhteisot.json`), mutta yritysrekisterin päätoimiala ei tunnista sijoitusyhtiöitä luotettavasti, joten sitä ei käytetä. Poistopyynnöt käsitellään CONTRIBUTING.md:n ohjeen mukaan.

Yhtiön ja nimetyn henkilön (perustaja, omistaja) yhdistäminen on toimituksellinen valinta, joka kuuluu tarinoihin, ei tähän moottoriin. Moottorin `ketjut.json` sisältää vain yhtiötason tietoja.

Syvätiedoissa avoimen datan vuodet korvaavat mediakoonnin jaksot, jotka osuvat samoille vuosille. Henkilövuodet lasketaan kunkin jakson omien vuosien menoilla (useamman vuoden jaksossa niiden keskiarvo); jos osa vuosista on sarjan ulkopuolella, luku merkitään ~-merkillä arvioksi.

## 8. Ennakkotiedot, määritelmämuutokset ja tarkentuminen

- **Ennakkotieto:** Tilastokeskus merkitsee ne tähdellä; ne näytetään tähdellä myös täällä (valitsin, kaavio, huomiot).
- **Määritelmämuutokset** kirjataan aineistoon (`katkokset`) ja näytetään huomioissa. 2023 hyvinvointialueuudistus siirsi palveluja kunnilta hyvinvointialueille: koko julkisen sektorin (S13) sulautetut luvut eivät katkea, alasektorien luvut katkeavat. Selkobudjetti käyttää vain S13-lukuja.
- **Tarkentuneet luvut:** jokainen haku vertaa uusia arvoja edellisiin ja kirjaa muutokset `revisiot`-listaan (näkyy sivulla). Tiedostoa ei kirjoiteta, jos mikään ei muuttunut.

## Lisenssit

Tilastokeskuksen ja Verohallinnon avoin data: CC BY 4.0. Lähde näytetään jokaisen luvun yhteydessä (Aineistot-osio). Koodi: MIT.
