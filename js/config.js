// Constantes de l'application (réglages de révision, tailles de session, clés de stockage).

export const STORAGE_KEY = 'dcg-revision-v1';
export const STATE_VERSION = 2;

// Boîtes de Leitner de la version 1 : ne servent plus qu'à convertir les anciennes progressions.
export const LEGACY_INTERVALS = [0, 1, 3, 7, 14, 30, 60];

export const STRONG_DAYS = 21;       // stabilité (jours) à partir de laquelle une carte est « solide »
export const SESSION_SIZE = 20;      // cartes par session
export const NEW_MIN = 8;            // bornes du nombre de nouvelles cartes par jour (mode automatique)
export const NEW_MAX = 40;
export const AGAIN_OFFSET = 3;       // une carte ratée revient après N cartes
export const ANSWER_CAP_S = 60;      // temps maximal compté par carte (téléphone posé, interruption…)

export const PAGE = 60;              // éléments par page dans les listes
export const QUIZ_SIZE = 10;         // questions d'un QCM rapide
export const EXAM_SIZE = 20;         // questions d'un QCM chronométré
export const EXAM_MINUTES = 30;      // durée du QCM chronométré
export const SWIPE_MIN = 70;         // px, seuil de balayage d'une carte
export const BACKUP_DAYS = 7;        // rappel de sauvegarde après N jours

export const MANIFEST_URL = 'data/manifest.json';

// Réglages par défaut ; l'utilisateur les change dans « Réglages ».
export const DEFAULT_SETTINGS = {
  minutes: 120,         // temps de travail visé par jour (six UE en cinq mois demandent environ 2 h)
  rest: [0],            // jours de repos (0 = dimanche)
  retention: 0.9,       // probabilité de se souvenir visée au moment de la révision
  newPerDay: 0,         // 0 = automatique (calculé d'après la date des épreuves)
  practice: 2,          // cas pratiques ou sujets blancs par semaine pendant l'apprentissage
  ues: null,            // UE préparées (null = toutes)
  listenRate: 1,        // vitesse d'écoute des cours
  listenChain: false,   // passer au cours suivant à la fin de l'écoute
};

// Types de flashcards : '' (question), 'cloze' (à trous), 'calc', 'ecr', 'formule'
export const KINDS = [
  { key: '', label: 'Tous les types' },
  { key: 'q', label: 'Questions' },
  { key: 'cloze', label: '📝 À trous' },
  { key: 'calc', label: '🧮 Calculs' },
  { key: 'ecr', label: '✍️ Écritures' },
  { key: 'formule', label: '🧩 Formules' },
];
export const KIND_BADGE = { cloze: '📝 À trous', calc: '🧮 Calcul', ecr: '✍️ Écriture', formule: '🧩 Formule' };
