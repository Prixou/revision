// Exercices chiffrés de l'UE 6, parties 2 à 4 : investissement, financement, trésorerie.
import { cap, choice, company, eur, fr, frx, num, pct, roundTo, sum, table, unit } from './kit.js';

const IS = 0.25;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const annuity = (t, n) => (1 - (1 + t) ** -n) / t; // valeur actuelle de n versements de 1 €
const npv = (flows, t) => flows.reduce((s, f, i) => s + f / (1 + t) ** i, 0);

// Taux qui annule la valeur actuelle d'une suite de flux ayant un seul changement de signe (TIR, coût d'un emprunt).
function irr(flows) {
  let lo = -0.9, hi = 1;
  const up = npv(flows, lo) > 0;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if ((npv(flows, m) > 0) === up) lo = m; else hi = m; }
  return lo;
}

export default [
  {
    id: 'g6-valeur-acquise', ue: 6, ch: '2.1', title: 'Valeur acquise d\'un capital et d\'une suite de versements', level: 1,
    make(r) {
      const C = r.int(8, 40) * 1000, a = r.int(2, 9) * 1000, t = r.int(20, 55, 5) / 1000, n = r.int(4, 9);
      const f = (1 + t) ** n, v1 = C * f, v2 = a * (f - 1) / t;
      return {
        enonce: ['Une entreprise place ' + eur(C) + ' aujourd\'hui, puis ' + eur(a) + ' à la fin de chaque année pendant ' + n + ' ans. Le placement rapporte ' + pct(t) + ' par an, intérêts composés.', 'De quelle somme disposera-t-elle à la fin de l\'année ' + n + ', juste après le dernier versement ?'],
        fields: [num('Valeur acquise du capital initial', v1), num('Valeur acquise des ' + n + ' versements', v2), num('Total disponible', v1 + v2)],
        solution: [
          { f: 'Capital : C × (1 + t)ⁿ\nVersements de fin de période : a × [(1 + t)ⁿ − 1] / t' },
          'Coefficient commun : (1 + ' + frx(t, 4) + ')^' + n + ' = ' + frx(f, 6) + '.',
          'Capital initial : ' + fr(C) + ' × ' + frx(f, 6) + ' = **' + eur(v1) + '**.',
          'Versements : ' + fr(a) + ' × (' + frx(f, 6) + ' − 1) / ' + frx(t, 4) + ' = **' + eur(v2) + '**.',
          'Total : **' + eur(v1 + v2) + '**.',
          { w: 'Si les versements avaient lieu en début d\'année, il faudrait multiplier leur valeur acquise par (1 + t).' },
        ],
      };
    },
  },
  {
    id: 'g6-taux-equivalent', ue: 6, ch: '2.1', title: 'Taux proportionnel et taux équivalent', level: 1,
    make(r) {
      const t = r.int(24, 96, 4) / 1000, [k, nom] = r.pick([[12, 'mensuel'], [4, 'trimestriel'], [2, 'semestriel']]);
      const p = t / k, e = (1 + t) ** (1 / k) - 1, eff = (1 + p) ** k - 1;
      return {
        enonce: ['Un prêt est proposé au taux annuel de ' + pct(t) + '. Calcule les taux ' + nom + 's correspondants.', 'Indique ensuite le taux annuel réellement payé si la banque applique le taux ' + nom + ' proportionnel.'],
        fields: [num('Taux ' + nom + ' proportionnel', 100 * p, { unit: '%', dec: 3, tol: 0.002 }), num('Taux ' + nom + ' équivalent', 100 * e, { unit: '%', dec: 3, tol: 0.002 }), num('Taux annuel effectif avec le taux proportionnel', 100 * eff, { unit: '%', dec: 2, tol: 0.011 })],
        solution: [
          { f: 'Proportionnel : t / ' + k + '\nÉquivalent : (1 + t)^(1/' + k + ') − 1' },
          'Proportionnel : ' + pct(t) + ' / ' + k + ' = **' + pct(p, 3) + '**.',
          'Équivalent : (1 + ' + frx(t, 4) + ')^(1/' + k + ') − 1 = **' + pct(e, 3) + '**.',
          'Taux annuel effectif : (1 + ' + frx(p, 6) + ')^' + k + ' − 1 = **' + pct(eff) + '**, plus élevé que ' + pct(t) + ' : les intérêts sont capitalisés en cours d\'année.',
        ],
      };
    },
  },
  {
    id: 'g6-bfr-normatif', ue: 6, ch: '2.2', title: 'BFR d\'exploitation normatif en jours de chiffre d\'affaires', level: 3,
    make(r) {
      const CA = r.int(12, 48) * 100000, ta = r.int(45, 62) / 100, tsal = r.int(12, 22) / 100, tst = r.int(25, 60), tc = r.pick([30, 45, 60]), tf = r.pick([30, 45, 60]), ts = 15, tvac = 35, tvad = 35;
      const L = [['Stock de marchandises', tst, ta, 1], ['Clients', tc, 1.2, 1], ['TVA déductible sur achats', tvad, 0.2 * ta, 1], ['Fournisseurs', tf, 1.2 * ta, -1], ['Salaires nets à payer', ts, tsal, -1], ['TVA collectée', tvac, 0.2, -1]].map((l) => [...l, roundTo(l[1] * l[2], 2)]);
      const bes = sum(L.filter((l) => l[3] > 0).map((l) => l[4])), res = sum(L.filter((l) => l[3] < 0).map((l) => l[4])), j = bes - res, v = j * CA / 360;
      return {
        enonce: ['Une société de négoce prévoit un chiffre d\'affaires HT de ' + eur(CA) + '. TVA à 20 % sur les ventes et les achats. Hypothèses :',
          { ul: ['achats consommés : ' + pct(ta) + ' du CA HT ; salaires nets : ' + pct(tsal) + ' du CA HT ;', 'durée de stockage : ' + tst + ' jours ; crédit clients : ' + tc + ' jours ; crédit fournisseurs : ' + tf + ' jours ;', 'temps d\'écoulement moyen : ' + ts + ' jours pour les salaires, ' + tvac + ' jours pour la TVA collectée et la TVA déductible.'] }, 'Année de 360 jours. Arrondis au centième de jour.'],
        fields: [num('Total des besoins, en jours de CA HT', bes, { unit: 'jours', dec: 2, tol: 0.06 }), num('Total des ressources, en jours de CA HT', res, { unit: 'jours', dec: 2, tol: 0.06 }), num('BFR normatif, en jours de CA HT', j, { unit: 'jours', dec: 2, tol: 0.1 }), num('BFR normatif, en euros', v, { tol: Math.max(500, Math.abs(v) * 0.005) })],
        solution: [
          { f: 'Poste en jours de CA HT = temps d\'écoulement (jours) × coefficient de structure\nCoefficient de structure = montant annuel du flux / CA HT' },
          table(['Poste', 'Écoulement', 'Coefficient', 'Besoin', 'Ressource'], L.map((l) => [l[0], frx(l[1]), frx(l[2], 3), l[3] > 0 ? frx(l[4]) : '', l[3] < 0 ? frx(l[4]) : '']), { foot: ['Total', '', '', frx(bes), frx(res)] }),
          'BFR normatif = ' + frx(bes) + ' − ' + frx(res) + ' = **' + frx(j) + ' jours** de CA HT, soit ' + frx(j) + ' × ' + fr(CA) + ' / 360 = **' + eur(v) + '**.',
          { w: 'Le coefficient de structure des clients et des fournisseurs tient compte de la TVA (1,20) : créances et dettes sont TTC, alors que le résultat s\'exprime en jours de CA HT.' },
        ],
      };
    },
  },
  {
    id: 'g6-fnt', ue: 6, ch: '2.3a', title: 'Flux nets de trésorerie d\'un projet', level: 2,
    make(r) {
      const n = r.pick([4, 5]), dap = r.int(20, 60) * 1000, I = n * dap;
      const CA = Math.round(I * r.int(130, 190) / 100 / 24000) * 24000; // multiple de 24 000 : le BFR et la CAF tombent juste
      const tv = r.int(35, 50) / 100, CV = CA * tv, CF = Math.round(CA * r.int(12, 20) / 100 / 1000) * 1000, days = r.pick([30, 36, 45, 60]);
      const bfr = CA * days / 360, res = CA - CV - CF - dap, caf = res * (1 - IS) + dap, vrn = r.int(2, 8) * 1000;
      return {
        enonce: [
          cap(company(r)) + ' étudie un investissement de ' + eur(I) + ', amorti en linéaire sur ' + n + ' ans. Prévisions, identiques chaque année :',
          { ul: ['chiffre d\'affaires : ' + eur(CA) + ' ;', 'charges variables : ' + pct(tv) + ' du chiffre d\'affaires ;', 'charges fixes hors amortissements : ' + eur(CF) + ' ;', 'BFR d\'exploitation : ' + days + ' jours de chiffre d\'affaires HT (année de 360 jours), engagé dès le départ et récupéré à la fin ;', 'valeur résiduelle du matériel à la fin de l\'année ' + n + ', nette d\'impôt : ' + eur(vrn) + ' ;', 'impôt sur les sociétés : 25 %.'] },
        ],
        fields: [num('Capacité d\'autofinancement annuelle', caf), num('Décaissement initial (en valeur positive)', I + bfr), num('Flux net d\'une année intermédiaire', caf), num('Flux net de la dernière année', caf + bfr + vrn)],
        solution: [
          table(['Résultat du projet', 'Montant'], [['Chiffre d\'affaires', CA], ['Charges variables', -CV], ['Charges fixes hors amortissements', -CF], ['Dotation (' + fr(I) + ' / ' + n + ')', -dap], ['Résultat avant impôt', res], ['Impôt à 25 %', -res * IS], ['Résultat net', res * (1 - IS)], ['+ Dotation', dap]], { foot: ['CAF annuelle', caf] }),
          'BFR : ' + fr(CA) + ' × ' + days + ' / 360 = ' + eur(bfr) + '. Le décaissement initial réunit le matériel et le BFR : **' + eur(I + bfr) + '**.',
          'Années intermédiaires : le chiffre d\'affaires ne varie pas, donc le BFR non plus : flux = CAF = **' + eur(caf) + '**.',
          'Dernière année : CAF + BFR récupéré + valeur résiduelle. Elle est donnée nette d\'impôt : on ne la taxe pas une seconde fois. Flux : ' + fr(caf) + ' + ' + fr(bfr) + ' + ' + fr(vrn) + ' = **' + eur(caf + bfr + vrn) + '**.',
          { w: 'Les frais financiers n\'entrent jamais dans les flux du projet : le coût du financement est déjà dans le taux d\'actualisation.' },
        ],
      };
    },
  },
  {
    id: 'g6-van', ue: 6, ch: '2.3b', title: 'VAN, indice de profitabilité et délai de récupération', level: 2,
    make(r) {
      const n = 5, t = r.int(6, 11) / 100, base = r.int(30, 90) * 1000, F = range(n, (i) => base + r.int(-6, 8) * 1000 + i * 1000);
      const va = F.map((f, i) => f * (1 + t) ** -(i + 1)), tot = sum(va), good = r.chance(0.7);
      const I = Math.round(tot * (good ? r.int(78, 92) : r.int(104, 112)) / 100 / 1000) * 1000, van = tot - I;
      let cum = 0, k = 0;
      while (k < n && cum + va[k] < I) cum += va[k++];
      const delay = good ? k + (I - cum) / va[k] : null;
      return {
        enonce: ['Un projet demande ' + eur(I) + ' aujourd\'hui et produit les flux nets de trésorerie suivants, en fin d\'année. Le taux d\'actualisation est de ' + pct(t) + '.', table(['Année', ...range(n, String)], [['Flux', ...F]])],
        fields: [num('Valeur actuelle nette (VAN)', van), num('Indice de profitabilité', tot / I, { unit: '', dec: 2, tol: 0.011 }), ...(good ? [num('Délai de récupération actualisé, en années', delay, { unit: 'ans', dec: 1, tol: 0.11 })] : []), choice('Décision', ['Accepter le projet', 'Rejeter le projet'], good ? 0 : 1)],
        solution: [
          table(['Année', 'Flux', 'Flux actualisé', 'Cumul actualisé'], F.map((f, i) => [String(i + 1), f, va[i], sum(va.slice(0, i + 1))])),
          'VAN = ' + fr(tot) + ' − ' + fr(I) + ' = **' + eur(van) + '**.',
          'Indice de profitabilité = ' + fr(tot) + ' / ' + fr(I) + ' = **' + fr(tot / I, 2) + '**.',
          good ? 'Le capital est récupéré au cours de l\'année ' + (k + 1) + ' : ' + k + ' + (' + fr(I) + ' − ' + fr(cum) + ') / ' + fr(va[k]) + ' = **' + fr(delay, 1) + ' ans**.' : 'Le cumul actualisé n\'atteint jamais l\'investissement : le capital n\'est pas récupéré sur la durée étudiée.',
          good ? 'VAN positive et indice supérieur à 1 : le projet est rentable au taux de ' + pct(t) + ', on l\'accepte.' : 'VAN négative et indice inférieur à 1 : le projet ne rémunère pas les capitaux à ' + pct(t) + ', on le rejette.',
        ],
      };
    },
  },
  {
    id: 'g6-tri', ue: 6, ch: '2.3b', title: 'Taux interne de rentabilité (TIR)', level: 2,
    make(r) {
      const n = r.int(4, 6), target = r.int(70, 165) / 1000, F = r.int(20, 80) * 1000, I = Math.round(F * annuity(target, n) / 1000) * 1000;
      const van = (t) => F * annuity(t, n) - I;
      const tri = irr([-I, ...range(n, () => F)]), t1 = Math.floor(tri * 100) / 100, t2 = t1 + 0.01, v1 = van(t1), v2 = van(t2), inter = t1 + (t2 - t1) * v1 / (v1 - v2), k = r.int(5, 14) / 100;
      return {
        enonce: ['Un investissement de ' + eur(I) + ' rapporte un flux net de ' + eur(F) + ' à la fin de chacune des ' + n + ' prochaines années. Calcule sa VAN aux taux de ' + pct(t1) + ' et ' + pct(t2) + ', puis son TIR par interpolation linéaire (ou à la calculatrice).', 'Le coût du capital de l\'entreprise est de ' + pct(k) + '.'],
        fields: [num('VAN au taux de ' + pct(t1), v1), num('VAN au taux de ' + pct(t2), v2), num('TIR', 100 * inter, { unit: '%', dec: 2, tol: 0.06 }), choice('Le projet est-il rentable ?', ['Oui, le TIR dépasse le coût du capital', 'Non, le TIR est inférieur au coût du capital'], tri > k ? 0 : 1)],
        solution: [
          'Le TIR est le taux qui annule la VAN : ' + fr(I) + ' = ' + fr(F) + ' × [1 − (1 + x)^−' + n + '] / x.',
          'VAN à ' + pct(t1) + ' : ' + fr(F) + ' × ' + frx(annuity(t1, n), 5) + ' − ' + fr(I) + ' = **' + eur(v1) + '**.',
          'VAN à ' + pct(t2) + ' : ' + fr(F) + ' × ' + frx(annuity(t2, n), 5) + ' − ' + fr(I) + ' = **' + eur(v2) + '**.',
          'Interpolation : ' + frx(100 * t1) + ' + ' + fr(v1) + ' / (' + fr(v1) + ' + ' + fr(-v2) + ') = **' + pct(inter) + '** (la calculatrice donne ' + pct(tri) + ').',
          tri > k ? 'Le TIR dépasse le coût du capital (' + pct(k) + ') : le projet crée de la valeur.' : 'Le TIR est inférieur au coût du capital (' + pct(k) + ') : le projet est à rejeter.',
        ],
      };
    },
  },
  {
    id: 'g6-tir-global', ue: 6, ch: '2.3b', title: 'Critères globaux : valeur acquise, VAN globale et TIR global', level: 3,
    make(r) {
      const n = r.int(4, 5), k = r.int(6, 10) / 100, p = r.int(2, 5) / 100, F = range(n, () => r.int(25, 70) * 1000), I = Math.round(npv([0, ...F], r.int(9, 17) / 100) / 1000) * 1000;
      const acq = F.map((f, i) => f * (1 + p) ** (n - 1 - i)), A = sum(acq), van = npv([-I, ...F], k), vang = A * (1 + k) ** -n - I, tir = irr([-I, ...F]), tirg = (A / I) ** (1 / n) - 1;
      return {
        enonce: ['Un projet demande ' + eur(I) + ' aujourd\'hui et rapporte :', table(['Fin d\'année', ...F.map((_, i) => String(i + 1))], [['Flux net', ...F]]), 'Coût du capital : ' + pct(k) + '. Les flux reçus sont replacés à ' + pct(p) + ' jusqu\'à la fin du projet.'],
        fields: [num('VAN', van), num('Valeur acquise des flux', A), num('VAN globale', vang), num('TIR global', 100 * tirg, unit('%', 2, 0.03)), choice('Faut-il accepter le projet ?', ['Oui : la VAN globale est positive', 'Non : la VAN globale est négative'], vang > 0 ? 0 : 1)],
        solution: [
          'VAN : flux actualisés à ' + pct(k) + ' − ' + fr(I) + ' = **' + eur(van) + '**.',
          table(['Année', 'Flux', 'Années de placement', 'Valeur à la fin'], F.map((f, i) => [String(i + 1), f, String(n - 1 - i), acq[i]]), { foot: ['Total', '', '', A] }),
          'VAN globale : ' + fr(A) + ' × ' + frx(1 + k) + '^−' + n + ' − ' + fr(I) + ' = **' + eur(vang) + '**.',
          'TIR global : (' + fr(A) + ' ÷ ' + fr(I) + ')^(1/' + n + ') − 1 = **' + pct(tirg) + '**, contre un TIR de ' + pct(tir) + '.',
          'Le TIR suppose des flux replacés au taux du projet, ce qui est rare. Le TIR global est plus réaliste : ici, il est plus ' + (tirg < tir ? 'bas' : 'haut') + '.',
        ],
      };
    },
  },
  {
    id: 'g6-carbone', ue: 6, ch: '2.4', title: 'Intégrer la transition écologique dans une VAN', level: 2,
    make(r) {
      const n = r.int(5, 8), k = r.int(6, 10) / 100, c = roundTo(annuity(k, n), 4), I = r.int(12, 40) * 10000, sub = Math.round(I * r.pick([10, 15, 20, 25]) / 100), t = r.int(20, 90), price = r.pick([60, 80, 100, 120]), eco = t * price;
      const F = Math.round((I * r.int(92, 104) / 100 - eco * c / 2) / c / 100) * 100, van0 = F * c - I, van1 = (F + eco) * c - (I - sub);
      return {
        enonce: [cap(company(r)) + ' étudie un procédé moins polluant.', { ul: ['Investissement : ' + eur(I) + ' ; durée : ' + n + ' ans ; coût du capital : ' + pct(k) + '.', 'Flux net annuel, sans tenir compte du carbone ni des aides : ' + eur(F) + '.', 'Émissions évitées : ' + t + ' tonnes de CO₂ par an. Prix retenu par l\'entreprise : ' + eur(price) + ' la tonne.', 'Subvention d\'une agence publique : ' + eur(sub) + ', versée au départ.'] }, 'Coefficient d\'actualisation de ' + n + ' flux annuels : ' + frx(c, 4) + '. L\'effet d\'impôt est ignoré.'],
        fields: [num('VAN sans carbone ni aide', van0), num('Gain annuel lié au carbone', eco), num('VAN avec carbone et subvention', van1, { tol: Math.max(60, Math.abs(van1) * 0.002) }), choice('Décision après intégration de la transition écologique', ['Investir', 'Renoncer'], van1 > 0 ? 0 : 1)],
        solution: [
          'VAN de départ : ' + fr(F) + ' × ' + frx(c, 4) + ' − ' + fr(I) + ' = **' + eur(van0) + '**.',
          'Gain annuel : ' + t + ' × ' + fr(price) + ' = **' + eur(eco) + '**. Il vient d\'une taxe évitée ou d\'un risque futur réduit.',
          'Investissement net : ' + fr(I) + ' − ' + fr(sub) + ' = ' + eur(I - sub) + '.',
          'Nouvelle VAN : (' + fr(F) + ' + ' + fr(eco) + ') × ' + frx(c, 4) + ' − ' + fr(I - sub) + ' = **' + eur(van1) + '**.',
          van0 <= 0 && van1 > 0 ? 'La décision change : le projet rejeté sur le seul critère financier devient intéressant.' : van1 > 0 ? 'Le projet était déjà rentable ; la transition écologique renforce la décision.' : 'Même avec l\'aide, le projet ne crée pas de richesse : il faut une autre raison d\'investir, par exemple une norme à respecter.',
          { w: 'Dans la conclusion, cite aussi un objectif de développement durable touché et une limite : aide non encore accordée, prix du carbone choisi par l\'entreprise.' },
        ],
      };
    },
  },
  {
    id: 'g6-emprunt-annuites', ue: 6, ch: '3.3a', title: 'Emprunt remboursé par annuités constantes', level: 2,
    make(r) {
      const K = r.int(8, 60) * 10000, t = r.int(25, 60, 5) / 1000, n = r.int(4, 8);
      const a = K / annuity(t, n);
      let crd = K;
      const rows = range(n, (i) => { const it = crd * t, am = a - it, row = [String(i), crd, it, am, a, crd - am]; crd -= am; return row; });
      return {
        enonce: [cap(company(r)) + ' emprunte ' + eur(K) + ' sur ' + n + ' ans au taux de ' + pct(t) + '. Le remboursement se fait par annuités constantes, la première un an après le versement des fonds.'],
        fields: [num('Annuité constante', a), num('Intérêts de la 1re année', rows[0][2]), num('Capital remboursé la 1re année', rows[0][3]), num('Capital restant dû après la 2e annuité', rows[1][5]), num('Coût total des intérêts', n * a - K)],
        solution: [
          { f: 'a = K × t / [1 − (1 + t)⁻ⁿ]' },
          'Annuité : ' + fr(K) + ' × ' + frx(t, 4) + ' / [1 − ' + frx(1 + t, 4) + '^−' + n + '] = **' + eur(a) + '**.',
          'Chaque année : intérêts = capital restant dû × ' + pct(t) + ' ; amortissement = annuité − intérêts.',
          table(['Année', 'Dû au début', 'Intérêts', 'Amortissement', 'Annuité', 'Dû à la fin'], rows),
          'Coût total : ' + n + ' × ' + fr(a, 2) + ' − ' + fr(K) + ' = **' + eur(n * a - K) + '**.',
        ],
      };
    },
  },
  {
    id: 'g6-emprunt-amort', ue: 6, ch: '3.3a', title: 'Emprunt à amortissements constants', level: 1,
    make(r) {
      const n = r.int(4, 8), am = r.int(4, 25) * 5000, K = n * am, t = r.int(25, 60, 5) / 1000;
      const rows = range(n, (i) => { const d = K - (i - 1) * am; return [String(i), d, d * t, am, am + d * t, d - am]; });
      const cost = K * t * (n + 1) / 2;
      return {
        enonce: ['Un emprunt de ' + eur(K) + ' au taux de ' + pct(t) + ' est remboursé en ' + n + ' ans par amortissements constants, à terme échu.'],
        fields: [num('Amortissement annuel', am), num('1re annuité', rows[0][4]), num('2e annuité', rows[1][4]), num('Total des intérêts', cost)],
        solution: [
          'Amortissement : ' + fr(K) + ' / ' + n + ' = **' + eur(am) + '**. Les intérêts se calculent sur le capital restant dû : l\'annuité diminue chaque année.',
          table(['Année', 'Dû au début', 'Intérêts', 'Amortissement', 'Annuité', 'Dû à la fin'], rows),
          'Total des intérêts : **' + eur(cost) + '** (contrôle : K × t × (n + 1) / 2).',
        ],
      };
    },
  },
  {
    id: 'g6-cout-emprunt', ue: 6, ch: '3.3a', title: 'Coût réel d\'un emprunt avec frais, avant et après impôt', level: 3,
    make(r) {
      const n = r.int(3, 5), K = r.int(6, 40) * 10000, t = r.int(30, 60, 5) / 1000, f = Math.round(K * r.pick([4, 5, 8, 10]) / 1000 / 10) * 10, a = K / annuity(t, n);
      let due = K;
      const rows = range(n, (i) => { const it = due * t, am = a - it; due -= am; return { i, it, net: a - it * IS }; });
      const brut = irr([K - f, ...rows.map(() => -a)]), net = irr([K - f * (1 - IS), ...rows.map((x) => -x.net)]);
      return {
        enonce: ['Une banque propose ' + eur(K) + ' sur ' + n + ' ans au taux de ' + pct(t) + ', remboursables par annuités constantes en fin d\'année. Frais de dossier payés au départ : ' + eur(f) + '. Impôt : 25 %.', 'Les frais et les intérêts sont déductibles ; les frais sont comptés pour leur montant net d\'impôt.'],
        fields: [num('Annuité', a, { dec: 2, tol: 0.06 }), num('Coût avant impôt', 100 * brut, unit('%', 2, 0.02)), num('Annuité nette d\'impôt de la première année', rows[0].net, { dec: 2, tol: 0.06 }), num('Coût après impôt', 100 * net, unit('%', 2, 0.02))],
        solution: [
          'Annuité : ' + fr(K) + ' × ' + frx(t, 4) + ' ÷ (1 − ' + frx(1 + t, 4) + '^−' + n + ') = **' + eur(a, 2) + '**.',
          'Avant impôt, on cherche le taux qui égalise la somme reçue (' + fr(K) + ' − ' + fr(f) + ' = ' + eur(K - f) + ') et les ' + n + ' annuités : **' + pct(brut) + '**.',
          table(['Année', 'Intérêts', 'Économie d\'impôt', 'Annuité nette'], rows.map((x) => [String(x.i), x.it, x.it * IS, x.net]), { dec: 2 }),
          'Somme nette reçue : ' + fr(K) + ' − ' + fr(f) + ' × 75 % = ' + eur(K - f * (1 - IS), 2) + '.',
          'Après impôt, le taux qui égalise cette somme et les annuités nettes est de **' + pct(net) + '**.',
          'Repère : sans frais, le coût après impôt serait de ' + pct(t) + ' × 75 % = ' + pct(t * 0.75) + '.',
        ],
      };
    },
  },
  {
    id: 'g6-trab', ue: 6, ch: '3.3a', title: 'Emprunt obligataire : coupon, prime et taux de rentabilité', level: 2,
    make(r) {
      const N = r.pick([100, 500, 1000]), n = r.int(4, 8), t = r.int(25, 55, 5) / 1000, em = N * (1 - r.pick([0, 5, 10, 15, 20]) / 1000), rb = N * (1 + r.pick([0, 5, 10, 20, 30]) / 1000), nb = r.int(2, 20) * 1000, c = N * t, y = irr([-em, ...range(n, (i) => c + (i === n ? rb : 0))]);
      return {
        enonce: [cap(company(r, ['la SA '])) + ' émet ' + fr(nb) + ' obligations de ' + eur(N) + ' de valeur nominale.', { ul: ['Prix d\'émission : ' + eur(em, 2) + ' ; prix de remboursement : ' + eur(rb, 2) + '.', 'Taux nominal : ' + pct(t) + ' ; durée : ' + n + ' ans ; remboursement en une fois à la fin.'] }],
        fields: [num('Somme reçue par la société', nb * em), num('Coupon annuel d\'une obligation', c, { dec: 2, tol: 0.01 }), num('Prime de remboursement d\'une obligation', rb - em, { dec: 2, tol: 0.01 }), num('Taux de rentabilité actuariel brut', 100 * y, unit('%', 2, 0.02))],
        solution: [
          'Somme reçue : ' + fr(nb) + ' × ' + frx(em) + ' = **' + eur(nb * em) + '**.',
          'Coupon : ' + fr(N) + ' × ' + pct(t) + ' = **' + eur(c, 2) + '**. Il se calcule toujours sur la valeur nominale.',
          'Prime : ' + frx(rb) + ' − ' + frx(em) + ' = **' + eur(rb - em, 2) + '**.',
          'Taux : on cherche x tel que ' + frx(em) + ' = ' + frx(c) + ' × [1 − (1 + x)^−' + n + '] ÷ x + ' + frx(rb) + ' × (1 + x)^−' + n + ', soit **' + pct(y) + '**.',
          rb > em ? 'Le taux dépasse le taux nominal : l\'investisseur gagne aussi la prime.' : 'Sans prime, le taux de rentabilité est égal au taux nominal.',
        ],
      };
    },
  },
  {
    id: 'g6-credit-bail', ue: 6, ch: '3.3a', title: 'Coût du crédit-bail comparé à l\'emprunt', level: 3,
    make(r) {
      const n = r.int(4, 6), V = n * r.int(10, 40) * 1000, opt = Math.round(V * r.pick([2, 3, 5]) / 100 / 100) * 100, eco = V / n * IS, x = r.int(20, 65) / 1000, L = Math.round(((V - opt * (1 + x) ** -n) / annuity(x, n) - eco) / (1 - IS) / 100) * 100, t = r.int(30, 65, 5) / 1000;
      const flow = L * (1 - IS) + eco, cost = irr([V, ...range(n, (i) => -flow - (i === n ? opt : 0))]), loan = t * (1 - IS);
      return {
        enonce: ['Un matériel de ' + eur(V) + ' HT, amortissable en linéaire sur ' + n + ' ans, peut être financé de deux façons :', { ul: ['crédit-bail : ' + n + ' redevances de ' + eur(L) + ' HT en fin d\'année, puis option d\'achat de ' + eur(opt) + ' ;', 'emprunt bancaire au taux de ' + pct(t) + ', sans frais.'] }, 'Impôt : 25 %. L\'amortissement du bien après l\'option est ignoré.'],
        fields: [num('Économie d\'impôt perdue chaque année', eco), num('Flux net de chaque année, hors option (en valeur absolue)', flow), num('Coût du crédit-bail après impôt', 100 * cost, unit('%', 2, 0.03)), num('Coût de l\'emprunt après impôt', 100 * loan, unit('%', 2, 0.01)), choice('Financement le moins coûteux', ['Emprunt', 'Crédit-bail'], loan < cost ? 0 : 1)],
        solution: [
          'Avec le crédit-bail, l\'entreprise n\'est pas propriétaire : elle perd l\'économie d\'impôt sur l\'amortissement, ' + fr(V / n) + ' × 25 % = **' + eur(eco) + '**.',
          'Flux de l\'année : ' + fr(L) + ' × 75 % + ' + fr(eco) + ' = **' + eur(flow) + '** à payer. La dernière année, on ajoute l\'option : ' + eur(flow + opt) + '.',
          'Le coût est le taux qui égalise ' + eur(V) + ' (dépense évitée au départ) et ces sorties : **' + pct(cost) + '**.',
          'Emprunt : ' + pct(t) + ' × 75 % = **' + pct(loan) + '**.',
          'Le moins coûteux est **' + (loan < cost ? 'l\'emprunt' : 'le crédit-bail') + '**. Mais le crédit-bail finance tout le bien, sans apport ni garantie : le coût ne décide pas de tout.',
        ],
      };
    },
  },
  {
    id: 'g6-cmpc', ue: 6, ch: '3.3b', title: 'Coût des capitaux propres (MEDAF) et coût moyen pondéré du capital', level: 2,
    make(r) {
      const rf = r.int(20, 36, 2) / 1000, pm = r.int(45, 65, 5) / 1000, b = r.int(80, 150, 5) / 100, i = r.int(35, 60, 5) / 1000, CP = r.int(20, 90) * 100000, D = Math.round(CP * r.int(30, 90) / 100 / 100000) * 100000;
      const kc = rf + b * pm, kd = i * (1 - IS), V = CP + D, k = (CP * kc + D * kd) / V;
      return {
        enonce: ['Pour évaluer ses projets, ' + company(r) + ' cherche son coût du capital :', { ul: ['taux sans risque : ' + pct(rf) + ' ; prime de risque du marché : ' + pct(pm) + ' ; bêta : ' + frx(b) + ' ;', 'valeur de marché des capitaux propres : ' + eur(CP) + ' ; des dettes financières : ' + eur(D) + ' ;', 'taux d\'intérêt de la dette : ' + pct(i) + ' ; impôt : 25 %.'] }],
        fields: [num('Coût des capitaux propres', 100 * kc, { unit: '%', dec: 2, tol: 0.02 }), num('Coût net de la dette', 100 * kd, { unit: '%', dec: 2, tol: 0.02 }), num('Coût moyen pondéré du capital', 100 * k, { unit: '%', dec: 2, tol: 0.03 })],
        solution: [
          { f: 'MEDAF : coût des capitaux propres = taux sans risque + bêta × prime de risque du marché' },
          'Capitaux propres : ' + pct(rf) + ' + ' + frx(b) + ' × ' + pct(pm) + ' = **' + pct(kc) + '**.',
          'Dette : ' + pct(i) + ' × (1 − 25 %) = **' + pct(kd, 3) + '** (les intérêts sont déductibles).',
          'CMPC : ' + pct(kc) + ' × ' + fr(CP) + ' / ' + fr(V) + ' + ' + pct(kd, 3) + ' × ' + fr(D) + ' / ' + fr(V) + ' = **' + pct(k) + '**.',
          { w: 'Si l\'énoncé donne la rentabilité attendue du marché et non la prime de risque, retire d\'abord le taux sans risque.' },
        ],
      };
    },
  },
  {
    id: 'g6-dividendes', ue: 6, ch: '3.3b', title: 'Coût des capitaux propres par les dividendes', level: 1,
    make(r) {
      const P = r.int(20, 120), D0 = roundTo(P * r.int(25, 60) / 1000, 2), g = r.int(0, 8) / 200, D1 = roundTo(D0 * (1 + g), 2), kc = D1 / P + g, target = roundTo(kc + r.pick([-0.01, 0.01, 0.015]), 3);
      return {
        enonce: ['L\'action d\'une société cote ' + eur(P) + '. Le dernier dividende versé est de ' + eur(D0, 2) + '. ' + (g ? 'Il devrait augmenter de ' + pct(g) + ' par an, sans limite de durée.' : 'Il devrait rester constant.')],
        fields: [num('Prochain dividende', D1, { dec: 2, tol: 0.02 }), num('Coût des capitaux propres', 100 * kc, unit('%', 2, 0.03)), num('Valeur de l\'action si les associés exigent ' + pct(target), D1 / (target - g), { dec: 2, tol: Math.max(0.05, D1 / (target - g) * 0.004) })],
        solution: [
          g ? 'Prochain dividende : ' + fr(D0, 2) + ' × ' + frx(1 + g, 3) + ' = **' + eur(D1, 2) + '**.' : 'Le dividende ne change pas : **' + eur(D1, 2) + '**.',
          { f: 'Coût = prochain dividende ÷ cours + taux de croissance' },
          'Coût : ' + fr(D1, 2) + ' ÷ ' + fr(P) + (g ? ' + ' + pct(g) : '') + ' = **' + pct(kc) + '**.',
          'Valeur : ' + fr(D1, 2) + ' ÷ (' + pct(target) + (g ? ' − ' + pct(g) : '') + ') = **' + eur(D1 / (target - g), 2) + '**. ' + (target > kc ? 'Les associés exigent plus : l\'action vaut moins.' : 'Les associés exigent moins : l\'action vaut plus.'),
        ],
      };
    },
  },
  {
    id: 'g6-capital', ue: 6, ch: '3.3b', title: 'Augmentation de capital : valeur, dilution et contrôle', level: 2,
    make(r) {
      const m = r.pick([4, 5, 8, 10]), nw = r.int(5, 40) * 1000, N = nw * m, P = r.int(30, 120), E = P - r.int(4, Math.floor(P * 0.3)), V = (N * P + nw * E) / (N + nw), B = N * r.int(2, 6), part = N * r.pick([10, 20, 30, 40]) / 100;
      return {
        enonce: ['Le capital d\'une société comprend ' + fr(N) + ' actions cotées ' + eur(P) + '. Elle émet ' + fr(nw) + ' actions nouvelles à ' + eur(E) + '. Son bénéfice est de ' + eur(B) + ' et ne change pas la première année. Un associé possède ' + fr(part) + ' actions et ne participe pas à l\'opération.'],
        fields: [num('Argent apporté à la société', nw * E), num('Valeur théorique de l\'action après l\'opération', V, { dec: 2, tol: 0.02 }), num('Valeur théorique du droit de souscription', P - V, { dec: 2, tol: 0.02 }), num('Bénéfice par action après l\'opération', B / (N + nw), { dec: 2, tol: 0.02 }), num('Part de l\'associé dans le capital après l\'opération', 100 * part / (N + nw), unit('%', 2, 0.02))],
        solution: [
          'Apport : ' + fr(nw) + ' × ' + fr(E) + ' = **' + eur(nw * E) + '**.',
          'Valeur après : (' + fr(N) + ' × ' + fr(P) + ' + ' + fr(nw) + ' × ' + fr(E) + ') ÷ ' + fr(N + nw) + ' = **' + eur(V, 2) + '**.',
          'Droit : ' + fr(P) + ' − ' + fr(V, 2) + ' = **' + eur(P - V, 2) + '** par action ancienne. Il compense la baisse de valeur si l\'associé vend ses droits.',
          'Bénéfice par action : ' + fr(B / N, 2) + ' avant, ' + fr(B) + ' ÷ ' + fr(N + nw) + ' = **' + eur(B / (N + nw), 2) + '** après.',
          'Part du capital : ' + pct(part / N) + ' avant, **' + pct(part / (N + nw)) + '** après.',
          'L\'opération renforce les capitaux propres sans remboursement, mais elle dilue le bénéfice et le pouvoir des anciens associés qui ne suivent pas.',
        ],
      };
    },
  },
  {
    id: 'g6-obligation', ue: 6, ch: '3.4', title: 'Valeur d\'une obligation quand les taux changent', level: 2,
    make(r) {
      const N = 1000, c = r.int(20, 55, 5) / 1000, n = r.int(3, 7);
      let m = c; while (Math.abs(m - c) < 0.004) m = r.int(15, 65, 5) / 1000;
      const cp = N * c, v = cp * annuity(m, n) + N * (1 + m) ** -n;
      return {
        enonce: ['Une obligation de valeur nominale ' + eur(N) + ' verse un coupon annuel de ' + pct(c) + ' et sera remboursée à sa valeur nominale dans ' + n + ' ans. Le dernier coupon vient d\'être payé. Le marché exige aujourd\'hui ' + pct(m) + ' pour ce type de titre.'],
        fields: [num('Coupon annuel', cp, { dec: 2 }), num('Valeur théorique de l\'obligation', v, { dec: 2, tol: 0.6 }), choice('Si les taux du marché augmentent ensuite, le cours', ['baisse', 'augmente', 'ne change pas'], 0)],
        solution: [
          'Coupon : ' + fr(N) + ' × ' + pct(c) + ' = **' + eur(cp, 2) + '**.',
          'La valeur est la somme actualisée des flux au taux du marché : ' + fr(cp, 2) + ' × [1 − ' + frx(1 + m, 4) + '^−' + n + '] / ' + frx(m, 4) + ' + ' + fr(N) + ' × ' + frx(1 + m, 4) + '^−' + n + ' = **' + eur(v, 2) + '**.',
          m > c ? 'Le taux du marché dépasse le taux nominal : l\'obligation vaut moins que sa valeur nominale.' : 'Le taux nominal dépasse le taux du marché : l\'obligation vaut plus que sa valeur nominale.',
          'Taux et cours varient en sens inverse : si les taux montent, le cours **baisse**.',
        ],
      };
    },
  },
  {
    id: 'g6-plan-financement', ue: 6, ch: '3.5', title: 'Plan de financement sur trois ans', level: 2,
    make(r) {
      const k = 1000, inv = [r.int(250, 420), r.int(20, 90), r.int(10, 60)].map((x) => x * k), bfr = [r.int(15, 45), r.int(5, 25), r.int(4, 18)].map((x) => x * k), div = [r.int(0, 20), r.int(10, 30), r.int(10, 35)].map((x) => x * k);
      const n = 5, caf = [r.int(60, 110), r.int(85, 135), r.int(100, 160)].map((x) => x * k), ces = [r.int(0, 20) * k, 0, 0], app = [r.int(2, 8) * 10 * k, 0, 0], t0 = r.int(5, 40) * k;
      const E = Math.round((inv[0] + bfr[0] + div[0] - caf[0] - ces[0] - app[0] - t0) / k / 10 + r.int(-1, 7)) * 10 * k; // plan parfois déséquilibré, souvent équilibré
      const rem = [0, E / n, E / n], emp = [0, 1, 2].map((i) => inv[i] + bfr[i] + div[i] + rem[i]), res = [0, 1, 2].map((i) => caf[i] + ces[i] + app[i] + (i ? 0 : E));
      const sol = emp.map((e, i) => res[i] - e), T = []; sol.reduce((a, s, i) => (T[i] = a + s), t0);
      return {
        enonce: [cap(company(r)) + ' prépare son plan de financement (en euros) :',
          table(['Prévisions', 'Année 1', 'Année 2', 'Année 3'], [['Investissements', ...inv], ['Augmentation du BFR', ...bfr], ['Dividendes versés', ...div], ['Capacité d\'autofinancement', ...caf], ['Cessions d\'immobilisations', ...ces], ['Augmentation de capital', ...app]]),
          'Un emprunt de ' + eur(E) + ' est souscrit au début de l\'année 1, remboursable en ' + n + ' amortissements constants ; le premier remboursement a lieu au début de l\'année 2. La CAF tient déjà compte des intérêts. Trésorerie nette de départ : ' + eur(t0) + '.'],
        fields: [num('Total des emplois de l\'année 1', emp[0]), num('Total des ressources de l\'année 1', res[0]), num('Trésorerie à la fin de l\'année 1', T[0]), num('Trésorerie à la fin de l\'année 2', T[1]), num('Trésorerie à la fin de l\'année 3', T[2])],
        solution: [
          table(['Plan de financement', 'Année 1', 'Année 2', 'Année 3'], [['Investissements', ...inv], ['Augmentation du BFR', ...bfr], ['Dividendes', ...div], ['Remboursement d\'emprunt', ...rem], ['**Total des emplois**', ...emp], ['CAF', ...caf], ['Cessions', ...ces], ['Augmentation de capital', ...app], ['Emprunt', E, 0, 0], ['**Total des ressources**', ...res], ['Solde de l\'année', ...sol], ['Trésorerie initiale', t0, T[0], T[1]]], { foot: ['Trésorerie finale', ...T] }),
          Math.min(...T) < 0 ? 'La trésorerie devient négative : le plan n\'est pas équilibré. Il faut augmenter les ressources stables (emprunt, apport), étaler l\'investissement ou réduire le BFR.' : 'La trésorerie reste positive chaque année : le plan est équilibré.',
        ],
      };
    },
  },
  {
    id: 'g6-budget-tresorerie', ue: 6, ch: '4.1', title: 'Budget de trésorerie avec TVA', level: 3,
    make(r) {
      const k = 1000, V = [r.int(80, 160), r.int(80, 160), r.int(80, 160)].map((x) => x * k), A = V.map((v) => Math.round(v * r.int(40, 55) / 100 / k) * k), p = r.pick([0.2, 0.3, 0.4]), sal = r.int(14, 28) * k, fg = r.int(4, 10) * k, t0 = r.int(-10, 30) * k;
      const enc = p * V[1] * 1.2 + (1 - p) * V[0] * 1.2, enc3 = p * V[2] * 1.2 + (1 - p) * V[1] * 1.2, dec2 = A[0] * 1.2 + sal + fg, tva1 = 0.2 * (V[0] - A[0]), tva2 = 0.2 * (V[1] - A[1]), T2 = t0 + enc - dec2 - tva1, T3 = T2 + enc3 - A[1] * 1.2 - sal - fg - tva2;
      return {
        enonce: ['Une entreprise de négoce au régime réel normal mensuel prépare ses budgets de février et mars (montants HT, TVA à 20 %) :', table(['', 'Janvier', 'Février', 'Mars'], [['Ventes HT', ...V], ['Achats HT', ...A]]),
          { ul: ['clients : ' + pct(p) + ' au comptant, le reste à 30 jours ;', 'fournisseurs : 30 jours ;', 'salaires et charges sociales : ' + eur(sal) + ' par mois ; frais généraux sans TVA : ' + eur(fg) + ' par mois, payés au comptant ;', 'TVA du mois payée le mois suivant ;', 'trésorerie au 31 janvier : ' + eur(t0) + '.'] }],
        fields: [num('Encaissements de février', enc), num('TVA à décaisser payée en février', tva1), num('Trésorerie au 28 février', T2), num('Trésorerie au 31 mars', T3)],
        solution: [
          'TVA due au titre de janvier : 20 % × (' + fr(V[0]) + ' − ' + fr(A[0]) + ') = **' + eur(tva1) + '**, payée en février ; au titre de février : ' + eur(tva2) + ', payée en mars.',
          table(['Budget de trésorerie', 'Février', 'Mars'], [['Ventes au comptant (TTC)', p * V[1] * 1.2, p * V[2] * 1.2], ['Ventes à 30 jours (TTC)', (1 - p) * V[0] * 1.2, (1 - p) * V[1] * 1.2], ['**Encaissements**', enc, enc3], ['Fournisseurs (TTC)', A[0] * 1.2, A[1] * 1.2], ['Salaires et charges', sal, sal], ['Frais généraux', fg, fg], ['TVA à décaisser', tva1, tva2], ['**Décaissements**', dec2 + tva1, A[1] * 1.2 + sal + fg + tva2], ['Trésorerie initiale', t0, T2]], { foot: ['Trésorerie finale', T2, T3] }),
          { w: 'Le budget de trésorerie se construit en TTC, aux dates de paiement. La TVA à décaisser se calcule sur les ventes et achats du mois précédent, pas sur les encaissements (il s\'agit ici de biens).' },
        ],
      };
    },
  },
  {
    id: 'g6-escompte', ue: 6, ch: '4.2', title: 'Coût réel de l\'escompte face au découvert', level: 2,
    make(r) {
      const M = r.int(8, 60) * 1000, j = r.pick([30, 40, 45, 60, 75, 90]), t = r.int(45, 80, 5) / 1000, com = r.int(8, 30), td = r.int(70, 125, 5) / 1000;
      const es = M * t * j / 360, ag = es + com, net = M - ag, real = ag * 360 / (net * j), dec = net * td * j / 360, best = ag < dec;
      return {
        enonce: [cap(company(r)) + ' a besoin de trésorerie pendant ' + j + ' jours. Elle peut :', { ul: ['escompter un effet de ' + eur(M) + ' à échéance de ' + j + ' jours : taux d\'escompte ' + pct(t) + ', commission fixe de ' + eur(com) + ' ;', 'utiliser un découvert au taux de ' + pct(td) + ' pour la même somme nette.'] }, 'Année de 360 jours, TVA sur commissions ignorée.'],
        fields: [num('Total des agios d\'escompte', ag, { dec: 2, tol: 0.02 }), num('Somme nette reçue', net, { dec: 2, tol: 0.02 }), num('Taux réel de l\'escompte', 100 * real, { unit: '%', dec: 2, tol: 0.02 }), num('Coût du découvert pour la même somme', dec, { dec: 2, tol: 0.2 }), choice('Solution la moins chère', ['Escompte', 'Découvert'], best ? 0 : 1)],
        solution: [
          'Escompte : ' + fr(M) + ' × ' + pct(t) + ' × ' + j + ' / 360 = ' + eur(es, 2) + ' ; avec la commission, agios = **' + eur(ag, 2) + '**.',
          'Net reçu : **' + eur(net, 2) + '**.',
          'Taux réel : ' + fr(ag, 2) + ' × 360 / (' + fr(net, 2) + ' × ' + j + ') = **' + pct(real) + '**. Il dépasse le taux affiché, car l\'intérêt se rapporte à la somme réellement reçue et la commission s\'ajoute.',
          'Découvert : ' + fr(net, 2) + ' × ' + pct(td) + ' × ' + j + ' / 360 = **' + eur(dec, 2) + '**.',
          'La solution la moins chère est **' + (best ? 'l\'escompte' : 'le découvert') + '**.',
        ],
      };
    },
  },
  {
    id: 'g6-court-terme', ue: 6, ch: '4.2', title: 'Choisir un financement à court terme sur son coût en euros', level: 2,
    make(r) {
      const B = r.int(20, 90) * 1000, j = r.pick([30, 40, 45, 60, 75]), td = r.int(70, 115, 5) / 1000, cd = r.int(20, 60, 5), tc = r.int(45, 65, 5) / 1000, min = r.pick([60, 90]), fc = r.int(50, 150, 10), days = Math.max(j, min);
      const q = r.pick([0.85, 0.9]), F = Math.ceil(B / q / 1000) * 1000, cf = r.int(8, 18) / 1000, tf = r.int(40, 60, 5) / 1000;
      const a = B * td * j / 360 + cd, b = B * tc * days / 360 + fc, c = F * cf + F * q * tf * j / 360, best = [a, b, c].indexOf(Math.min(a, b, c));
      return {
        enonce: [cap(company(r)) + ' a besoin de ' + eur(B) + ' pendant ' + j + ' jours.', table(['Solution', 'Conditions'], [
          ['Découvert', 'Taux de ' + pct(td) + ', commission de ' + eur(cd)], ['Crédit de trésorerie', 'Taux de ' + pct(tc) + ', durée minimale de ' + min + ' jours, frais de ' + eur(fc)],
          ['Affacturage', 'Factures cédées : ' + eur(F) + ' ; avance de ' + pct(q) + ' ; commission de ' + pct(cf) + ' des factures ; intérêts de ' + pct(tf) + ' sur l\'avance']]), 'Année de 360 jours.'],
        fields: [num('Coût du découvert', a, { dec: 2, tol: 0.05 }), num('Coût du crédit de trésorerie', b, { dec: 2, tol: 0.05 }), num('Coût de l\'affacturage', c, { dec: 2, tol: 0.05 }), choice('Solution la moins chère', ['Découvert', 'Crédit de trésorerie', 'Affacturage'], best)],
        solution: [
          'Découvert : ' + fr(B) + ' × ' + pct(td) + ' × ' + j + ' ÷ 360 + ' + cd + ' = **' + eur(a, 2) + '**.',
          'Crédit : ' + (days > j ? 'la durée minimale s\'applique. ' : '') + fr(B) + ' × ' + pct(tc) + ' × ' + days + ' ÷ 360 + ' + fc + ' = **' + eur(b, 2) + '**.',
          'Affacturage : ' + fr(F) + ' × ' + pct(cf) + ' + ' + fr(F * q) + ' × ' + pct(tf) + ' × ' + j + ' ÷ 360 = **' + eur(c, 2) + '**.',
          'La solution la moins chère est **' + ['le découvert', 'le crédit de trésorerie', 'l\'affacturage'][best] + '**.' + (best === 2 ? '' : ' L\'affacturage coûte plus, mais le factor relance les clients et peut garantir les impayés.'),
        ],
      };
    },
  },
  {
    id: 'g6-risque', ue: 6, ch: '4.3', title: 'Rentabilité espérée et risque d\'une action', level: 2,
    make(r) {
      const p1 = r.int(2, 3) / 10, p3 = r.int(2, 3) / 10, p = [p1, 1 - p1 - p3, p3], R = [r.int(-14, -3), r.int(4, 7), r.int(11, 20)], e = sum(p.map((x, i) => x * R[i])), v = sum(p.map((x, i) => x * (R[i] - e) ** 2)), s = Math.sqrt(v);
      const eb = roundTo(e + r.pick([-1.5, -0.5, 0.5, 1.5]), 1), sb = roundTo(s * r.pick([0.6, 0.75, 1.35, 1.6]), 1), names = ['Mauvaise', 'Normale', 'Bonne'];
      return {
        enonce: ['Rentabilité prévue d\'une action A dans trois situations :', table(['Situation', 'Probabilité', 'Rentabilité'], names.map((x, i) => [x, frx(p[i]), fr(R[i]) + ' %'])), 'Une action B a une rentabilité espérée de ' + frx(eb) + ' % et un écart-type de ' + frx(sb) + ' %.'],
        fields: [num('Rentabilité espérée de A', e, unit('%', 2, 0.02)), num('Variance de A (en %²)', v, unit('', 2, 0.1)), num('Écart-type de A', s, unit('%', 2, 0.02)), choice('Quelle action est la moins risquée ?', ['A', 'B'], s < sb ? 0 : 1)],
        solution: [
          'Espérance : ' + p.map((x, i) => frx(x) + ' × ' + (R[i] < 0 ? '(' + fr(R[i]) + ')' : fr(R[i]))).join(' + ') + ' = **' + frx(e) + ' %**.',
          table(['Situation', 'Écart à la moyenne', 'Écart² × probabilité'], names.map((x, i) => [x, R[i] - e, p[i] * (R[i] - e) ** 2]), { foot: ['Variance', '', v], dec: 2 }),
          'Écart-type : racine carrée de ' + frx(v) + ' = **' + frx(s) + ' %**.',
          'L\'action la moins risquée est celle dont l\'écart-type est le plus faible : **' + (s < sb ? 'A' : 'B') + '**.' + ((s < sb) === (e > eb) ? ' Elle a aussi la meilleure rentabilité espérée : elle domine l\'autre.' : ' L\'autre rapporte plus en moyenne : c\'est le prix du risque.'),
        ],
      };
    },
  },
];
