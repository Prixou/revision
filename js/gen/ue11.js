// Exercices chiffrés de l'UE 11 (contrôle de gestion).
import { cap, choice, company, eur, fr, frx, num, pct, roundTo, table } from './kit.js';

const sum = (list) => list.reduce((a, b) => a + b, 0);
const signed = (x, dec = 0) => (x > 0 ? '+' : '') + fr(x, dec);
const sense = (x) => (x > 0 ? 'défavorable' : 'favorable'); // écart sur coût : réel − préétabli
const unit = (u, dec = 0, tol) => ({ unit: u, dec, tol });

// Fonction de répartition de la loi normale centrée réduite (Abramowitz et Stegun, 26.2.17).
export function normal(t) {
  const x = Math.abs(t), k = 1 / (1 + 0.2316419 * x);
  const p = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
  return t >= 0 ? 1 - p : p;
}

export default [
  {
    id: 'g11-centres', ue: 11, ch: '2.3a', title: 'Centres d\'analyse avec prestations réciproques', level: 2,
    make(r) {
      const x = r.int(20, 60) * 1000, y = r.int(20, 60) * 1000, [ab, ba] = r.pick([[0.1, 0.2], [0.2, 0.1], [0.1, 0.1], [0.05, 0.2]]), PA = x - ba * y, PB = y - ab * x;
      const P = [r.int(20, 60), r.int(90, 200), r.int(30, 80)].map((v) => v * 1000), ka = [0.2, 0.5, 0.3 - ab], kb = [0.1, 0.6, 0.3 - ba], T = P.map((p, i) => p + ka[i] * x + kb[i] * y), uo = [r.int(20, 60) * 100, r.int(30, 80) * 100, r.int(10, 40) * 100], cu = T.map((t, i) => t / uo[i]);
      return {
        enonce: [cap(company(r)) + ' a réparti ses charges indirectes du mois entre deux centres auxiliaires et trois centres principaux :',
          table(['', 'Entretien', 'Énergie', 'Approvisionnement', 'Atelier', 'Distribution'], [['Répartition primaire (€)', PA, PB, ...P], ['Clé de l\'entretien', '', pct(ab), ...ka.map((k) => pct(k))], ['Clé de l\'énergie', pct(ba), '', ...kb.map((k) => pct(k))], ['Nombre d\'unités d\'œuvre', '', '', ...uo]])],
        fields: [num('Total du centre Entretien après prestations réciproques', x), num('Total du centre Énergie après prestations réciproques', y), num('Total du centre Atelier après répartition secondaire', T[1]), num('Coût de l\'unité d\'œuvre de l\'Atelier', cu[1], { dec: 2, tol: 0.02 })],
        solution: [
          'Soit E le total de l\'entretien et N celui de l\'énergie :',
          { f: 'E = ' + fr(PA) + ' + ' + frx(ba) + ' N\nN = ' + fr(PB) + ' + ' + frx(ab) + ' E' },
          'En remplaçant N : E = (' + fr(PA) + ' + ' + frx(ba) + ' × ' + fr(PB) + ') / (1 − ' + frx(ab * ba, 4) + ') = **' + eur(x) + '**, puis N = **' + eur(y) + '**.',
          table(['', 'Approvisionnement', 'Atelier', 'Distribution'], [['Répartition primaire', ...P], ['Entretien', ...ka.map((k) => k * x)], ['Énergie', ...kb.map((k) => k * y)], ['**Total**', ...T], ['Unités d\'œuvre', ...uo]], { foot: ['Coût de l\'unité d\'œuvre', ...cu.map((c) => fr(c, 2))] }),
          'Contrôle : le total des centres principaux (' + fr(sum(T)) + ') est égal au total des charges indirectes (' + fr(PA + PB + sum(P)) + ').',
        ],
      };
    },
  },
  {
    id: 'g11-stocks', ue: 11, ch: '2.3a', title: 'Valorisation des stocks : CUMP et PEPS', level: 1,
    make(r) {
      const q0 = r.int(3, 9) * 100, p0 = r.int(80, 140) / 10, q1 = r.int(8, 20) * 100, p1 = roundTo(p0 + r.int(3, 18) / 10, 1), out = r.int(5, Math.floor((q0 + q1) / 100) - 2) * 100;
      const val = q0 * p0 + q1 * p1, cump = val / (q0 + q1), sf = q0 + q1 - out, peps = out <= q0 ? out * p0 : q0 * p0 + (out - q0) * p1;
      return {
        enonce: ['Mouvements d\'une matière première au cours du mois :', { ul: ['stock initial : ' + fr(q0) + ' kg à ' + eur(p0, 2) + ' le kg ;', 'entrée : ' + fr(q1) + ' kg à ' + eur(p1, 2) + ' le kg (coût d\'achat complet) ;', 'sortie, après cette entrée : ' + fr(out) + ' kg.'] }],
        fields: [num('Coût unitaire moyen pondéré', cump, { dec: 2, tol: 0.011 }), num('Coût des sorties au CUMP', out * cump, { tol: Math.max(8, out * 0.006) }), num('Stock final au CUMP', sf * cump, { tol: Math.max(8, sf * 0.006) }), num('Coût des sorties en PEPS', peps), num('Stock final en PEPS', val - peps)],
        solution: [
          { f: 'CUMP = (valeur du stock initial + valeur des entrées) / (quantité initiale + quantité entrée)' },
          'CUMP = (' + fr(q0 * p0) + ' + ' + fr(q1 * p1) + ') / ' + fr(q0 + q1) + ' = **' + eur(cump, 2) + '** (valeur exacte conservée pour la suite).',
          'Sorties au CUMP : ' + fr(out) + ' × ' + frx(cump, 4) + ' = **' + eur(out * cump) + '** ; stock final : ' + fr(sf) + ' kg, soit **' + eur(sf * cump) + '**.',
          'PEPS (premier entré, premier sorti) : ' + (out <= q0 ? fr(out) + ' kg pris sur le stock initial' : fr(q0) + ' kg à ' + frx(p0) + ' puis ' + fr(out - q0) + ' kg à ' + frx(p1)) + ' = **' + eur(peps) + '** ; stock final : **' + eur(val - peps) + '**.',
          p1 > p0 ? 'Quand les prix montent, le PEPS sort les lots les moins chers : coût des sorties plus faible, stock final plus élevé.' : '',
        ].filter(Boolean),
      };
    },
  },
  {
    id: 'g11-cout-complet', ue: 11, ch: '2.3a', title: 'Du coût d\'achat au résultat analytique', level: 2,
    make(r) {
      const Q = r.int(8, 25) * 100, km = r.pick([1.5, 2, 2.5]), pm = r.int(60, 140) / 10, h = r.pick([0.4, 0.5, 0.75, 1]), th = r.int(24, 34), uo = r.int(14, 32), V = Q - r.int(0, 3) * 100, dist = r.int(3, 8), appro = r.int(5, 15) / 10;
      const ca = pm + appro, cp = km * ca + h * th + h * uo, cr = cp + dist, pv = Math.round(cr * r.int(94, 130) / 100), res = V * (pv - cr);
      return {
        enonce: [cap(company(r)) + ' a fabriqué ' + fr(Q) + ' unités et en a vendu ' + fr(V) + ' à ' + eur(pv) + ' HT, sans stock initial. Données :',
          { ul: ['matière : ' + frx(km) + ' kg par unité, achetée ' + eur(pm, 2) + ' le kg ; frais d\'approvisionnement : ' + eur(appro, 2) + ' par kg ;', 'main-d\'œuvre directe : ' + frx(h) + ' h par unité à ' + eur(th) + ' l\'heure ;', 'atelier : ' + eur(uo) + ' par heure de main-d\'œuvre directe ;', 'distribution : ' + eur(dist) + ' par unité vendue.'] }],
        fields: [num('Coût d\'achat d\'un kg de matière', ca, { dec: 2, tol: 0.011 }), num('Coût de production d\'une unité', cp, { dec: 2, tol: 0.011 }), num('Coût de revient d\'une unité', cr, { dec: 2, tol: 0.011 }), num('Résultat analytique du produit', res, { tol: Math.max(5, V * 0.011) })],
        solution: [
          'Coût d\'achat : ' + fr(pm, 2) + ' + ' + fr(appro, 2) + ' = **' + eur(ca, 2) + '** le kg.',
          table(['Coût unitaire', 'Calcul', 'Montant'], [['Matière', frx(km) + ' × ' + fr(ca, 2), fr(km * ca, 2)], ['Main-d\'œuvre directe', frx(h) + ' × ' + fr(th), fr(h * th, 2)], ['Atelier', frx(h) + ' × ' + fr(uo), fr(h * uo, 2)], ['**Coût de production**', '', fr(cp, 2)], ['Distribution', '', fr(dist, 2)]], { foot: ['Coût de revient', '', fr(cr, 2)] }),
          'Résultat : ' + fr(V) + ' × (' + fr(pv) + ' − ' + fr(cr, 2) + ') = **' + eur(res) + '**.',
          Q > V ? { w: 'Le coût de distribution ne concerne que les unités vendues. Les ' + fr(Q - V) + ' unités restantes sont en stock au coût de production, sans frais de distribution.' } : 'Toute la production est vendue : il n\'y a pas de stock final.',
        ],
      };
    },
  },
  {
    id: 'g11-couts-partiels', ue: 11, ch: '2.3d', title: 'Marge sur coûts spécifiques : faut-il abandonner un produit ?', level: 2,
    make(r) {
      const names = ['A', 'B', 'C'], q = names.map(() => r.int(10, 40) * 100), p = names.map(() => r.int(40, 90)), v = p.map((x) => Math.round(x * r.int(50, 68) / 100)), mcv = q.map((x, i) => x * (p[i] - v[i]));
      const fs = mcv.map((m) => Math.round(m * r.int(25, 60) / 100 / 1000) * 1000), bad = r.int(0, 2), sunk = r.chance(0.4);
      if (sunk) fs[bad] = Math.round(mcv[bad] * r.int(105, 130) / 100 / 1000) * 1000;
      const ms = mcv.map((m, i) => m - fs[i]), fc = Math.round(sum(ms.map((m) => Math.max(m, 0))) * r.int(55, 80) / 100 / 1000) * 1000, res = sum(ms) - fc, sans = res - ms[bad], ca = q.map((x, i) => x * p[i]), part = ca.map((c) => fc * c / sum(ca)), complet = ms[bad] - part[bad];
      return {
        enonce: ['Trois produits, données annuelles :', table(['Produit', 'A', 'B', 'C'], [['Quantités vendues', ...q], ['Prix de vente unitaire', ...p], ['Coût variable unitaire', ...v], ['Charges fixes spécifiques', ...fs]]), 'Charges fixes communes : ' + eur(fc) + ', inchangées si un produit disparaît. Le directeur envisage d\'arrêter le produit ' + names[bad] + ' ; ses charges fixes spécifiques disparaîtraient.'],
        fields: [num('Marge sur coût variable du produit ' + names[bad], mcv[bad]), num('Marge sur coûts spécifiques du produit ' + names[bad], ms[bad]), num('Résultat global actuel', res), num('Résultat global sans le produit ' + names[bad], sans), choice('Décision', ['Garder le produit ' + names[bad], 'Abandonner le produit ' + names[bad]], ms[bad] >= 0 ? 0 : 1)],
        solution: [
          table(['', 'A', 'B', 'C', 'Total'], [['Chiffre d\'affaires', ...ca, sum(ca)], ['Marge sur coût variable', ...mcv, sum(mcv)], ['Charges fixes spécifiques', ...fs, sum(fs)], ['**Marge sur coûts spécifiques**', ...ms, sum(ms)], ['Charges fixes communes', '', '', '', fc]], { foot: ['Résultat', '', '', '', fr(res)] }),
          'Sans le produit ' + names[bad] + ' : ' + fr(res) + ' − (' + fr(ms[bad]) + ') = **' + eur(sans) + '**.',
          ms[bad] >= 0 ? 'La marge sur coûts spécifiques est positive : le produit contribue à couvrir les charges communes. On le **garde**' + (complet < 0 ? ', même si son résultat en coût complet serait négatif (' + eur(complet) + ' avec une répartition des charges communes au prorata du CA).' : '.') : 'La marge sur coûts spécifiques est négative : le produit ne couvre même pas ses propres charges fixes. On l\'**abandonne**, sauf complémentarité commerciale avec les autres.',
        ],
      };
    },
  },
  {
    id: 'g11-imputation', ue: 11, ch: '2.3c', title: 'Imputation rationnelle des charges fixes', level: 1,
    make(r) {
      const N = r.int(10, 40) * 100, k = r.pick([0.7, 0.75, 0.8, 0.85, 0.9, 1.05, 1.1, 1.2]), R = Math.round(N * k), CF = r.int(30, 150) * 1000, cv = r.int(12, 45), imp = CF * k, d = CF - imp;
      return {
        enonce: ['Un atelier a une activité normale de ' + fr(N) + ' pièces par mois. Ce mois-ci, il en a produit ' + fr(R) + '. Charges fixes : ' + eur(CF) + ' ; charges variables : ' + eur(cv) + ' par pièce.'],
        fields: [num('Coefficient d\'imputation rationnelle', k, unit('', 2, 0.006)), num('Charges fixes imputées', imp), num('Différence d\'imputation rationnelle (en valeur absolue)', Math.abs(d)), choice('Cette différence est', ['un mali de sous-activité', 'un boni de suractivité'], d > 0 ? 0 : 1), num('Coût d\'une pièce avec imputation rationnelle', cv + CF / N, { dec: 2, tol: 0.011 }), num('Coût d\'une pièce sans imputation rationnelle', cv + CF / R, { dec: 2, tol: 0.011 })],
        solution: [
          'Coefficient : activité réelle / activité normale = ' + fr(R) + ' / ' + fr(N) + ' = **' + frx(k) + '**.',
          'Charges fixes imputées : ' + fr(CF) + ' × ' + frx(k) + ' = **' + eur(imp) + '**. Différence : ' + eur(Math.abs(d)) + ', soit **' + (d > 0 ? 'un mali de sous-activité' : 'un boni de suractivité') + '**.',
          'Coût avec imputation rationnelle : ' + fr(cv) + ' + ' + fr(imp) + ' / ' + fr(R) + ' = **' + eur(cv + CF / N, 2) + '**, le coût normal.',
          'Coût réel sans imputation : ' + fr(cv) + ' + ' + fr(CF) + ' / ' + fr(R) + ' = **' + eur(cv + CF / R, 2) + '**.',
          'L\'imputation rationnelle donne un coût unitaire indépendant du niveau d\'activité : on peut comparer les périodes et la sous-activité est isolée.',
        ],
      };
    },
  },
  {
    id: 'g11-cout-marginal', ue: 11, ch: '2.3e', title: 'Coût marginal, optimum technique et optimum économique', level: 3,
    make(r) {
      const a = r.pick([0.5, 1, 2]), q0 = r.int(20, 60), b = r.int(10, 40), c = a * q0 * q0, q1 = q0 + r.int(5, 25), p = 2 * a * q1 + b, C = (q) => a * q * q + b * q + c, B = p * q1 - C(q1);
      return {
        enonce: ['Le coût total de production de q centaines d\'articles est, en milliers d\'euros : C(q) = ' + frx(a) + ' q² + ' + fr(b) + ' q + ' + fr(c) + '. Chaque centaine se vend ' + fr(p) + ' milliers d\'euros, quelle que soit la quantité.'],
        fields: [num('Quantité qui minimise le coût moyen (centaines)', q0, unit('', 0, 0.1)), num('Coût moyen minimal (k€ par centaine)', C(q0) / q0, { unit: 'k€', dec: 2, tol: 0.02 }), num('Quantité qui maximise le résultat (centaines)', q1, unit('', 0, 0.1)), num('Résultat maximal', B, { unit: 'k€', dec: 0, tol: 1 })],
        solution: [
          'Coût moyen : CM(q) = ' + frx(a) + ' q + ' + fr(b) + ' + ' + fr(c) + ' / q. Coût marginal (dérivée du coût total) : Cm(q) = ' + frx(2 * a) + ' q + ' + fr(b) + '.',
          'Optimum technique : le coût moyen est minimal quand il est égal au coût marginal : ' + frx(a) + ' q = ' + fr(c) + ' / q, donc q² = ' + fr(c / a) + ' et q = **' + q0 + '**. Coût moyen : **' + frx(C(q0) / q0) + ' k€**.',
          'Optimum économique : résultat maximal quand le coût marginal est égal à la recette marginale, ici le prix : ' + frx(2 * a) + ' q + ' + fr(b) + ' = ' + fr(p) + ', donc q = **' + q1 + '**.',
          'Résultat : ' + fr(p) + ' × ' + q1 + ' − C(' + q1 + ') = ' + fr(p * q1) + ' − ' + frx(C(q1)) + ' = **' + fr(B) + ' k€**.',
        ],
      };
    },
  },
  {
    id: 'g11-commande', ue: 11, ch: '2.3e', title: 'Accepter ou refuser une commande supplémentaire', level: 2,
    make(r) {
      const capa = r.int(30, 60) * 100, act = capa - r.int(6, 14) * 100, cv = r.int(20, 45), CF = r.int(40, 120) * 1000, pv = Math.round(cv * 1.9 + CF / act), n = r.int(3, 6) * 100, po = cv + r.int(-3, 14), sp = r.int(0, 5) * 1000, dr = n * (po - cv) - sp, cu = cv + CF / act;
      return {
        enonce: ['Un atelier peut produire ' + fr(capa) + ' unités par mois et en produit ' + fr(act) + ', vendues ' + eur(pv) + '. Coût variable unitaire : ' + eur(cv) + ' ; charges fixes : ' + eur(CF) + '.', 'Un nouveau client, sur un autre marché, propose d\'acheter ' + fr(n) + ' unités à ' + eur(po) + '.' + (sp ? ' La commande entraînerait ' + eur(sp) + ' de charges fixes supplémentaires.' : ' La commande n\'entraîne aucune charge fixe supplémentaire.')],
        fields: [num('Coût complet unitaire actuel', cu, { dec: 2, tol: 0.011 }), num('Coût marginal d\'une unité de la commande', cv + sp / n, { dec: 2, tol: 0.011 }), num('Variation du résultat si la commande est acceptée', dr), choice('Décision', ['Accepter', 'Refuser'], dr > 0 ? 0 : 1)],
        solution: [
          'La capacité disponible (' + fr(capa - act) + ' unités) suffit : les charges fixes actuelles ne changent pas et ne doivent pas entrer dans la décision.',
          'Coût complet actuel : ' + fr(cv) + ' + ' + fr(CF) + ' / ' + fr(act) + ' = **' + eur(cu, 2) + '**, sans intérêt pour décider.',
          'Coût marginal : ' + fr(cv) + (sp ? ' + ' + fr(sp) + ' / ' + fr(n) : '') + ' = **' + eur(cv + sp / n, 2) + '**.',
          'Résultat supplémentaire : ' + fr(n) + ' × (' + fr(po) + ' − ' + fr(cv) + ')' + (sp ? ' − ' + fr(sp) : '') + ' = **' + eur(dr) + '**.',
          dr > 0 ? 'Le prix proposé dépasse le coût marginal : on **accepte**, à condition que les clients actuels ne réclament pas le même prix.' : 'Le prix proposé ne couvre pas le coût marginal : on **refuse**.',
        ],
      };
    },
  },
  {
    id: 'g11-abc', ue: 11, ch: '2.3b', title: 'Coûts à base d\'activités (ABC)', level: 2,
    make(r) {
      const q = [r.int(40, 90) * 100, r.int(4, 12) * 100], lots = [r.int(5, 12), r.int(14, 30)], ref = [r.int(4, 10), r.int(12, 30)], mh = [r.pick([0.2, 0.25, 0.3]), r.pick([0.3, 0.4, 0.5])];
      const vol = [sum(lots), sum(ref), sum(q.map((x, i) => x * mh[i]))], cu = [r.int(250, 700), r.int(100, 400), r.int(18, 45)], tot = vol.map((v, i) => v * cu[i]);
      const ind = [0, 1].map((i) => lots[i] * cu[0] + ref[i] * cu[1] + q[i] * mh[i] * cu[2]), u = ind.map((x, i) => x / q[i]), trad = sum(tot) / vol[2], ut = mh.map((m) => m * trad);
      return {
        enonce: ['Une entreprise fabrique un produit standard S et un produit sur mesure M. Ses charges indirectes sont analysées par activité :',
          table(['Activité', 'Charges (€)', 'Inducteur'], [['Lancer les séries', tot[0], 'nombre de lots'], ['Gérer les composants', tot[1], 'nombre de références'], ['Usiner', tot[2], 'heures machine']]),
          table(['Données', 'S', 'M'], [['Quantités produites', ...q], ['Nombre de lots', ...lots], ['Nombre de références', ...ref], ['Heures machine par unité', ...mh.map((m) => frx(m))]])],
        fields: [num('Coût de l\'inducteur « lot »', cu[0], { dec: 2, tol: 0.02 }), num('Coût de l\'inducteur « référence »', cu[1], { dec: 2, tol: 0.02 }), num('Coût de l\'heure machine', cu[2], { dec: 2, tol: 0.02 }), num('Charges indirectes par unité de S', u[0], { dec: 2, tol: 0.03 }), num('Charges indirectes par unité de M', u[1], { dec: 2, tol: 0.03 })],
        solution: [
          { f: 'Coût de l\'inducteur = charges de l\'activité / volume total de l\'inducteur' },
          'Lots : ' + fr(tot[0]) + ' / ' + vol[0] + ' = **' + eur(cu[0], 2) + '** ; références : ' + fr(tot[1]) + ' / ' + vol[1] + ' = **' + eur(cu[1], 2) + '** ; heures machine : ' + fr(tot[2]) + ' / ' + fr(vol[2]) + ' = **' + eur(cu[2], 2) + '**.',
          table(['Charges indirectes', 'S', 'M'], [['Lancement', lots[0] * cu[0], lots[1] * cu[0]], ['Composants', ref[0] * cu[1], ref[1] * cu[1]], ['Usinage', q[0] * mh[0] * cu[2], q[1] * mh[1] * cu[2]], ['**Total**', ...ind], ['Quantités', ...q]], { foot: ['Coût unitaire', ...u.map((x) => fr(x, 2))] }),
          'Avec une seule clé (l\'heure machine, ' + eur(trad, 2) + '), on aurait affecté ' + eur(ut[0], 2) + ' à S et ' + eur(ut[1], 2) + ' à M : la méthode classique ' + (ut[1] < u[1] ? 'sous-évalue le produit complexe et surévalue le produit standard (**subventionnement croisé**).' : 'répartit autrement les charges de complexité.'),
        ],
      };
    },
  },
  {
    id: 'g11-cout-cible', ue: 11, ch: '4.2b', title: 'Coût cible et effort de réduction', level: 1,
    make(r) {
      const pttc = r.int(60, 300), ht = pttc / 1.2, m = r.int(12, 30) / 100, cible = ht * (1 - m), est = Math.round(cible * r.int(104, 125) / 100), gap = est - cible;
      return {
        enonce: ['Une étude de marché montre que les clients accepteraient de payer ' + eur(pttc) + ' TTC (TVA à 20 %) un nouveau produit. L\'entreprise veut une marge de ' + pct(m) + ' du prix de vente HT. Le bureau d\'études estime le coût de revient à ' + eur(est) + '.'],
        fields: [num('Prix de vente HT', ht, { dec: 2, tol: 0.011 }), num('Coût cible', cible, { dec: 2, tol: 0.02 }), num('Réduction de coût à trouver', gap, { dec: 2, tol: 0.03 }), num('Réduction en % du coût estimé', 100 * gap / est, { unit: '%', dec: 1, tol: 0.11 })],
        solution: [
          { f: 'Coût cible = prix de vente cible − marge cible' },
          'Prix HT : ' + fr(pttc) + ' / 1,20 = **' + eur(ht, 2) + '**. Marge cible : ' + eur(ht * m, 2) + '.',
          'Coût cible : ' + fr(ht, 2) + ' − ' + fr(ht * m, 2) + ' = **' + eur(cible, 2) + '**.',
          'Écart avec le coût estimé : ' + fr(est) + ' − ' + fr(cible, 2) + ' = **' + eur(gap, 2) + '**, soit ' + pct(gap / est, 1) + ' à trouver par l\'analyse de la valeur (conception, matières, sous-traitance) avant le lancement.',
          'Démarche inverse du coût complet : le prix est donné par le marché, le coût en découle.',
        ],
      };
    },
  },
  {
    id: 'g11-ecart-matiere', ue: 11, ch: '3.3b', title: 'Écarts sur charges directes', level: 1,
    make(r) {
      const Q = r.int(8, 30) * 100, qs = r.pick([1.2, 1.5, 2, 2.5]), ps = r.int(60, 180) / 10, qr = Math.round(Q * qs * r.int(94, 108) / 100), pr = roundTo(ps + r.int(-8, 8) / 10 || ps + 0.3, 1), pre = Q * qs * ps, reel = qr * pr, eq = (qr - Q * qs) * ps, ep = (pr - ps) * qr;
      return {
        enonce: ['Standard : ' + frx(qs) + ' kg de matière par produit, à ' + eur(ps, 2) + ' le kg. Ce mois-ci, l\'atelier a fabriqué ' + fr(Q) + ' produits avec ' + fr(qr) + ' kg payés ' + eur(pr, 2) + ' le kg.', 'Écart = réel − préétabli. Donne chaque écart avec son signe.'],
        fields: [num('Coût préétabli de la production réelle', pre), num('Écart global', reel - pre), num('Écart sur quantités', eq), num('Écart sur prix', ep), choice('L\'écart global est', ['favorable', 'défavorable'], reel - pre > 0 ? 1 : 0)],
        solution: [
          { f: 'Écart sur quantités = (Qr − Qp) × Pp\nÉcart sur prix = (Pr − Pp) × Qr' },
          'Quantité préétablie **pour la production réelle** : ' + fr(Q) + ' × ' + frx(qs) + ' = ' + fr(Q * qs) + ' kg.',
          'Coût préétabli : ' + fr(Q * qs) + ' × ' + fr(ps, 2) + ' = **' + eur(pre) + '** ; coût réel : ' + fr(qr) + ' × ' + fr(pr, 2) + ' = ' + eur(reel) + '. Écart global : **' + signed(reel - pre) + ' €** (' + sense(reel - pre) + ').',
          'Quantités : (' + fr(qr) + ' − ' + fr(Q * qs) + ') × ' + fr(ps, 2) + ' = **' + signed(eq) + ' €** (' + (eq === 0 ? 'nul' : sense(eq)) + ').',
          'Prix : (' + fr(pr, 2) + ' − ' + fr(ps, 2) + ') × ' + fr(qr) + ' = **' + signed(ep) + ' €** (' + sense(ep) + ').',
          'Contrôle : ' + signed(eq) + ' ' + signed(ep) + ' = ' + signed(eq + ep) + '.',
          { w: 'On ne compare jamais le réel au budget initial : on recalcule le coût préétabli pour la production réellement obtenue.' },
        ],
      };
    },
  },
  {
    id: 'g11-ecart-centre', ue: 11, ch: '3.3b', title: 'Écarts sur charges indirectes d\'un centre', level: 3,
    make(r) {
      const An = r.int(20, 60) * 100, cv = r.int(6, 18), cf = r.int(8, 24), CF = An * cf, cs = cv + cf, uo = r.pick([0.5, 1, 2]), Ar = Math.round(An * r.pick([88, 90, 92, 95, 104, 106]) / 100), Q = Math.round(Ar * r.int(94, 104) / 100 / uo / 10) * 10, As = Q * uo;
      const bf = cv * Ar + CF, reel = Math.round(bf * r.int(96, 105) / 100 / 10) * 10, eb = reel - bf, ea = bf - Ar * cs, er = (Ar - As) * cs, g = reel - As * cs;
      return {
        enonce: ['Budget mensuel d\'un atelier pour une activité normale de ' + fr(An) + ' heures machine : charges variables ' + eur(cv * An) + ', charges fixes ' + eur(CF) + '. Standard : ' + frx(uo) + ' heure machine par produit.', 'Réel du mois : ' + fr(Q) + ' produits, ' + fr(Ar) + ' heures machine, charges de ' + eur(reel) + '.', 'Écart = réel − préétabli. Donne chaque écart avec son signe.'],
        fields: [num('Coût standard de l\'heure machine', cs, { dec: 2, tol: 0.011 }), num('Écart global', g), num('Écart sur budget', eb), num('Écart sur activité', ea), num('Écart sur rendement', er)],
        solution: [
          { f: 'Écart sur budget = charges réelles − budget flexible de l\'activité réelle\nÉcart sur activité = budget flexible − activité réelle × coût standard\nÉcart sur rendement = (activité réelle − activité préétablie) × coût standard' },
          'Coût standard : (' + fr(cv * An) + ' + ' + fr(CF) + ') / ' + fr(An) + ' = **' + eur(cs, 2) + '**, dont ' + eur(cv) + ' variable et ' + eur(cf) + ' fixe.',
          'Activité préétablie pour la production réelle : ' + fr(Q) + ' × ' + frx(uo) + ' = ' + fr(As) + ' h ; coût préétabli : ' + eur(As * cs) + '.',
          'Budget flexible : ' + fr(cv) + ' × ' + fr(Ar) + ' + ' + fr(CF) + ' = ' + eur(bf) + '.',
          table(['Écart', 'Calcul', 'Montant'], [['Budget', fr(reel) + ' − ' + fr(bf), signed(eb)], ['Activité', fr(bf) + ' − ' + fr(Ar) + ' × ' + fr(cs), signed(ea)], ['Rendement', '(' + fr(Ar) + ' − ' + fr(As) + ') × ' + fr(cs), signed(er)]], { foot: ['Écart global', fr(reel) + ' − ' + fr(As * cs), signed(g)] }),
          'L\'écart sur activité vient seulement des charges fixes : ' + (Ar < An ? 'l\'activité est inférieure à la normale, une partie des charges fixes n\'est pas absorbée.' : 'l\'activité dépasse la normale, les charges fixes sont mieux absorbées.'),
        ],
      };
    },
  },
  {
    id: 'g11-ecart-ca', ue: 11, ch: '3.3a', title: 'Écart sur chiffre d\'affaires : prix, composition, volume', level: 3,
    make(r) {
      const qb = [r.int(10, 30) * 100, r.int(10, 30) * 100], pb = [r.int(20, 45), r.int(50, 90)], qr = qb.map((q) => Math.round(q * r.int(82, 118) / 100 / 10) * 10), pr = pb.map((p) => p + r.pick([-3, -2, -1, 1, 2, 3]));
      const CB = sum(qb.map((q, i) => q * pb[i])), CR = sum(qr.map((q, i) => q * pr[i])), CP = sum(qr.map((q, i) => q * pb[i])), Tb = sum(qb), Tr = sum(qr), pm = CB / Tb, pmr = CP / Tr, ep = CR - CP, ec = CP - pm * Tr, ev = (Tr - Tb) * pm;
      return {
        enonce: ['Ventes du trimestre d\'une entreprise qui distribue deux modèles :', table(['', 'Quantité prévue', 'Prix prévu', 'Quantité réelle', 'Prix réel'], [0, 1].map((i) => ['Modèle ' + 'XY'[i], qb[i], pb[i], qr[i], pr[i]])), 'Écart = réel − prévu. Donne chaque écart avec son signe.'],
        fields: [num('Écart global sur chiffre d\'affaires', CR - CB), num('Écart sur prix', ep), num('Écart sur composition (mix)', ec, { tol: Math.max(20, Tr * 0.006) }), num('Écart sur volume global', ev, { tol: Math.max(20, Math.abs(Tr - Tb) * 0.012) })],
        solution: [
          'CA prévu : ' + eur(CB) + ' ; CA réel : ' + eur(CR) + ' ; écart global : **' + signed(CR - CB) + ' €**.',
          'Prix : Σ (prix réel − prix prévu) × quantité réelle = ' + fr(CR) + ' − ' + fr(CP) + ' = **' + signed(ep) + ' €**.',
          'Prix moyen prévu : ' + fr(CB) + ' / ' + fr(Tb) + ' = ' + eur(pm, 4) + '. Prix moyen prévu avec la composition réelle : ' + fr(CP) + ' / ' + fr(Tr) + ' = ' + eur(pmr, 4) + '.',
          'Composition : (' + fr(pmr, 4) + ' − ' + fr(pm, 4) + ') × ' + fr(Tr) + ' = **' + signed(ec) + ' €**.',
          'Volume : (' + fr(Tr) + ' − ' + fr(Tb) + ') × ' + fr(pm, 4) + ' = **' + signed(ev) + ' €**.',
          'Contrôle : ' + signed(ep) + ' ' + signed(ec) + ' ' + signed(ev) + ' = ' + signed(CR - CB) + '.',
          { w: 'Sur un chiffre d\'affaires ou une marge, un écart positif est favorable : c\'est l\'inverse des écarts sur coûts.' },
        ],
      };
    },
  },
  {
    id: 'g11-prevision', ue: 11, ch: '3.2a', title: 'Prévision des ventes : tendance et saisonnalité', level: 2,
    make(r) {
      const n = r.pick([5, 6]), a0 = r.int(4, 15), b0 = r.int(90, 220), y = Array.from({ length: n }, (_, i) => b0 + a0 * (i + 1) + r.int(-6, 6)), x = y.map((_, i) => i + 1), mx = sum(x) / n, my = sum(y) / n, sxy = sum(x.map((v, i) => v * y[i])), sxx = sum(x.map((v) => v * v)), a = (sxy - n * mx * my) / (sxx - n * mx * mx), b = my - a * mx, k = n + 1, t = a * k + b, cs = r.pick([0.75, 0.85, 1.1, 1.25, 1.4]);
      return {
        enonce: ['Ventes annuelles d\'un produit (en milliers d\'unités) :', table(['Année', ...x.map(String)], [['Ventes', ...y]]), 'Détermine la droite de tendance y = ax + b par la méthode des moindres carrés, puis la prévision de l\'année ' + k + '. Les ventes du 4e trimestre représentent en moyenne ' + frx(cs) + ' fois celles d\'un trimestre moyen.'],
        fields: [num('Coefficient directeur a', a, unit('', 2, 0.011)), num('Ordonnée à l\'origine b', b, unit('', 2, 0.03)), num('Prévision de l\'année ' + k + ' (milliers d\'unités)', t, unit('', 1, 0.11)), num('Prévision du 4e trimestre de l\'année ' + k, t / 4 * cs, unit('', 1, 0.11))],
        solution: [
          { f: 'a = (Σxy − n·x̄·ȳ) / (Σx² − n·x̄²)     b = ȳ − a·x̄' },
          'x̄ = ' + frx(mx) + ' ; ȳ = ' + frx(my, 4) + ' ; Σxy = ' + fr(sxy) + ' ; Σx² = ' + sxx + '.',
          'a = (' + fr(sxy) + ' − ' + frx(n * mx * my, 2) + ') / (' + sxx + ' − ' + frx(n * mx * mx) + ') = **' + frx(a) + '** ; b = ' + frx(my, 4) + ' − ' + frx(a, 4) + ' × ' + frx(mx) + ' = **' + frx(b) + '**.',
          'Année ' + k + ' : ' + frx(a) + ' × ' + k + ' + ' + frx(b) + ' = **' + frx(t, 1) + '** milliers d\'unités.',
          '4e trimestre : ' + frx(t, 1) + ' / 4 × ' + frx(cs) + ' = **' + frx(t / 4 * cs, 1) + '** milliers d\'unités.',
          { w: 'La somme des coefficients saisonniers trimestriels doit être égale à 4. Sinon, on les corrige avant de prévoir.' },
        ],
      };
    },
  },
  {
    id: 'g11-wilson', ue: 11, ch: '3.2d', title: 'Quantité économique de commande (modèle de Wilson)', level: 2,
    make(r) {
      const D = r.int(20, 90) * 100, cl = r.int(30, 90), pu = r.int(12, 60), tx = r.int(8, 15) / 100, cp = pu * tx, Q = Math.sqrt(2 * D * cl / cp), N = D / Q, cost = Math.sqrt(2 * D * cl * cp), days = r.int(5, 15), ss = r.int(1, 4) * 20, pc = D / 360 * days + ss;
      return {
        enonce: [cap(company(r)) + ' consomme régulièrement ' + fr(D) + ' composants par an, achetés ' + eur(pu) + ' l\'unité. Passer une commande coûte ' + eur(cl) + ' ; posséder le stock coûte ' + pct(tx) + ' de sa valeur moyenne par an.', 'Délai de livraison : ' + days + ' jours ; stock de sécurité : ' + ss + ' unités ; année de 360 jours.'],
        fields: [num('Quantité économique de commande', Q, unit('unités', 0, Math.max(1.5, Q * 0.005))), num('Nombre de commandes par an', N, unit('', 1, 0.11)), num('Coût annuel de gestion du stock (hors stock de sécurité)', cost, { tol: Math.max(2, cost * 0.005) }), num('Stock d\'alerte', pc, unit('unités', 0, 1.1))],
        solution: [
          { f: 'Q* = √(2 × D × Cl / Cp), avec Cl le coût d\'une commande et Cp le coût de possession annuel d\'une unité' },
          'Cp = ' + fr(pu) + ' × ' + pct(tx) + ' = ' + eur(cp, 2) + '. Q* = √(2 × ' + fr(D) + ' × ' + fr(cl) + ' / ' + frx(cp) + ') = **' + fr(Q) + ' unités**.',
          'Commandes par an : ' + fr(D) + ' / ' + fr(Q) + ' = **' + frx(N, 1) + '**, soit une tous les ' + fr(360 / N) + ' jours.',
          'Coût : lancement ' + frx(N, 2) + ' × ' + fr(cl) + ' + possession ' + fr(Q) + ' / 2 × ' + frx(cp) + ' = **' + eur(cost) + '** (les deux parts sont égales à l\'optimum).',
          'Stock d\'alerte : consommation pendant le délai (' + fr(D) + ' / 360 × ' + days + ') + stock de sécurité = **' + fr(pc) + ' unités**.',
        ],
      };
    },
  },
  {
    id: 'g11-programme', ue: 11, ch: '3.2b', title: 'Programme de production optimal (deux contraintes)', level: 3,
    make(r) {
      const x = r.int(3, 9) * 10, y = r.int(3, 9) * 10, [a1, b1, a2, b2] = r.pick([[3, 1, 1, 2], [2, 1, 1, 3], [4, 2, 1, 2], [3, 2, 1, 2], [2, 1, 1, 2]]), H1 = a1 * x + b1 * y, H2 = a2 * x + b2 * y;
      // pente de la marge strictement comprise entre celles des deux contraintes : l'optimum est leur intersection
      const lo = a2 / b2, hi = a1 / b1, my = r.int(4, 9) * 10, mx = Math.round(my * (lo + (hi - lo) * r.int(35, 65) / 100)), M = mx * x + my * y, CF = Math.round(M * r.int(50, 85) / 100 / 100) * 100;
      const X1 = Math.min(H1 / a1, H2 / a2), Y1 = Math.min(H1 / b1, H2 / b2);
      return {
        enonce: ['Un atelier fabrique deux produits, P et R.', table(['', 'P', 'R', 'Disponible'], [['Heures d\'assemblage par unité', a1, b1, H1], ['Heures de finition par unité', a2, b2, H2], ['Marge sur coût variable unitaire (€)', mx, my, '']]), 'Le marché peut absorber toute la production. Charges fixes : ' + eur(CF) + '. Quel programme maximise le résultat ?'],
        fields: [num('Quantité de P', x, unit('', 0, 0.1)), num('Quantité de R', y, unit('', 0, 0.1)), num('Marge sur coût variable maximale', M), num('Résultat maximal', M - CF)],
        solution: [
          { f: 'Contraintes : ' + a1 + 'P + ' + (b1 > 1 ? b1 : '') + 'R ≤ ' + H1 + ' ; ' + (a2 > 1 ? a2 : '') + 'P + ' + b2 + 'R ≤ ' + H2 + ' ; P ≥ 0 ; R ≥ 0\nMarge à maximiser : ' + mx + 'P + ' + my + 'R' },
          'L\'optimum est à un sommet de la zone des solutions possibles. Intersection des deux contraintes saturées : P = **' + x + '** et R = **' + y + '**.',
          table(['Sommet (P ; R)', 'Marge sur coût variable'], [['(' + frx(X1) + ' ; 0)', mx * X1], ['(0 ; ' + frx(Y1) + ')', my * Y1], ['(' + x + ' ; ' + y + ')', M]]),
          'Le meilleur sommet est (' + x + ' ; ' + y + ') : marge **' + eur(M) + '**, résultat ' + fr(M) + ' − ' + fr(CF) + ' = **' + eur(M - CF) + '**. Les deux ateliers sont en plein emploi.',
        ],
      };
    },
  },
  {
    id: 'g11-goulot', ue: 11, ch: '3.2b', title: 'Choix des productions avec un goulot d\'étranglement', level: 2,
    make(r) {
      const n = ['A', 'B', 'C'];
      let m, h, k;
      do { m = n.map(() => r.int(12, 48)); h = n.map(() => r.pick([0.5, 1, 1.5, 2])); k = m.map((x, i) => x / h[i]); } while (new Set(k.map((v) => roundTo(v, 1))).size < 3 || Math.max(...m) === m[k.indexOf(Math.max(...k))]);
      const d = n.map(() => r.int(4, 14) * 100), need = sum(d.map((x, i) => x * h[i])), H = Math.round(need * r.int(60, 80) / 100 / 100) * 100, order = [0, 1, 2].sort((a, b) => k[b] - k[a]), q = [0, 0, 0];
      let left = H;
      order.forEach((i) => { q[i] = Math.min(d[i], left / h[i]); left -= q[i] * h[i]; });
      const M = sum(q.map((x, i) => x * m[i])), last = order.find((i) => q[i] < d[i]);
      return {
        enonce: ['Trois produits passent sur la même machine, limitée à ' + fr(H) + ' heures par mois.', table(['', ...n], [['Marge sur coût variable unitaire (€)', ...m], ['Heures machine par unité', ...h.map((x) => frx(x))], ['Demande mensuelle', ...d]]), 'Quel programme maximise le résultat ?'],
        fields: [...n.map((x, i) => num('Marge par heure machine de ' + x, k[i], { dec: 2, tol: 0.011 })), choice('Produit à fabriquer en priorité', n, order[0]), num('Quantité produite de ' + n[last], q[last], unit('unités', 0, 1)), num('Marge sur coût variable totale', M, { tol: Math.max(2, M * 0.001) })],
        solution: [
          'Toute la demande exigerait ' + fr(need) + ' heures : la machine est le facteur rare. On classe les produits selon la **marge par unité de facteur rare**, pas selon la marge unitaire.',
          table(['', ...n], [['Marge par heure', ...k.map((x) => fr(x, 2))], ['Rang', ...n.map((_, i) => String(order.indexOf(i) + 1))]]),
          { ol: order.map((i) => n[i] + ' : ' + fr(q[i]) + ' unités, soit ' + frx(q[i] * h[i]) + ' h' + (q[i] < d[i] ? (q[i] ? ' (demande non satisfaite en totalité)' : ' (plus d\'heures disponibles)') : ' (demande satisfaite)')) },
          'Marge totale : ' + order.filter((i) => q[i]).map((i) => fr(q[i]) + ' × ' + m[i]).join(' + ') + ' = **' + eur(M) + '**.',
        ],
      };
    },
  },
  {
    id: 'g11-budget-production', ue: 11, ch: '3.1', title: 'Budget de production et d\'approvisionnement', level: 2,
    make(r) {
      const v = [r.int(8, 20), r.int(8, 20), r.int(8, 20)].map((x) => x * 100), p = r.pick([0.2, 0.25, 0.3, 0.5]), si = r.int(2, 5) * 100, sf1 = p * v[1], sf2 = p * v[2], q1 = v[0] + sf1 - si, q2 = v[1] + sf2 - sf1, km = r.pick([2, 3, 1.5]), smi = r.int(5, 12) * 100, smf = r.int(5, 12) * 100, ach = q1 * km + smf - smi, pm = r.int(4, 15);
      return {
        enonce: ['Prévisions d\'une entreprise industrielle :', table(['Mois', 'Janvier', 'Février', 'Mars'], [['Ventes prévues (unités)', ...v]]), { ul: ['stock de produits finis au 1er janvier : ' + fr(si) + ' ; à la fin de chaque mois, il doit couvrir ' + pct(p) + ' des ventes du mois suivant ;', 'matière : ' + frx(km) + ' kg par produit, à ' + eur(pm) + ' le kg ;', 'stock de matière : ' + fr(smi) + ' kg au 1er janvier, ' + fr(smf) + ' kg souhaités au 31 janvier.'] }],
        fields: [num('Production de janvier', q1, unit('unités')), num('Production de février', q2, unit('unités')), num('Achats de matière de janvier, en kg', ach, unit('kg')), num('Budget des achats de janvier', ach * pm)],
        solution: [
          { f: 'Production = ventes + stock final souhaité − stock initial\nAchats = consommation + stock final souhaité − stock initial' },
          'Janvier : ' + fr(v[0]) + ' + ' + fr(sf1) + ' − ' + fr(si) + ' = **' + fr(q1) + ' unités**.',
          'Février : ' + fr(v[1]) + ' + ' + fr(sf2) + ' − ' + fr(sf1) + ' = **' + fr(q2) + ' unités**.',
          'Matière consommée en janvier : ' + fr(q1) + ' × ' + frx(km) + ' = ' + fr(q1 * km) + ' kg. Achats : ' + fr(q1 * km) + ' + ' + fr(smf) + ' − ' + fr(smi) + ' = **' + fr(ach) + ' kg**, soit **' + eur(ach * pm) + '**.',
        ],
      };
    },
  },
  {
    id: 'g11-cession', ue: 11, ch: '4.4b', title: 'Prix de cession interne : zone de négociation', level: 3,
    make(r) {
      const cA = r.int(20, 50), pA = cA + r.int(10, 30), full = r.chance(0.5), eco = r.int(1, 5), cB = r.int(15, 40), pB = cA + cB + r.int(12, 55), pe = pA + r.int(-4, 6), min = full ? pA - eco : cA, max = Math.min(pe, pB - cB), deal = max >= min;
      return {
        enonce: ['La division Amont fabrique un composant au coût variable de ' + eur(cA) + '. Elle le vend ' + eur(pA) + ' à l\'extérieur, avec ' + eur(eco) + ' de frais de vente variables en plus, évités en cas de vente interne. ' + (full ? 'Elle travaille à pleine capacité et vend tout ce qu\'elle produit.' : 'Elle a des capacités inutilisées et ne peut pas vendre davantage à l\'extérieur.'), 'La division Aval a besoin de ce composant. Elle peut l\'acheter ' + eur(pe) + ' à un fournisseur extérieur, y ajoute ' + eur(cB) + ' de coûts variables et vend le produit fini ' + eur(pB) + '.'],
        fields: [num('Prix minimum acceptable pour Amont', min), num('Prix maximum acceptable pour Aval', max), choice('Un échange interne est-il possible ?', ['Oui', 'Non'], deal ? 0 : 1)],
        solution: [
          { f: 'Prix minimum du vendeur = coût variable + marge perdue sur les ventes externes' },
          full ? 'Pleine capacité : chaque unité cédée fait perdre une vente externe. Marge perdue : ' + fr(pA) + ' − ' + fr(cA) + ' − ' + fr(eco) + ' = ' + eur(pA - cA - eco) + '. Minimum : ' + fr(cA) + ' + ' + fr(pA - cA - eco) + ' = **' + eur(min) + '**.' : 'Capacité disponible : aucune vente externe n\'est perdue. Le minimum est le coût variable : **' + eur(min) + '**.',
          'Pour Aval, le maximum est le plus petit de deux montants : le prix du fournisseur extérieur (' + eur(pe) + ') et ce que le produit fini permet de payer (' + fr(pB) + ' − ' + fr(cB) + ' = ' + eur(pB - cB) + '). Maximum : **' + eur(max) + '**.',
          deal ? 'Le maximum d\'Aval atteint ou dépasse le minimum d\'Amont : tout prix entre ' + eur(min) + ' et ' + eur(max) + ' convient aux deux divisions et sert l\'intérêt du groupe.' : 'Le maximum d\'Aval est inférieur au minimum d\'Amont : l\'échange interne n\'a pas d\'intérêt pour le groupe.',
        ],
      };
    },
  },
  {
    id: 'g11-loi-normale', ue: 11, ch: '2.1b', title: 'Demande aléatoire et loi normale', level: 3,
    make(r) {
      const m = r.int(20, 80) * 100, s = r.int(2, 6) * 100, t = r.pick([-1.5, -1.2, -1, -0.8, -0.5, 0.5, 0.8, 1, 1.2]), sr = m + t * s, mu = r.int(8, 25), CF = sr * mu, p = 1 - normal(t), [z, lvl] = r.pick([[1.645, 95], [1.96, 97.5], [2.33, 99]]), stock = m + z * s, ts = [...new Set([0.5, 0.8, 1, 1.2, 1.5])];
      return {
        enonce: ['La demande annuelle d\'un produit suit une loi normale de moyenne ' + fr(m) + ' unités et d\'écart-type ' + fr(s) + '. Marge sur coût variable unitaire : ' + eur(mu) + ' ; charges fixes : ' + eur(CF) + '.', table(['t', ...ts.map((x) => frx(x)), frx(z, 3)], [['Π(t)', ...ts.map((x) => fr(normal(x), 4)), fr(lvl / 100, 3)]])],
        fields: [num('Seuil de rentabilité en quantité', sr, unit('unités')), num('Probabilité que le résultat soit positif', 100 * p, unit('%', 2, 0.06)), num('Quantité à prévoir pour satisfaire la demande avec une probabilité de ' + frx(lvl) + ' %', stock, unit('unités', 0, 3))],
        solution: [
          'Seuil : ' + fr(CF) + ' / ' + fr(mu) + ' = **' + fr(sr) + ' unités**.',
          'P(demande > ' + fr(sr) + ') = P(T > (' + fr(sr) + ' − ' + fr(m) + ') / ' + fr(s) + ') = P(T > ' + frx(t) + ').',
          t < 0 ? 'Par symétrie, P(T > ' + frx(t) + ') = Π(' + frx(-t) + ') = **' + pct(p) + '**.' : 'P(T > ' + frx(t) + ') = 1 − Π(' + frx(t) + ') = 1 − ' + fr(normal(t), 4) + ' = **' + pct(p) + '**.',
          'Pour ' + frx(lvl) + ' %, t = ' + frx(z, 3) + ' : ' + fr(m) + ' + ' + frx(z, 3) + ' × ' + fr(s) + ' = **' + fr(stock) + ' unités**.',
        ],
      };
    },
  },
  {
    id: 'g11-masse-salariale', ue: 11, ch: '3.2e', title: 'Masse salariale : effets niveau, masse et report', level: 2,
    make(r) {
      const M0 = r.int(40, 150) * 12000, a = r.int(10, 30, 5) / 1000, b = r.int(10, 30, 5) / 1000, [m1, l1] = r.pick([[3, 'avril'], [2, 'mars'], [4, 'mai']]), [m2, l2] = r.pick([[9, 'octobre'], [8, 'septembre'], [6, 'juillet']]), s = M0 / 12, d = s * (1 + a) * (1 + b);
      const MN = m1 * s + (m2 - m1) * s * (1 + a) + (12 - m2) * d, niv = d / s - 1, mas = MN / M0 - 1, rep = 12 * d / MN - 1;
      return {
        enonce: ['La masse salariale de l\'année N − 1 est de ' + eur(M0) + ', sans aucune augmentation pendant l\'année. En N, les salaires augmentent de ' + pct(a) + ' au 1er ' + l1 + ', puis de ' + pct(b) + ' au 1er ' + l2 + '. L\'effectif ne change pas.'],
        fields: [num('Effet en niveau de l\'année N', 100 * niv, unit('%', 2, 0.011)), num('Masse salariale de l\'année N', MN), num('Effet en masse de l\'année N', 100 * mas, unit('%', 2, 0.011)), num('Effet report de N sur N + 1', 100 * rep, unit('%', 2, 0.011))],
        solution: [
          'Masse mensuelle de N − 1 : ' + fr(M0) + ' / 12 = ' + eur(s) + '.',
          { f: 'Effet en niveau = salaire de décembre N / salaire de décembre N − 1 − 1\nEffet en masse = masse N / masse N − 1 − 1\nEffet report = (12 × salaire de décembre N) / masse N − 1' },
          'Niveau : 1,' + String(Math.round(1000 * a)).padStart(3, '0') + ' × 1,' + String(Math.round(1000 * b)).padStart(3, '0') + ' − 1 = **' + pct(niv) + '**.',
          'Masse de N : ' + m1 + ' mois à ' + fr(s) + ', ' + (m2 - m1) + ' mois à ' + fr(s * (1 + a)) + ', ' + (12 - m2) + ' mois à ' + fr(d) + ' = **' + eur(MN) + '**, soit un effet en masse de **' + pct(mas) + '**.',
          'Report : même sans nouvelle augmentation, la masse de N + 1 sera de 12 × ' + fr(d) + ' = ' + eur(12 * d) + ', soit **' + pct(rep) + '** de plus qu\'en N.',
          'Contrôle : (1 + effet en masse) × (1 + effet report) = 1 + effet en niveau, car il n\'y a pas eu d\'augmentation en N − 1.',
        ],
      };
    },
  },
];
