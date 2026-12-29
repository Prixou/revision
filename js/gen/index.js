// Registre des exercices chiffrés, dans l'ordre du programme de chaque UE.
import ue2 from './ue2.js';
import ue4 from './ue4.js';
import ue6Diagnostic from './ue6-diagnostic.js';
import ue6Projets from './ue6-projets.js';
import ue10 from './ue10.js';
import ue11Couts from './ue11-couts.js';
import ue11Pilotage from './ue11-pilotage.js';

export const GENERATORS = [...ue2, ...ue4, ...ue6Diagnostic, ...ue6Projets, ...ue10, ...ue11Couts, ...ue11Pilotage];
