# Révision DCG

Application de révision pour 6 UE du DCG (2, 4, 6, 7, 10 et 11), **pensée d'abord pour le téléphone**. Elle suit le
**programme réformé** (arrêté du 4 août 2025, première session d'examen en 2027), chapitre par chapitre.

Site statique en HTML, CSS et JavaScript natif : ni compte, ni installation, ni dépendance, ni étape de compilation. La progression
reste dans le navigateur (`localStorage`). Une fois ouverte, l'application fonctionne hors ligne.

Adresse : <https://prixou.github.io/revision/> (GitHub Pages : le site se met à jour à chaque envoi sur la branche `claude/determined-ride-1me12p`). Sur le téléphone, « Ajouter à l'écran d'accueil ».

<!-- stats:start -->
| UE | Matière | Chapitres | Cours | Fiches | Flashcards | QCM | Exercices | Cas | Sujets blancs | Synthèses | Lexique |
|----|---------|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | Droit des affaires | 22 | 22 | 107 | 460 | 127 | 6 | 10 | 3 | 9 | 79 |
| 4 | Droit fiscal | 26 | 26 | 85 | 434 | 146 | 23 | 10 | 3 | 10 | 80 |
| 6 | Finance d'entreprise | 24 | 24 | 86 | 423 | 139 | 32 | 7 | 3 | 10 | 80 |
| 7 | Management des organisations | 23 | 23 | 110 | 505 | 149 | 0 | 18 | 3 | 12 | 79 |
| 10 | Comptabilité approfondie | 28 | 28 | 88 | 498 | 173 | 26 | 6 | 3 | 7 | 69 |
| 11 | Contrôle de gestion | 26 | 26 | 96 | 418 | 155 | 38 | 10 | 3 | 10 | 80 |
| | **Total** | **149** | **149** | **572** | **2738** | **889** | **125** | **61** | **18** | **58** | **467** |

Types de flashcards : 1844 questions, 316 à trous, 316 calculs, 117 écritures et méthodes, 145 formules.
<!-- stats:end -->

## Ce que fait l'application

- **Ma séance** : la liste du jour, dans l'ordre où la faire. Elle vient d'un plan calé sur les dates officielles des épreuves, en trois
  phases (apprentissage, consolidation, dernière ligne droite). Le plan se recalcule chaque jour : un retard est réparti tout seul.
- **Cours** : un cours rédigé par chapitre du programme, avec ce qu'il faut retenir, les pièges, les cartes, les QCM et les exercices liés.
  Chaque cours s'écoute aussi, lu par une voix naturelle enregistrée : vitesse, retour de 15 secondes, passage lu mis en évidence, enchaînement
  des cours, commandes sur l'écran verrouillé. Les cours d'une UE se téléchargent pour être écoutés sans réseau.
- **L'essentiel** : les points à retenir et les erreurs fréquentes de tous les chapitres d'une UE, à écouter d'une traite (un quart d'heure
  environ), à relire ou à imprimer.
- **Sur papier** : un sujet blanc s'imprime en entier, sans le corrigé, pour s'entraîner dans les conditions de l'épreuve. Les cours, les cas et
  les synthèses s'impriment aussi (ou s'enregistrent en PDF).
- **Cartes** à répétition espacée (algorithme FSRS-5) : chaque carte revient juste avant l'oubli.
- **S'entraîner** : QCM, exercices chiffrés à valeurs changeantes corrigés pas à pas, cas pratiques, sujets blancs chronométrés avec barème.
- **Suivi** : indice de préparation par UE, courbes, points faibles, calendrier d'activité.
- **Carnet** : tes notes et tes erreurs, écrites sous un cours, un cas ou un sujet, puis regroupées par UE pour la relecture finale.
- **Ressources** : synthèses, formulaire, lexique, recherche, format des épreuves, tri des anciennes annales, textes officiels.
- **Pastille 📅** : toute règle qui dépend d'une année ou d'un texte affiche sa date.

## Organisation du code

