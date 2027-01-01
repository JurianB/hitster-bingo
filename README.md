# Hitster Live (woonkamerspel)

Start (vereist Node.js): dubbelklik `start.bat` (Windows) of `start.command` (macOS, eerst eenmalig `chmod +x start.command`). Op elk platform werkt ook `npm run play` (opent de browser) of `node server.js`.
De tv-pagina opent vanzelf op http://localhost:3000/ — zet die op de tv (F = volledig scherm).
Telefoons scannen de QR-code (zelfde wifi) en spelen mee. Geen `npm install` nodig.

Spelverloop
- Tv: lobby met QR en wie er al binnen is. Start met spatie/Enter, de knop, of Start/A op een controller.
- Om de beurt draait een speler aan het rad via de telefoon (knop ingedrukt houden = harder draaien).
- Telefoon: kies een vakje van de gedraaide kleur en vul je antwoord in
  (titel/artiest met typefoutentolerantie, jaartal, decennium of jaar ± 3).
- Als iedereen heeft geantwoord onthult de tv automatisch (uit te zetten). Goede antwoorden worden ✓ op de kaart.
- Vijf op een rij = BINGO. "Nieuw spel" geeft iedereen een nieuwe kaart zonder opnieuw te joinen.

Tv-sneltoetsen: Spatie draaien · Enter onthullen · P pauze · R opnieuw · J QR tonen · F volledig scherm.
Telefoon weg of herstart? Gewoon de pagina weer openen: je krijgt je kaart terug.
Werkt joinen niet? Sta Node.js toe in Windows Firewall (privénetwerk) en gebruik een van de andere adressen onder de QR.


Op de telefoon draai je het rad door eroverheen te swipen (hoe harder, hoe harder het draait). De tv-weergave past zich aan: rad groot tijdens het draaien, spelers groot tijdens het antwoorden, en een fullscreen onthulling zodra iedereen heeft geantwoord. Werkt op breedbeeld-, tablet- en staande schermen.

**Roomcode / op afstand spelen:** de tv toont naast de QR-code een roomcode van 4 letters. Telefoons op hetzelfde wifi scannen de QR-code (de code zit erin). Spelers op een andere plek gaan naar het adres van de server (bijv. je Render-URL + `/play`) en vullen de code in. Vaste code instellen kan met de omgevingsvariabele `ROOM_CODE`. Voor spelen op afstand moet de server online staan (zie `render.yaml`).

## Spelen op afstand
Bij het joinen kiezen spelers **📺 Zelfde kamer** of **🌐 Op afstand**. Spelers op afstand horen de 30-seconden-preview synchroon op hun eigen toestel (de tv stuurt URL + positie, de telefoon corrigeert op basis van gemeten ping en drift > 0,35 s) en krijgen na de onthulling een songkaartje. Ze gebruiken dezelfde roomcode en dezelfde site-URL. De tv moet wel in beeld/geluid staan voor de ronde-flow; de 🔊-knop in de telefoon dempt de muziek. Op iOS moet de speler één keer tikken om geluid toe te staan.

## Meerdere kamers
Elke tv die verbindt krijgt een eigen kamer met eigen roomcode; spelers komen alleen in de kamer van hun code. `TV_KEY` beschermt alleen de tv-pagina. Een tv onthoudt zijn code (ook na herladen of serverherstart). Open `/tv?key=...&room=NEW` voor een nieuwe kamer, of `&room=ABCD` voor een vaste code. Gebruik voor twee tv's wel aparte apparaten of browserprofielen: het spelverloop wordt per browser opgeslagen. Lege kamers worden na 6 uur opgeruimd.

## Rad, bingo's en volle kaart
- **Rad samenstellen:** in de lobby vink je categorieën aan of uit (standaard alles). De kaarten bevatten alleen de gekozen categorieën en het rad verdeelt de schijf gelijk (4 categorieën = 25% per stuk).
- **Slim rad:** heeft niemand meer een open vakje van een categorie, dan verdwijnt die met een animatie van het rad (ook op de telefoons). Heeft één speler alle vakjes van de getrokken categorie al, dan doet die speler die ronde niet mee en hoeven de anderen niet op hem te wachten.
- **Countdown:** na afloop van de preview krijgt iedereen 5 seconden, fullscreen met een hartslag-geluid in de maat van de cijfers (op de tv; spelers op afstand horen het ook).
- **Meerdere bingo's:** elke extra rij geeft een nieuwe fullscreen melding ("voor de tweede keer bingo"). Een volle kaart krijgt een eigen, extra feestelijke melding.

