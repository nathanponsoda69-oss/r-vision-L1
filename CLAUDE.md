# R·Vision — règles pour toute session qui modifie ce dépôt

Site statique publié par GitHub Pages depuis `main` (https://nathanponsoda69-oss.github.io/r-vision-L1/).
Toutes les données de l'étudiant vivent dans le `localStorage` du navigateur, sous des clés
`rvision_<profil>_…`, et sont synchronisées entre appareils par `en-ligne/rvision-online.js`.
Une donnée perdue l'est pour de bon : ces règles existent parce qu'un vieil onglet a déjà effacé
une collection entière (30 nov. 2026).

## 1. Ne jamais écrire un état sans fusionner
- Une page garde son état en mémoire ; un autre onglet (parfois resté ouvert depuis des jours sur une
  ANCIENNE version) peut écrire la même clé. Écrire l'état en mémoire tel quel efface ce que l'autre a gagné.
- Avant d'écrire une clé partagée : relire la valeur stockée et FUSIONNER (union des objets possédés,
  maximum des compteurs). C'est ce que font `save()`/`mergeSt()` dans `bibliotheque.html`.
- Écouter l'événement `storage` de ses propres clés et fusionner ce qu'écrivent les autres onglets.

## 2. Bibliothèque (`bibliotheque.html`)
- Un seul onglet actif par profil (Web Locks, verrou `rvision_biblio_<profil>`) ; les autres sont en lecture
  seule. Ne pas contourner `PASSIVE`, `STALE_BUILD` dans `save()` ni dans `openChest()`.
- Mise à jour détectée automatiquement (en-tête Last-Modified de la page). En plus, AUGMENTER `BUILD`
  (ex. `2026-11-30c` → `2026-12-02a`) à chaque modification : les onglets d'une version antérieure
  cessent alors d'écrire immédiatement.
- Sauvegardes de secours : `rvision_<profil>_biblio_bak` (7 jours, union). Ne jamais les vider.
- Tout nouveau champ de l'état (`ST`) doit avoir sa règle dans `mergeSt()`, sinon il disparaît à la fusion.
- Coffres offerts ponctuels : `BIB.gift(n)` dans la console de la bibliothèque (valables le jour même).

## 3. Sites de cours
- Chaque site de cours commence par le garde-fou `window.__RV_GUARD` (premier `<script>` du `<head>`,
  juste après `<meta charset>`). Un NOUVEAU site doit le recevoir : le copier depuis un site existant.
  Il empêche une écriture de faire reculer `rvision_…_insight / _activity / _time / _xp / _quiz /
  _succes / _lastvisit / _flame` (une remise à 0 ou un `removeItem` passent).
- Sites de L2 : pont « Liaison au hub L2 » en fin de page (`window.__HUB={key,pref}`), clé déclarée
  dans `COURSES_L2` de `l2.html`.

## 4. Avant de publier
- `node --check` sur chaque script modifié (extraire les `<script>` inline ; module pour la bibliothèque).
- Tester À PLUSIEURS ONGLETS dès qu'on touche au stockage : un onglet de l'ancienne version + un de la
  nouvelle, deux onglets récents en même temps, puis fermer et rouvrir. Vérifier que rien ne recule.
- Ne jamais modifier le stockage réel de l'étudiant (son Chrome) sans son accord explicite.
- Commits en français, publiés sur `main` (c'est ce qui met le site en ligne).

## 5. Accueils L1/L2 : sonde de puissance, paliers et films (déc. 2026)
- `rv-sonde.js` est le PREMIER script de `l1.html` et `l2.html` : il fixe `window.RV_TIER` (`ultra` · `haute` ·
  `legere` · `film`) avant tout téléchargement. Ordre de confiance : mesure RÉELLE des visites précédentes
  (`rv_sonde_real`, envoyée par `RV_SONDE.report` après l'intro) > test graphique (M4 = 0,73 ms, meilleur de 5 lots) > mémoire
  (Android `deviceMemory`, iPhone : génération déduite de l'écran). Choix de Max (2 déc.) : PAS de film d'office
  sur mobile ; film seulement si la 3D est impossible, si le mobile ne la supporte pas (puce/mémoire) ou après
  un plantage. Clés locales à l'appareil (jamais synchronisées) : `rv_mode2` (menu Affichage), `rv_sonde`
  (mesures, 7 j), `rv_sonde_real` (30 j), `rv_sonde_h` / `rv_boot` (plantages, garde-fou de chargement).
- Palier `ultra` = rendu d'origine, strictement identique (vérifié pixel à pixel en `?capture`). Ne rien
  alourdir sans le rattacher à `TIER`/`LIGHT` dans `l1/app.js` et le module de `l2.html`.
- Mode film : aucun contexte WebGL (moteur « muet » `rvMute`), seuls menu, profil et interface tournent.
  Vidéos dans `films/` (`l1_paysage.mp4`, `l1_portrait.mp4`, `l2_…`) + images d'attente `.webp`.
  On les tourne avec `outils/film.html` (sur un PC avec carte graphique), puis compression ffmpeg + boucle.
- Tests : `?mode=film|ultra|haute|legere` (forçage), `?sonde` (détail en console), `?fps`.
- La L2 utilise le même moteur local que la L1 (`l1/vendor/three.js`) : plus de serveur externe.

## 6. Anglais juridique L2 : le modèle des sites refaits (29 déc. 2026)
- Images et vidéos dans `l2/anglais/` : `<leçon>.mp4` + `<leçon>.jpg` (12 leçons filmées), `<affaire>.mp4/.jpg` (Cases), `af1/af2.webp` (affiches de l'accueil 3D).
- `window.RV_CUES` donne, par leçon, l'instant de la vidéo où s'arrête chaque info : une vidéo refaite = repères refaits.
- Choix de Max : une seule info à la fois, avec des flèches, à côté de la vidéo ; jamais de vidéo pilotée par le défilement ;
  pas de boutons en glace ; pas de mode récitation ; couleur dominante bleue ; vidéos à 25 vraies images par seconde (sinon ça saccade).
- Clés propres : `ang_l2_fc2` (intervalles des cartes), `ang_l2_vuc` (chapitres vus), `ang_l2_parc` (parcours), `ang_l2_flash` (date du Flash).
  Les trois premières relisent la valeur stockée avant d'écrire.
