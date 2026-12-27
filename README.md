# Darts din mână

Joc de darts în browser, controlat cu mâinile prin camera web.

- **Urmărirea mâinilor:** MediaPipe Hand Landmarker (rulează local, în browser)
- **Grafică 3D:** Three.js
- **Modelul mâinii:** WebXR Input Profiles `generic-hand` (licență MIT)

## Cum se joacă
1. Ciupește (degetul mare + arătătorul) ca să iei o săgeată.
2. Ochește mișcând mâna; cercul de pe tablă arată unde ținești.
3. Aruncă: împinge repede mâna spre ecran și deschide degetele.

Camera merge doar pe o adresă `https://` (de exemplu GitHub Pages) sau pe `localhost`.

`cub.html` este prima versiune: un cub pe care îl apuci, rotești și arunci.

## Mișcare cu Bobo (`miscare/`)

Antrenament de mișcare pentru copii: camera urmărește tot corpul (MediaPipe Pose Landmarker) și numără repetările la 9 jocuri de mișcare în care copilul lovește sau prinde obiecte: Sparge baloanele, Boxerul, Broscuța ninja (se apleacă sub un buștean), Copacul cu fluturi, Fotbalistul, Toba cu genunchii, Clopoțeii, Bulgări de zăpadă și Aprinde stelele, plus trei exerciții de la ora de sport: Coarda, Grădinarul (aplecări până la vârfuri) și Sari peste pârâu (sărituri laterale). Are setări și jurnal pentru părinți. Nu înlocuiește kinetoterapeutul.

A doua serie, **Spate drept**, conține exerciții de postură și întărire folosite des la scolioza toraco-lombară juvenilă: Statuia dreaptă, Racheta, Fluturele, Pasărea și câinele, Podul și Corecția mea. Bobo verifică pe nivele dacă umerii, bazinul și trunchiul sunt drepte și cronometrează cât ține copilul poziția. Corecția mea apare abia după ce părintele setează partea indicată de kinetoterapeut. Recompensele sunt 3D, făcute cu Three.js: un trofeu cu artificii la final.

A treia serie, **Mușchi puternici**, lucrează grupele de mușchi mai puțin folosite în celelalte: Girafa (gambe), Genunchi și palmă (abdomen), Halterofilul (umeri și triceps), Avionul (umeri și spate), Gongul (fesieri și exteriorul coapselor) și Patinatorul (fandări laterale).

A patra serie, **Campionii sportului**, are jocuri inspirate din sporturi: Baschet, Înotătorul, Schiorul, Tenisul, Karate și Voleiul.

A cincea serie, **Dans**, se face pe muzică generată direct în browser: Bate palma, Robotul, Disco, Pasul lateral, Statuile muzicale și Oglinda. Când o mișcare cade pe ritm, Bobo strigă „În ritm!”. La Statuile muzicale, după ce se oprește muzica, copilul are 1 secundă (1,3 secunde pe nivelul ușor) să înghețe înainte să înceapă cronometrul.

Seria **Oglinda** are jocuri în care copiezi poza din oglindă: Oglinda (pozele de bază), Oglinda animalelor, Alfabetul corpului (litere cu tot corpul), Super-eroii, Oglinda rapidă (pe timp, tot mai repede), Oglinda cu memorie (ții minte 2–3 poze și le faci în ordine) și Bobo spune (faci poza doar dacă Bobo spune „Bobo spune”).

A șasea serie, **Jocuri în doi**, e pentru doi copii sau copil și părinte, unul lângă altul. Camera urmărește doi jucători deodată (1 albastru, 2 portocaliu). Jucătorii nu se ating: fiecare face mișcarea lui, cu obiectele lui, iar ce fac amândoi se adună într-o construcție comună. Jocurile sunt Turnul în doi (atingi cărămida de lângă tine), Podul prieteniei (brațele în T pun scânduri de pe fiecare mal), Focul de tabără (tai lemne cu mâinile sus–jos), Grădina noastră (genuflexiuni care plantează flori), Balonul cu aer cald (genunchii sus pompează) și Barca cu vâsle (vâslești dintr-o parte în alta). Un jucător nu poate lua mai mult de 2 mișcări avans (3 pe nivelul ușor), așa că terminați împreună.

În modul **Pe întrecere** (se alege în capul seriei sau din panoul pentru părinți) nu mai e limită de avans: câștigă cine termină primul partea lui, iar la final apare scorul pe toată seria.

**Nivel automat.** La primul antrenament (și apoi o dată la 30 de zile) Bobo face o scurtă calibrare: stai drept, brațele sus, genuflexiune, genunchiul sus. Exercițiile la care copilul are mișcare mai mică pornesc pe nivelul ușor. Apoi fiecare exercițiu are nivelul lui (ușor, normal, greu): după 2 reușite curate urcă un nivel (greu = cu 25% mai multe repetări), iar dacă e oprit devreme coboară. Dacă 14 secunde nu iese nicio repetare, Bobo îl face mai ușor pe loc. Seria pentru spate și exercițiile de ținut nu se schimbă singure. Din panoul pentru părinți se poate alege Automat, Ușor sau Normal, se poate reface calibrarea și se pot reseta nivelurile.

**Harta aventurii.** Fiecare 12 stele mută pe Bobo un pas pe hartă: 36 de pași prin 6 ținuturi (Pădurea fermecată, Lacul albastru, Muntele înalt, Deșertul de aur, Vulcanul, Castelul din nori). La capătul fiecărui ținut e un cufăr cu un accesoriu gratis.