## Prestaties (tv-box)
De tv-pagina meet de framerate en schakelt bij trage browsers (bv. Formuler) automatisch een lite-modus in (geen blur/glow/gradiënt-animaties, minder confetti). Forceren met `/tv?key=...&lite=1`, uitzetten met `&lite=0` (de keuze wordt onthouden).

## Nieuw spel werkt niet / oude stand blijft staan
Het spelverloop (o.a. het rondenummer) wordt per browser opgeslagen, niet per `TV_KEY`. "Nieuw spel" gebruikt een eigen bevestigingsvenster (werkt met afstandsbediening: pijltjes + OK, Terug = annuleren). Blijft een browser toch een oude stand tonen, open dan één keer `/tv?key=...&reset=1`.

## Update december 2026
- **Nummerlijst:** nieuwe standaardlijst (452 nummers, vooral 2000–2020, plus bekende klassiekers, Nederlandstalig en "billenmuziek"). Een eerder opgeslagen lijst wordt één keer vervangen; daarna kun je hem weer zelf aanpassen onder *Nummers*.
- **Avatar/selfie:** spelers kiezen bij het joinen een avatar of maken een selfie (wordt verkleind tot 112 px en alleen naar de tv gestuurd).
- **Antwoord-popup** op de telefoon, **vorige antwoorden** op de tv tijdens het draaien, **kaart van de winnaar** bij bingo, **online/offline-meldingen**, fullscreen **kleur compleet**.
- `public/tv.html` en `public/play.html` zijn nu de bron; de map `build/` is vervallen.

## Tv-scherm v3 (december 2026)
Tijdens het spel zijn er twee schermvullende pagina's: het rad (met wie er aan de beurt is en de antwoorden van de vorige ronde) en de ronde (kleur, opdracht en uitleg bovenaan, daaronder de kaarten van alle spelers). Daartussen schuift het beeld. De knoppen zitten in het menu: ☰ rechtsboven of toets **M**. Sneltoetsen (spatie, enter, P, R, J, F) werken nog steeds. De muziek speelt door als er al aan het rad wordt gedraaid; het geratel is dan zachter.

## Tv-scherm v4 (december 2026)
- **Animaties:** alle animaties draaien via transform/opacity en `requestAnimationFrame` (bedoeld voor 60 fps); trage kastjes schakelen naar lite.
- **Vaste volgorde na een ronde:** eerst de onthulling (goed/fout, met **alle** spelers: ook wie niet mee kon doen of offline was), dan eventuele bingo's, dan een lijngrafiek van de goede antwoorden per beurt (ook op de telefoons), en pas daarna verdwijnt eventueel een stuk van het rad. Spatie/klik slaat een stap over.
- **Rad-scherm rechts:** vorige ronde (hoes, titel, artiest, jaar, wie goed/fout had), stand, wie in vorm is, en weetjes.
- **Avatars:** 🔥-ring en teller bij een reeks goed, ❄️-ring bij een reeks fout. Vakjes die je nog 1 nodig hebt voor bingo krijgen een ★; tegels van spelers die voor bingo spelen lichten goud op.
- **Offline:** telefoons sturen elke 2 s een signaal; stopt dat (of gaat het scherm uit), dan staat de speler binnen ~5 s als offline.
- **Geluid:** blijft het stil terwijl er iets zou moeten spelen, dan probeert de tv (en de medley) het automatisch opnieuw.

## Songtekst-quiz (nieuwe spelvorm, december 2026)
Open `/tekst` (of kies *Songtekst-quiz* in de lobby of het menu van de bingo/medley; telefoons schakelen vanzelf mee). De tv speelt een stukje van een bekend nummer, dan stopt de muziek en verschijnt een zin uit de songtekst met het laatste woord als gat. Spelers typen het woord op hun telefoon: 10 punten, +5 voor de snelste, weet niemand het dan verschijnen langzaam letters, 3 pogingen. Eén letter verschil telt als goed. Zie hieronder voor hoe de muziek precies vóór het woord stopt.