```
index.html, sw.js, manifest.webmanifest   enveloppe de l'application (service worker : cache d'abord, une version complète à la fois)
css/style.css                             styles, mobile d'abord, thème clair et sombre
js/main.js                                démarrage : chargement du contenu, routes, clavier
js/config.js                              constantes et réglages par défaut
js/core/                                  logique pure, sans DOM, testée
  catalog  contenu indexé par UE et par chapitre        fsrs, srs   mémoire et file de révision
  plan     plan jusqu'aux épreuves                       session     séance du jour, conseils
  mastery  maîtrise et indice de préparation             journal     activité par jour
  quiz, mock  QCM et sujets blancs                       store       état, migrations, sauvegarde
  memos    carnet personnel                              speech      cours rendu prononçable et découpé
js/gen/                                   exercices chiffrés : un générateur par type de calcul
  rates.js                                TOUS les taux et barèmes fiscaux utilisés par les exercices
js/ui/                                    briques d'interface : dom (h), composants, graphiques, routeur, notes, lecteur vocal, mises à jour
js/views/                                 une vue par écran
data/                                     tout le contenu, en JSON
audio/                                    cours enregistrés (WebM / Opus), listés dans data/audio.json
tools/                                    outils Node, sans dépendance
tests/                                    tests unitaires (node --test) et parcours complet dans un navigateur (tests/e2e)
```

Principes : `js/core` ne touche jamais à la page ; une vue est une fonction `view(ctx, params)` ; tout nœud se crée avec `h()`, donc aucun
texte n'est injecté en HTML ; toute la typographie française passe par `typo()`.

## Le contenu (`data/`)

```
meta.json           UE, noms courts, date de vérification
programme.json      chapitres officiels : compétences, notions, limites
epreuves.json       date, horaire, format, conseils du jury, tri des annales
links.json          textes officiels et sites utiles
ue<N>/lessons.json  cours              { id, ue, ch, minutes, blocks[], retenir[], pieges[], d? }
ue<N>/notes.json    fiches             { id, ue, ch, q, a, d? }
ue<N>/cards.json    flashcards         { id, ue, ch ou n, q, a, kind?, d? }      kind : calc, ecr, formule, cloze (texte à trous dans t)
ue<N>/qcm.json      QCM                { id, ue, ch, q, choices[], answer, expl, d? }
ue<N>/cases.json    cas pratiques      { id, ue, ch, chs?, level 1-3, minutes, title, theme, enonce, tables?, questions[{ q, a, points, bareme[]? }], conseil }
ue<N>/exams.json    sujets blancs      { id, ue, title, minutes, intro?, conseil?, dossiers[{ title, enonce, questions[{ q, points, ch, a, bareme[] }] }] }
ue<N>/synth.json    synthèses          { id, ue, ch?, title, summary, sections[{ h, items[] }], tables?, notes? }
ue<N>/glossary.json lexique            { id, ue, term, def, d?, n? }
manifest.json       généré par tools/build.js : fichiers à charger et version (reportée aussi dans sw.js)
```

- **Un identifiant ne change jamais et n'est jamais réutilisé** : la progression y est rattachée.
- `ch` : chapitre du programme ; `chs` : autres chapitres couverts par un cas ; `n` : fiche liée (la carte hérite de son chapitre).
- `d` : date ou texte de la règle, affiché avec la pastille 📅. `hp: 1` : hors du nouveau programme, consultable mais jamais proposé en révision.
- `blocks`, `enonce` et `a` acceptent du texte ou une liste de blocs : texte simple (paragraphe), `{h}` titre, `{ul}` et `{ol}` listes,
  `{t}` tableau, `{x}` exemple, `{w}` attention, `{f}` formule, `{e}` écriture comptable. Seul le `**gras**` est mis en forme.
- Un élément par ligne : les différences restent lisibles. Passe par les outils plutôt que d'éditer les JSON à la main.

## Ajouter ou corriger du contenu

```bash
node tools/add.js 4 lessons cours.txt     # ajoute (identifiants automatiques) ; un cours remplace celui du même chapitre
node tools/patch.js corrections.json      # corrige des éléments existants, par identifiant
node tools/build.js                       # régénère data/manifest.json et la version de sw.js : après TOUTE modification de data/, js/ ou css/
node tools/check.js                       # contrôle schémas, liens, barèmes, manifeste ; --warnings pour les remarques
npm test                                  # tests unitaires (contenu, plan, mémoire, 200 tirages par exercice)
npm run serve                             # http://localhost:8000
node tools/stats.js --readme              # met à jour le tableau ci-dessus
```

Les cours, fiches, cartes, QCM, cas et sujets s'écrivent en **texte simple** (`--dry` pour simuler, `--skip-duplicates` pour ignorer les doublons,
`//` pour une ligne ignorée).