**Magazinul lui Bobo.** Cu stelele adunate copilul îi cumpără lui Bobo culori, pălării (coif, șapcă, vrăjitor, coroană) și ochelari. Stelele cheltuite nu scad din totalul de pe hartă.

**Bobo 3D.** Bobo e desenat 3D (Three.js) și se animă: se leagănă, sare la fiecare repetare, dansează pe muzică și se bucură la final, cu accesoriile purtate. Se poate opri din panoul pentru părinți („Bobo 3D animat: Nu”); atunci apare Bobo desenat simplu. Dacă telefonul nu are WebGL, apare tot cel simplu.

Din bara de jos, sau din panoul pentru părinți, se pot ascunde liniile de pe corp și punctele de pe mâini și picioare.

Obiectele din joc (buștean, scândură, tobă, gong, clopoțel, baloane, mingi, măr, țintă, monedă, cristal, bulgăre) sunt modelate și randate în Blender și stau în `miscare/img/`. Dacă o imagine nu se încarcă, jocul folosește desenul simplu de rezervă.

**Aplicație instalabilă.** Mișcare cu Bobo se poate instala ca aplicație (PWA) pe calculator (Chrome, Edge), pe Android și pe iPhone/iPad (Safari → Partajează → Adaugă pe ecranul principal). Butonul „Instalează aplicația” de pe prima pagină pornește instalarea sau arată pașii. După prima deschidere, aplicația merge și fără internet, iar când e internet ia singură versiunea nouă.

## Lumea lui Bobo (`socoteli/`)

Jocuri cu calcule, magie și modă pentru copii (4–10 ani), pe același principiu: camera urmărește corpul, iar copilul răspunde cu mâinile și cu sărituri.

- **Pentru cei mici (4–5 ani):** Câte sunt?, Unde sunt mai multe?, Dă-i lui Bobo mere (culegi exact câte cere), Sari și numără, Forme și culori, Ce urmează? (șiruri), Mare sau mic?, A cui e umbra?, Numerele în ordine. Bobo spune totul cu voce și repetă întrebarea; după o greșeală numără împreună cu copilul. Numerele cresc singure: 1–3, 1–5, 1–10.
- **Pentru cei mari (6–10 ani):** Adunări, Scăderi și Înmulțiri.
- **Adunări:** Baloanele (ții mâna pe răspuns), Perechile (două numere deodată, cu ambele mâini), Săriturile broscuței (numeri înainte sărind; până la 100, o săritură înseamnă 10).
- **Scăderi:** Merele mâncate (iei din grămadă și spui câte au rămas), Broscuța dă înapoi (numeri înapoi sărind), Bulgări de zăpadă (lovești răspunsul).
- **Înmulțiri:** Coșurile cu mere (înmulțirea ca adunare repetată), Toba tablei (numeri din n în n, apoi alegi singur), Ninja înmulțirii (viteză; minutul cronometrat apare după ce copilul știe cel puțin 8 înmulțiri din nivelul lui).

- **Magie (toate vârstele):** Micul magician, un joc cu 10 magii. Bobo dă o ghicitoare, copilul face semnul din degete cu una sau ambele mâini (două degete, pumn, palmă deschisă, un deget, inel, deget mare sus, coarne de melc, aripi, acoperiș, inimă), iar ceva apare, dispare, își schimbă culoarea sau se transformă, cu praf magic și stele. După 20 de secunde apare poza semnului, iar recunoașterea devine treptat mai îngăduitoare. Folosește MediaPipe Hand Landmarker.

- **Superputeri (toate vârstele):** un oraș 3D în care toate puterile merg oricând, în aceeași scenă: împinge, mărește, micșorează, ridică în aer, zbor, salt uriaș, noapte/zi, artificii și iarnă. Școala de eroi are 10 misiuni, iar Orașul tău e joacă liberă. Eroul se vede din spate, copiază brațele copilului și poartă hainele de la Modă.
- **Modă (toate vârstele):** Garderoba (68 de piese, cu poză păstrată în album), Stilistul (3 lucruri potrivite pentru ploaie, iarnă, plajă, petrecere, sport sau stradă) și Podiumul (vino spre ecran, mergi înapoi, copiază poza). Hainele sunt purtate de un personaj care copiază mișcările copilului, nu sunt desenate peste imaginea din cameră. Albumul păstrează doar hainele și poziția personajului. La intrare alegi fata sau băiatul; fiecare are hainele lui potrivite și își păstrează ținuta.

Calculele greșite și cele lente revin mai des. La greșeală, Bobo arată rezultatul cu obiecte și cu un pas de calcul, apoi copilul încearcă din nou. Nivelul crește singur când 80% din calcule sunt știute sau poate fi ales la Pentru părinți, unde se văd și progresul, calculele la care se încurcă și timpul de răspuns. Pot fi mai mulți copii, fiecare cu progresul lui. Totul rămâne pe dispozitiv.

`calcule.js` conține logica de învățare (fără interfață), `magie.js` semnele, desenele și indiciile magiilor, `moda.js` catalogul hainelor, `moda3d.js` personajul 3D (three.js), `eroi.js` gesturile și misiunile supereroilor, `oras3d.js` orașul 3D și `3d/` modelele, texturile și imaginile randate în Blender, `joc.js` jocurile și camera. `?demo` în adresă pornește jocul fără cameră, pentru teste automate (corpul vine din `window.__lm`).