### Songtekst-quiz: meelezen en stoppen vóór het woord (januari 2027)
- De tv speelt de **volledige opname via een (onzichtbare) YouTube-speler** en toont de tekst **zoals een meeleesscherm**: de regel die nu gezongen wordt groot, een paar vorige regels vaag erboven, nooit wat er nog komt. Er is geen YouTube-sleutel nodig.
- De muziek stopt **vlak vóór een leuk woord** (lang woord, liefst het rijmwoord, nooit een woord dat al in beeld stond of in de titel zit). De regel staat er dan tot aan het gat; spelers vullen het woord in. Bij de onthulling wordt de regel nog eens gespeeld, nu mét het woord.
- Per nummer staan in `public/tekst.html` een YouTube-id en een lrclib-id (`Artiest|Titel|video|tekst`), vooraf gekoppeld op gelijke duur zodat de tijden kloppen. Ongeveer de helft heeft tijden **per woord** (dan stopt de muziek ~0,1 s vóór het woord); de rest heeft tijden per regel en wordt geschat (stopt iets eerder, de overige woorden van de regel staan dan al in beeld).
- De muziek stopt ruim op tijd: met tijden per woord 0,4 s vóór het woord; met alleen regeltijden vóórdat de regel begint (de paar woorden vóór het gat staan dan al in beeld). Hoor je nog steeds een stukje van het woord, verhoog dan `SYNC_OFFSET` bovenin het script (bijv. `0.3`).
- **Spel vooraf klaarzetten:** zodra de lobby open staat zet de tv alle nummers klaar en **test elke video even stil** (speelt hij echt, op de goede plek?). Video's die niet afspelen worden een week overgeslagen en vervangen door een ander nummer. Na *Start* verschijnt een voortgangsscherm tot alles klaarstaat (na ruim een minuut begint hij met wat er is). Houdt de browser het automatisch afspelen tegen, dan vraagt de tv om één klik in plaats van het nummer over te slaan.
- **Karaoke:** in de regel die nu gezongen wordt licht het woord op dat op dat moment klinkt (precies bij nummers met tijden per woord, geschat bij de rest).
- **Letters als hint:** het woord staat als vakjes in beeld (je ziet meteen hoeveel letters, en dat het om één woord gaat). Na ~10 s (of 45% van de bedenktijd) verschijnt de eerste letter, daarna langzaam steeds meer, tot ongeveer 60%. Punten: 10 zonder hulp, daarna 7, 6, 5 … (minimaal 3); +5 voor de snelste. Ook op de telefoon.
- Het volgende nummer start vanzelf (er hoefde soms op P gedrukt te worden: het uitfaden van het vorige nummer pauzeerde het nieuwe). Staat de muziek toch onverwacht stil, dan start de tv hem na 1,5 s zelf weer.
- De koppeling video ↔ songtekst is streng: het tekst-record moet van dezelfde artiest zijn, liefst de albumversie (YouTube "Topic"-kanaal), en bij videoclips moeten meerdere tekst-records het over de timing eens zijn.
- Animaties: regels schuiven mee zoals een meeleesscherm, een STOP-stempel als de muziek stopt, aftellen dat oploopt in de laatste seconden, de hint die invalt, het woord dat letter voor letter verschijnt en een stand die meeschuift.
- Geen id, video niet af te spelen of YouTube geblokkeerd: dan valt dat nummer terug op het iTunes-fragment (stopt niet precies).
- Spelers **op afstand** horen in YouTube-rondes het iTunes-fragment van het nummer, niet synchroon met de tekst.


## Thema "Avondstudio" en vaste layout (december 2026)
- Eén gedeeld thema (`public/theme.css`) voor bingo, medley, songtekst-quiz en telefoon: inktblauw met koraal/amber, geen bewegende achtergrond.
- Tv-layout in vaste vakken: niets verspringt en er hoeft nooit gescrold te worden. Past iets niet, dan worden hele regels weggelaten in plaats van half afgesneden.
- **Nieuw spel bij opstarten:** is het spel meer dan een uur geleden gestart, dan begint de tv bij het openen altijd in de lobby (ook met `?key=...`), tenzij er de laatste 10 minuten nog gespeeld werd (per ongeluk herladen). Blijft de pagina open staan, dan gebeurt hetzelfde zodra het spel ouder is dan een uur en 10 minuten stil ligt.

