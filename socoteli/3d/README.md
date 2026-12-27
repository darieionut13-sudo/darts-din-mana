# Personajul și hainele 3D

- `<id>.bin` – câte un fișier pentru fiecare piesă din `moda.js` (plus `body`, `t0` și `b0`, tricoul și pantalonii de bază): lungimea antetului (uint32), antetul JSON, apoi pozițiile, normalele, UV-urile, oasele și indicii. Le citește `moda3d.js`.
- `oras.bin` – mașinile, autobuzul, rața, copacii, felinarele și celelalte obiecte din orașul supereroilor, modelate în Blender pentru acest joc; clădirile și străzile sunt construite de `oras3d.js`.
- `t/` – texturile (piele, denim, tricot, imprimeuri etc.), `i/` – pictogramele, fundalurile și copertele, randate cu Blender Cycles.

Personajul este un manechin adult, mereu îmbrăcat. Hainele nu se desenează peste imaginea din cameră.

## Surse

Corpul, pielea, ochii, o parte din păr și din haine provin din MakeHuman, publicate sub CC0 1.0: Data Collection AB, Joel Palmius, Jonas Hauquier și, din pachetele comunității, Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront și wdg. Restul pieselor și texturilor sunt făcute pentru acest joc.

`three.module.min.js` este three.js 0.170.0 (licență MIT, © 2010-2024 three.js authors).