```
@ 2.1b | 35 | règle datée ?          cours : chapitre | minutes | date de la règle
## Titre                             titre de partie
Une ligne = un paragraphe.
- élément        1. étape            listes
^ Titre du tableau                   puis | a | b | ; la première ligne est l'en-tête ; |# en-tête de tableau chiffré ; |= ligne de total
> exemple        ! attention         encadrés
= formule                            formule mise en valeur
€ Titre de l'écriture                puis € compte | libellé | débit | crédit
+ à retenir      ? piège             fin du cours

@ 2.1b                               QCM : chapitre, puis pour chaque question
q Question ?
* bonne réponse
- mauvaise réponse
> explication
d règle datée

@ 2.1b | ue4-012                     cartes : chapitre | fiche liée (facultative)
Question ? => Réponse ~~ règle datée
calc: Question chiffrée ? => Réponse     (aussi ecr: et formule:)
Une phrase avec un {{trou}}.

@@ Titre du sujet | 180              sujet blanc : titre | minutes
c Conseil                            puis les lignes d'introduction
# Dossier 1 — Titre (8 points)       puis les documents
? 1,5 | 2.2a | Question              points | chapitre | question, puis la réponse
* 0,5 pt : critère du barème         le total du barème doit faire les points de la question

@@ Titre du cas | 2 | 40 | 2.1 3.1b  cas pratique : titre | niveau 1 à 3 | minutes | chapitres (le principal d'abord)
t Thème        c Conseil             puis l'énoncé
? 4 | Question                       points | question, puis la réponse et son barème facultatif
```

Deux tableaux qui se suivent doivent être séparés par un texte, un titre `^` ou un en-tête `|#`.

### Ajouter un exercice chiffré

Dans `js/gen/ue<N>*.js`, un exercice est un objet `{ id, ue, ch, title, level, make(r) }`. `make` tire ses valeurs avec `r` et renvoie
`{ enonce, fields, solution }`. Les aides (tirage, arrondis, tableaux) sont dans `js/gen/kit.js`. Les tests en vérifient 200 tirages.

### Nouvelle loi de finances

1. Mets à jour `js/gen/rates.js` : tous les exercices suivent.
2. Cherche l'ancienne année dans les champs `d` : `grep -n '"d":"[^"]*2026' data/ue4/*.json`.
3. Corrige les cours et les fiches avec `patch.js`, puis lance `build`, `check` et les tests.
4. Réenregistre les cours modifiés (paragraphe suivant).

### Enregistrer la voix des cours

`tools/voix.py` lit les cours avec [Pocket TTS](https://kyutai.org/pocket-tts) (modèle libre de Kyutai, voix « estelle ») sur un simple
processeur, sans clé ni abonnement : un fichier par cours, et un par UE pour « l'essentiel ». Chaque phrase est réécoutée par un modèle de
reconnaissance vocale (Parakeet), et refaite si elle est mal dite. L'installation est décrite en tête du fichier ; les modèles (1,4 Go) se
téléchargent au premier lancement. Compte une à deux minutes par cours avec quatre processus. Ensuite :

```
~/voix/bin/python tools/voix.py              # seulement ce qui est nouveau ou modifié
~/voix/bin/python tools/voix.py --id l4-005  # un cours précis, redit en entier
node tools/build.js && node tools/check.js
```

Tant qu'un cours modifié n'est pas réenregistré, l'application le fait lire par la voix du téléphone. La façon de dire les chiffres, les sigles et
les symboles se règle dans `tools/lib/diction.js` (enregistrements) et `js/core/speech.js` (les deux voix).

### Nouvelle session d'examen

Les dates, les horaires et les inscriptions sont dans `data/epreuves.json`. Le plan et l'export vers l'agenda en découlent.

## Sources et vérification

Le contenu suit le programme officiel, le guide pédagogique du DCG (juillet 2026), les sujets zéro et les rapports de jury. Les règles ont été
contrôlées sur le BOFiP, le plan comptable de l'Autorité des normes comptables et des publications juridiques récentes. Légifrance n'a pas pu
être consulté directement : les articles de loi ont été recoupés par d'autres sources. Chaque UE a été relue par un relecteur indépendant,
qui a refait les calculs, puis corrigée. Une erreur reste possible : le bouton « Signaler une erreur » garde ta remarque dans les réglages.
Tes cours et ton enseignant ont le dernier mot.

Voix des cours : [Pocket TTS](https://huggingface.co/kyutai/pocket-tts), de Kyutai, licence CC BY 4.0 ; voix « estelle », CC0. Les cours
sont dits par une voix de synthèse, à partir d'un échantillon publié pour cet usage.