## Medley-quiz (nieuwe spelvorm, december 2026)
Open `/medley` (of in de bingo-lobby / het menu: **🎹 Medley-quiz**). De medley-tv neemt dezelfde kamer en roomcode over: telefoons schakelen vanzelf mee, en met **🎡 Terug naar Bingo** weer terug.
- De tv speelt per ronde een **medley**: 3–5 fragmenten (15/20/25 s, standaard 25 s, met overloop) van echte meezingers **zonder zang**, rond een **thema**. De thema's zijn gebaseerd op de Top 2000: **genre en taal** (Nederlandstalig, Rock, Pop, Disco en dance, Soul en Motown, Ballads en slows), **decennium** (jaren 60 t/m na 2010) en af en toe een **verborgen woordthema** (Het weer, Vuur, Getallen, …). De antwoordopties komen uit dezelfde soort (genre bij genre, decennium bij decennium). De tv onthoudt welke nummers en thema's al gespeeld zijn en kiest eerst wat het langst niet geweest is. Duur en aantallen zijn ook tijdens het spel aan te passen via ☰ → ⚙️ Instellingen.
- Muziek: de tv zoekt bij iTunes eerst een **karaoke- of officiële instrumentale versie** (die klinkt bijna als het origineel), vrije bewerkingen (jazz, slaapliedjes, strijkers) alleen als er niets beters is. Versies met zang (backing vocals, covers, sing-along) worden overgeslagen; heeft een nummer geen versie zonder zang, dan valt het af. Zoeken gaat rustig (iTunes staat ~20 zoekvragen per minuut toe) en de eerste medley wordt al in de lobby klaargezet. Binnen de 30 s preview (door Apple gekozen, meestal rond het refrein) start het fragment op het luidste, meest herkenbare stuk. Gevonden nummers worden onthouden.
- Telefoon: typ de titels die je herkent (**10 punten**, **+5** als eerste, max. 8 foute pogingen per medley). Daarna kies je het thema uit 4 opties (**+10**). Bij een goed antwoord klinkt een *pling* (op de tv en je telefoon). Na elke medley volgt de onthulling met tussenstand: tik op **✋ Klaar** en zodra iedereen klaar is begint de volgende medley meteen (anders na 26 s). Na de laatste medley volgt een podium.
- **🎧 Terugluisteren**: na elke medley klik je in de onthulling op een nummer (of toets **L**, of de lijst op je telefoon) om het terug te horen; de tv gaat dan niet halverwege door. Op het eindscherm (tv-knop of de lijst op je telefoon) speel je elke medley of elk los nummer nog eens af, nu mét titel en artiest. Spelers op afstand horen mee.
- Instellingen in de lobby: aantal medleys, nummers per medley, fragmentduur. Thema's bewerk je onder **🗂 Thema's** (`# Thema` en daaronder `Artiest | Titel`).
- **Spel vooraf klaarzetten:** al in de lobby stelt de tv alle medleys samen en test elk fragment (laadt het echt?). Na *Start* verschijnt een voortgangsscherm tot alle medleys klaarstaan; na anderhalve minuut begint hij met wat er is en zet de rest tijdens het spel klaar. De eerste keer duurt dat even (iTunes staat maar ~20 zoekvragen per minuut toe); gevonden nummers worden onthouden.
- Tv-toetsen: spatie = start/doorgaan/volgende, P = pauze, N = volgend fragment, J = QR, M = menu, F = volledig scherm.

## Profiel op de telefoon
Tik op je naam (bingo of medley) voor: naam wijzigen, avatar/selfie, **🛋️ in de woonkamer** of **🌐 op afstand** (dan wordt de muziek naar je telefoon gestreamd), geluid, trillen, je eigen statistieken en **🚪 spel verlaten**.

## Statistieken (bingo)
De tv houdt per speler bij: goed/fout, huidige en beste reeks, **on fire** (3× snel goed op rij, binnen 15 s), snelste en gemiddelde antwoordtijd, vaakst snelste vinger, jaartal precies goed, per categorie, en "bijna bingo". Na elke onthulling verschijnen de opvallendste feitjes op de tv (en die over jou op je telefoon); op de spelerstegels staan 🔥 en ×reeks. **📊 Statistieken** in het menu (toets **S**) toont prijzen (Langste reeks, Snelste antwoord, Jaartallenkoning, Pechvogel …) en een tabel.
