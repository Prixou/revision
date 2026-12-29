// Exercices chiffrés de l'UE 11, parties 3 et 4 : prévisions, écarts, qualité et performance.
import { cap, choice, company, eur, fr, frx, normal, num, pct, roundTo, signed, sum, table, unit } from './kit.js';

const sense = (x) => (x > 0 ? 'défavorable' : 'favorable'); // écart sur coût : réel − préétabli

// Ordonnancement (méthode MPM). Réseaux : { tâche: 'tâches antérieures' }, dans un ordre où les antérieures viennent d'abord.
const NETS = [
  { A: '', B: 'A', C: 'A', D: 'B', E: 'BC', F: 'DE' },
  { A: '', B: '', C: 'A', D: 'AB', E: 'C', F: 'D', G: 'EF' },
  { A: '', B: 'A', C: 'A', D: 'B', E: 'C', F: 'BC', G: 'DEF' },
  { A: '', B: 'A', C: 'B', D: 'A', E: 'D', F: 'B', G: 'CEF' },
];
function schedule(net, du) {
  const id = Object.keys(net), next = Object.fromEntries(id.map((x) => [x, id.filter((y) => net[y].includes(x))])), early = {}, late = {}, total = {}, free = {}, paths = [];
  id.forEach((x) => { early[x] = Math.max(0, ...net[x].split('').filter(Boolean).map((a) => early[a] + du[a])); });
  const end = Math.max(...id.map((x) => early[x] + du[x]));
  id.slice().reverse().forEach((x) => { late[x] = Math.min(...(next[x].length ? next[x].map((y) => late[y]) : [end])) - du[x]; });
  id.forEach((x) => { total[x] = late[x] - early[x]; free[x] = Math.min(...(next[x].length ? next[x].map((y) => early[y]) : [end])) - early[x] - du[x]; });
  const walk = (x, path, length) => { const l = length + du[x], w = path ? path + ' – ' + x : x; if (next[x].length) next[x].forEach((y) => walk(y, w, l)); else paths.push({ path: w, length: l }); };
  id.filter((x) => !net[x]).forEach((x) => walk(x, '', 0));
  return { early, late, total, free, end, paths };
}

export default [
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
    id: 'g11-ajustement', ue: 11, ch: '3.2a', title: 'Ajustement exponentiel : taux de croissance et prévision', level: 3,
    make(r) {
      const g0 = r.int(6, 30) / 100, B0 = r.int(50, 200), x = [1, 2, 3, 4, 5], y = x.map((i) => Math.round(B0 * (1 + g0) ** i * (1 + r.int(-2, 2) / 100))), ln = y.map((v) => roundTo(Math.log(v), 4)), m = sum(ln) / 5, s = sum(x.map((v, i) => v * ln[i])), a = (s - 15 * m) / 10, b = m - 3 * a, A = Math.exp(a), B = Math.exp(b), f = Math.exp(6 * a + b);
      return {
        enonce: ['Le nombre d\'abonnés d\'un service en ligne progresse à un rythme proche d\'un taux constant. On l\'ajuste par la fonction y = B × A^x.', table(['Année x', ...x.map(String)], [['Abonnés y', ...y], ['ln y', ...ln.map((v) => fr(v, 4))]])],
        fields: [num('Pente de la droite d\'ajustement de ln y (ln A)', a, unit('', 4, 0.0006)), num('Taux de croissance annuel', 100 * (A - 1), unit('%', 1, 0.11)), num('Prévision de l\'année 6', f, unit('abonnés', 0, Math.max(2, f * 0.004)))],
        solution: [
          { f: 'y = B × A^x   donc   ln y = x × ln A + ln B : une droite' },
          'Moyennes : x̄ = 3 ; moyenne de ln y = ' + fr(m, 4) + '. Σ x·ln y = ' + fr(s, 4) + ' ; Σx² = 55.',
          'ln A = (' + fr(s, 4) + ' − 5 × 3 × ' + fr(m, 4) + ') / (55 − 45) = **' + fr(a, 4) + '**, donc A = e^' + fr(a, 4) + ' = ' + fr(A, 4) + ' : croissance de **' + pct(A - 1, 1) + '** par an.',
          'ln B = ' + fr(m, 4) + ' − 3 × ' + fr(a, 4) + ' = ' + fr(b, 4) + ', donc B = ' + fr(B, 2) + '.',
          'Année 6 : ' + fr(B, 2) + ' × ' + fr(A, 4) + '^6 = **' + fr(f) + ' abonnés**.',
          'À critiquer : une croissance à taux constant ne dure pas. Le marché finit par se saturer et les concurrents réagissent.',
        ],
      };
    },
  },
  {
    id: 'g11-lissage', ue: 11, ch: '3.2a', title: 'Lissage exponentiel', level: 1,
    make(r) {
      const al = r.pick([0.2, 0.3, 0.4, 0.6, 0.7]), p1 = r.int(30, 90) * 10, o = [0, 1, 2].map(() => p1 + r.int(-12, 14) * 5), p2 = al * o[0] + (1 - al) * p1, p3 = al * o[1] + (1 - al) * p2, p4 = al * o[2] + (1 - al) * p3, d = (x) => frx(x, 2);
      return {
        enonce: ['Un magasin prévoit ses ventes mensuelles par lissage exponentiel, avec α = ' + frx(al) + '. La prévision de janvier était de ' + fr(p1) + ' unités.', table(['Mois', 'Janvier', 'Février', 'Mars'], [['Ventes réelles', ...o]])],
        fields: [num('Prévision de février', p2, unit('unités', 1, 0.11)), num('Prévision de mars', p3, unit('unités', 1, 0.11)), num('Prévision d\'avril', p4, unit('unités', 1, 0.11)), choice('Avec un α plus élevé, la prévision serait', ['plus réactive aux dernières ventes', 'plus stable'], 0)],
        solution: [
          { f: 'Prévision suivante = α × vente réelle + (1 − α) × prévision précédente' },
          'Février : ' + frx(al) + ' × ' + fr(o[0]) + ' + ' + frx(1 - al) + ' × ' + fr(p1) + ' = **' + d(p2) + '**.',
          'Mars : ' + frx(al) + ' × ' + fr(o[1]) + ' + ' + frx(1 - al) + ' × ' + d(p2) + ' = **' + d(p3) + '**.',
          'Avril : ' + frx(al) + ' × ' + fr(o[2]) + ' + ' + frx(1 - al) + ' × ' + d(p3) + ' = **' + d(p4) + '**.',
          'Un α proche de 1 suit vite les dernières ventes, mais aussi les accidents. Un α proche de 0 donne une prévision stable, mais en retard sur les vrais changements.',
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
    id: 'g11-mpm', ue: 11, ch: '3.2c', title: 'Méthode MPM : dates, marges et chemin critique', level: 2,
    make(r) {
      const net = r.pick(NETS), id = Object.keys(net);
      let du, p, crit, T;
      do {
        du = Object.fromEntries(id.map((x) => [x, r.int(2, 9)]));
        p = schedule(net, du);
        crit = p.paths.filter((w) => w.length === p.end);
        T = r.pick(id.filter((x) => p.total[x] > 0));
      } while (crit.length !== 1 || !T);
      const others = p.paths.filter((w) => w !== crit[0]).slice(0, 3), opts = [crit[0], ...others].map((w) => w.path).sort(), late = p.total[T] + r.int(-1, 3) || 1, slip = Math.max(0, late - p.total[T]);
      return {
        enonce: ['Un projet comprend ' + id.length + ' tâches (durées en jours) :', table(['Tâche', 'Durée', 'Tâches antérieures'], id.map((x) => [x, du[x], net[x].split('').join(', ') || '–']))],
        fields: [num('Durée minimale du projet', p.end, unit('j', 0, 0.1)), choice('Chemin critique', opts, opts.indexOf(crit[0].path)), num('Marge totale de la tâche ' + T, p.total[T], unit('j', 0, 0.1)), num('Marge libre de la tâche ' + T, p.free[T], unit('j', 0, 0.1)), num('Retard du projet si la tâche ' + T + ' prend ' + late + ' jour' + (late > 1 ? 's' : '') + ' de retard', slip, unit('j', 0, 0.1))],
        solution: [
          { f: 'Au plus tôt = maximum (au plus tôt + durée) des antérieures\nAu plus tard = minimum (au plus tard) des suivantes − durée\nMarge totale = au plus tard − au plus tôt\nMarge libre = minimum (au plus tôt) des suivantes − (au plus tôt + durée)' },
          table(['Tâche', 'Au plus tôt', 'Au plus tard', 'Marge totale', 'Marge libre'], id.map((x) => [x, p.early[x], p.late[x], p.total[x], p.free[x]])),
          'Fin du projet : **' + p.end + ' jours**. Tâches de marge totale nulle : chemin critique **' + crit[0].path + '**.',
          'Retard de ' + late + ' jour' + (late > 1 ? 's' : '') + ' sur ' + T + ', pour une marge totale de ' + p.total[T] + ' : ' + (slip ? 'le projet est retardé de **' + slip + ' jour' + (slip > 1 ? 's' : '') + '**.' : 'le projet **n\'est pas retardé**.' + (late > p.free[T] ? ' Mais la marge libre est dépassée : la tâche suivante commencera plus tard.' : '')),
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
    id: 'g11-tarif-degressif', ue: 11, ch: '3.2d', title: 'Modèle de Wilson avec tarif dégressif', level: 3,
    make(r) {
      const D = r.int(20, 90) * 100, cl = r.int(4, 12) * 10, p0 = r.int(10, 50), tx = r.pick([8, 10, 12, 15]) / 100, Q0 = Math.sqrt(2 * D * cl / (p0 * tx)), L = Math.ceil(Q0 * r.int(15, 32) / 10 / 50) * 50, rm = r.pick([1, 2, 3, 4]) / 100, p1 = roundTo(p0 * (1 - rm), 2), cost = (q, p) => D * p + D / q * cl + q / 2 * p * tx, c0 = cost(Q0, p0), c1 = cost(L, p1), Q1 = Math.sqrt(2 * D * cl / (p1 * tx)), tol = { tol: Math.max(6, c0 * 0.0005) };
      return {
        enonce: [cap(company(r)) + ' consomme ' + fr(D) + ' pièces par an. Coût d\'une commande : ' + eur(cl) + '. Coût de possession : ' + pct(tx) + ' du prix d\'achat par an.', 'Prix d\'achat : ' + eur(p0) + ' ; à partir de ' + fr(L) + ' pièces par commande, le fournisseur accorde ' + pct(rm) + ' de remise, soit ' + eur(p1, 2) + ' la pièce.'],
        fields: [num('Quantité économique au prix de base', Q0, unit('pièces', 0, Math.max(1.5, Q0 * 0.005))), num('Coût total annuel avec cette quantité (achats compris)', c0, tol), num('Coût total annuel en commandant ' + fr(L) + ' pièces', c1, tol), choice('Quantité à commander', [fr(Q0) + ' pièces', fr(L) + ' pièces'], c1 < c0 ? 1 : 0)],
        solution: [
          'Prix de base : possession unitaire ' + fr(p0) + ' × ' + pct(tx) + ' = ' + eur(p0 * tx, 2) + '. Q* = √(2 × ' + fr(D) + ' × ' + fr(cl) + ' / ' + frx(p0 * tx) + ') = **' + fr(Q0) + ' pièces**.',
          'Prix remisé : la quantité économique serait de ' + fr(Q1) + ' pièces, en dessous du minimum. On retient donc ' + fr(L) + ' pièces.',
          table(['', fr(Q0) + ' pièces', fr(L) + ' pièces'], [['Achats', D * p0, D * p1], ['Passation', D / Q0 * cl, D / L * cl], ['Possession', Q0 / 2 * p0 * tx, L / 2 * p1 * tx]], { foot: ['Coût total', c0, c1] }),
          c1 < c0 ? 'La remise l\'emporte : commander **' + fr(L) + ' pièces** fait gagner ' + eur(c0 - c1) + ' par an.' : 'Le stock supplémentaire coûte plus cher que la remise : on garde **' + fr(Q0) + ' pièces**.',
          { w: 'Le coût de possession se recalcule avec le nouveau prix, et la comparaison inclut les achats.' },
        ],
      };
    },
  },
  {
    id: 'g11-stock-alerte', ue: 11, ch: '3.2d', title: 'Stock de sécurité et stock d\'alerte en avenir aléatoire', level: 2,
    make(r) {
      const c = r.int(4, 40) * 5, d = r.int(5, 15), m = c * d, s = Math.max(5, Math.round(m * r.int(8, 16) / 100)), [lvl, z] = r.pick([[90, 1.28], [95, 1.645], [97.5, 1.96], [99, 2.33]]), ss = z * s, h = r.int(2, 12), t = r.pick([0.5, 1, 1.5]), T = m + t * s, p = 1 - normal(t);
      return {
        enonce: ['Un magasin vend en moyenne ' + fr(c) + ' unités d\'un article par jour. Le fournisseur livre en ' + d + ' jours. La demande pendant ce délai suit une loi normale d\'écart-type ' + fr(s) + ' unités. Garder une unité en stock coûte ' + eur(h) + ' par an.', table(['t', frx(t), frx(z, 3)], [['Π(t)', fr(normal(t), 4), fr(lvl / 100, 3)]])],
        fields: [num('Demande moyenne pendant le délai', m, unit('unités')), num('Stock de sécurité pour limiter le risque de rupture à ' + frx(100 - lvl) + ' %', ss, unit('unités', 0, 1.1)), num('Stock d\'alerte', m + ss, unit('unités', 0, 1.1)), num('Coût annuel du stock de sécurité', ss * h, { tol: 1.1 * h }), num('Risque de rupture avec un stock d\'alerte de ' + fr(T) + ' unités', 100 * p, unit('%', 1, 0.11))],
        solution: [
          { f: 'Stock de sécurité = t × écart-type de la demande pendant le délai\nStock d\'alerte = demande moyenne pendant le délai + stock de sécurité' },
          'Demande moyenne : ' + fr(c) + ' × ' + d + ' = **' + fr(m) + ' unités**.',
          'Risque de ' + frx(100 - lvl) + ' % : on lit t = ' + frx(z, 3) + '. Stock de sécurité : ' + frx(z, 3) + ' × ' + fr(s) + ' = **' + fr(ss) + ' unités** ; stock d\'alerte : **' + fr(m + ss) + ' unités**.',
          'Coût de cette sécurité : ' + fr(ss) + ' × ' + fr(h) + ' = **' + eur(ss * h) + '** par an.',
          'Alerte à ' + fr(T) + ' unités : t = (' + fr(T) + ' − ' + fr(m) + ') / ' + fr(s) + ' = ' + frx(t) + '. Risque : 1 − ' + fr(normal(t), 4) + ' = **' + pct(p, 1) + '**.',
          'À écrire : le bon niveau de sécurité compare le coût du stock et le coût d\'une vente perdue.',
        ],
      };
    },
  },
  {
    id: 'g11-masse-prevision', ue: 11, ch: '3.2e', title: 'Prévoir la masse salariale avec départs et arrivées', level: 2,
    make(r) {
      const n = r.int(6, 25), s = r.int(18, 32) * 100, a = r.int(10, 25, 5) / 1000, b = r.int(10, 25, 5) / 1000, [m1, l1] = r.pick([[2, 'mars'], [3, 'avril'], [4, 'mai']]), [m2, l2] = r.pick([[8, 'septembre'], [9, 'octobre'], [10, 'novembre']]), i1 = 100 * (1 + a), i2 = i1 * (1 + b), idx = 100 * m1 + i1 * (m2 - m1) + i2 * (12 - m2), base = n * s * idx / 100, gone = i1 * (m2 - 6) + i2 * (12 - m2), save = s * gone / 100, na = r.int(2, 4), z = s + r.int(-3, 4) * 50, add = na * z, tol = { tol: 3 };
      return {
        enonce: ['Un service compte ' + n + ' salariés, payés en moyenne ' + eur(s) + ' bruts par mois au 1er janvier. Augmentations générales : ' + pct(a) + ' au 1er ' + l1 + ', puis ' + pct(b) + ' au 1er ' + l2 + '.', { ul: ['un salarié payé au salaire moyen part le 30 juin et n\'est pas remplacé ;', 'une personne est recrutée pour les ' + na + ' derniers mois de l\'année à ' + eur(z) + ' par mois, sans autre augmentation.'] }],
        fields: [num('Somme des 12 indices mensuels (base 100 en janvier)', idx, unit('', 2, 0.06)), num('Masse salariale annuelle des ' + n + ' salariés, sans mouvement', base, tol), num('Économie liée au départ', save, tol), num('Masse salariale prévue', base - save + add, { tol: 5 })],
        solution: [
          table(['Période', 'Mois', 'Indice', 'Total'], [['Avant le 1er ' + l1, m1, 100, 100 * m1], ['Du 1er ' + l1 + ' au 1er ' + l2, m2 - m1, i1, i1 * (m2 - m1)], ['À partir du 1er ' + l2, 12 - m2, i2, i2 * (12 - m2)]], { foot: ['Total', 12, '', idx], dec: 4 }),
          'Sans mouvement : ' + n + ' × ' + fr(s) + ' × ' + frx(idx / 100, 5) + ' = **' + eur(base) + '**.',
          'Départ : 6 mois non versés, soit ' + (m2 - 6) + ' mois à l\'indice ' + frx(i1, 3) + ' et ' + (12 - m2) + ' mois à l\'indice ' + frx(i2, 3) + '. Économie : ' + fr(s) + ' × ' + frx(gone / 100, 5) + ' = **' + eur(save) + '**.',
          'Arrivée : ' + na + ' × ' + fr(z) + ' = ' + eur(add) + '.',
          'Masse salariale prévue : ' + fr(base) + ' − ' + fr(save) + ' + ' + fr(add) + ' = **' + eur(base - save + add) + '**.',
          { w: 'La seconde augmentation s\'applique au salaire déjà augmenté : ' + frx(i1, 3) + ' × ' + frx(1 + b, 3) + ' = ' + frx(i2, 4) + '.' },
        ],
      };
    },
  },
  {
    id: 'g11-ecart-masse', ue: 11, ch: '3.2e', title: 'Écart sur masse salariale : effectif, structure, taux', level: 3,
    make(r) {
      const n0 = [r.int(3, 10), r.int(12, 40)], s0 = [r.int(36, 60) * 1000, r.int(22, 32) * 1000], n1 = [Math.max(1, n0[0] + r.int(-2, 4)), n0[1] + r.int(-5, 6)], s1 = s0.map((x) => x + r.int(-2, 6) * 250), N0 = sum(n0), N1 = sum(n1), M0 = sum(n0.map((x, i) => x * s0[i])), M1 = sum(n1.map((x, i) => x * s1[i])), P = sum(n1.map((x, i) => x * s0[i])), avg = M0 / N0, e1 = (N1 - N0) * avg, e2 = P - N1 * avg, e3 = M1 - P, tol = { tol: Math.max(30, N1 * 0.6) }, big = [e1, e2, e3].map(Math.abs), C = ['Cadres', 'Employés'];
      return {
        enonce: ['Masse salariale annuelle d\'un établissement :', table(['', 'Effectif prévu', 'Salaire prévu', 'Effectif réel', 'Salaire réel'], C.map((x, i) => [x, n0[i], s0[i], n1[i], s1[i]])), 'Écart = réel − prévu. Donne chaque écart avec son signe.'],
        fields: [num('Écart total', M1 - M0), num('Écart sur effectif global', e1, tol), num('Écart de structure', e2, tol), num('Écart sur taux de salaire', e3), choice('Cause principale (en valeur absolue)', ['effectif global', 'structure', 'taux de salaire'], big.indexOf(Math.max(...big)))],
        solution: [
          'Masse prévue : ' + eur(M0) + ' ; masse réelle : ' + eur(M1) + '. Écart total : **' + signed(M1 - M0) + ' €** (' + sense(M1 - M0) + ').',
          'Salaire moyen prévu : ' + fr(M0) + ' / ' + N0 + ' = ' + eur(avg, 2) + '. Effectif réel aux salaires prévus : ' + eur(P) + '.',
          table(['Sous-écart', 'Calcul', 'Montant'], [['Effectif global', '(' + N1 + ' − ' + N0 + ') × ' + fr(avg, 2), signed(e1)], ['Structure', fr(P) + ' − ' + N1 + ' × ' + fr(avg, 2), signed(e2)], ['Taux de salaire', fr(M1) + ' − ' + fr(P), signed(e3)]], { foot: ['Écart total', '', signed(M1 - M0)] }),
          'La part des cadres passe de ' + pct(n0[0] / N0, 1) + ' à ' + pct(n1[0] / N1, 1) + ' de l\'effectif : ' + (e2 > 0 ? 'la structure devient plus coûteuse.' : e2 < 0 ? 'la structure devient moins coûteuse.' : 'la structure ne change pas.'),
          { w: 'Sur une charge, un écart positif est défavorable pour le résultat. Ce n\'est pas toujours un mauvais signe : un recrutement peut accompagner une hausse d\'activité.' },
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
        fields: [num('Écart global sur chiffre d\'affaires', CR - CB), num('Écart sur prix', ep), num('Écart de composition', ec, { tol: Math.max(20, Tr * 0.006) }), num('Écart sur volume global', ev, { tol: Math.max(20, Math.abs(Tr - Tb) * 0.012) })],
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
    id: 'g11-ecart-marge', ue: 11, ch: '3.3a', title: 'Écart sur marge : marge unitaire, composition, volume', level: 3,
    make(r) {
      const q0 = [r.int(5, 20) * 100, r.int(5, 20) * 100], p0 = [r.int(30, 60), r.int(70, 120)], c = p0.map((p) => Math.round(p * r.int(50, 70) / 100)), q1 = q0.map((q) => Math.round(q * r.int(80, 122) / 1000) * 10), p1 = p0.map((p) => p + r.pick([-4, -3, -2, 0, 1, 2, 3])), m0 = p0.map((p, i) => p - c[i]), m1 = p1.map((p, i) => p - c[i]), M0 = sum(q0.map((q, i) => q * m0[i])), M1 = sum(q1.map((q, i) => q * m1[i])), P = sum(q1.map((q, i) => q * m0[i])), Q0 = sum(q0), Q1 = sum(q1), avg = M0 / Q0, eu = M1 - P, ec = P - Q1 * avg, ev = (Q1 - Q0) * avg, tol = { tol: Math.max(20, Q1 * 0.006) };
      return {
        enonce: ['Une entreprise vend deux articles. La marge se calcule sur le **coût préétabli**, dans le prévu comme dans le réel.', table(['', 'Quantité prévue', 'Prix prévu', 'Quantité réelle', 'Prix réel', 'Coût préétabli'], [0, 1].map((i) => ['Article ' + 'XY'[i], q0[i], p0[i], q1[i], p1[i], c[i]])), 'Écart = réel − prévu. Donne chaque écart avec son signe.'],
        fields: [num('Écart total sur marge', M1 - M0), num('Écart sur marge unitaire', eu), num('Écart de composition', ec, tol), num('Écart sur volume', ev, tol)],
        solution: [
          'Marges unitaires prévues : ' + m0.map((x) => fr(x)).join(' et ') + ' €. Marges unitaires réelles au coût préétabli : ' + m1.map((x) => fr(x)).join(' et ') + ' €.',
          'Marge prévue : ' + eur(M0) + ' ; marge réelle : ' + eur(M1) + '. Écart total : **' + signed(M1 - M0) + ' €**.',
          'Marge unitaire : Σ (marge réelle − marge prévue) × quantité réelle = **' + signed(eu) + ' €**.',
          'Marge moyenne prévue : ' + fr(M0) + ' / ' + fr(Q0) + ' = ' + eur(avg, 4) + '.',
          'Composition : ' + fr(P) + ' − ' + fr(Q1) + ' × ' + fr(avg, 4) + ' = **' + signed(ec) + ' €**.',
          'Volume : (' + fr(Q1) + ' − ' + fr(Q0) + ') × ' + fr(avg, 4) + ' = **' + signed(ev) + ' €**.',
          { w: 'Sur une marge, un écart positif est favorable. Les écarts de coût de production s\'analysent à part : les vendeurs n\'en sont pas responsables.' },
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
    id: 'g11-durabilite', ue: 11, ch: '4.1b', title: 'Indicateurs de durabilité : total et ratio', level: 1,
    make(r) {
      const q = [r.int(20, 90) * 100], e0 = r.int(20, 90) / 1000, em = [Math.round(q[0] * e0)], up = r.pick([-5, 5, 10, 15, 20, 25]), dn = r.int(-14, 4);
      q.push(Math.round(q[0] * (1 + up / 100))); em.push(Math.round(q[1] * e0 * (1 + dn / 100)));
      const w = [r.int(80, 300), 0], rc = [r.int(30, 60) / 100, 0]; w[1] = Math.round(w[0] * r.int(92, 118) / 100); rc[1] = rc[0] + r.int(4, 20) / 100;
      const h = r.int(60, 400) * 1000, acc = r.int(1, 9), i = em.map((x, j) => 1000 * x / q[j]), nr = w.map((x, j) => x * (1 - rc[j]));
      return {
        enonce: ['Données d\'un fabricant de meubles :', table(['', 'Année 1', 'Année 2'], [['Meubles produits', ...q], ['Émissions (tonnes de CO₂)', ...em], ['Déchets (tonnes)', ...w], ['Taux de recyclage (%)', ...rc.map((x) => 100 * x)]]), 'En année 2, les salariés ont travaillé ' + fr(h) + ' heures et subi ' + acc + ' accident' + (acc > 1 ? 's' : '') + ' avec arrêt.'],
        fields: [num('Variation des émissions totales', 100 * (em[1] / em[0] - 1), unit('%', 1, 0.11)), num('Émissions par meuble en année 2', i[1], unit('kg', 2, 0.02)), num('Variation des émissions par meuble', 100 * (i[1] / i[0] - 1), unit('%', 1, 0.15)), num('Déchets non recyclés en année 2', nr[1], unit('tonnes', 1, 0.11)), num('Taux de fréquence des accidents', acc * 1e6 / h, unit('', 2, 0.02))],
        solution: [
          { f: 'Taux de fréquence = accidents avec arrêt × 1 000 000 / heures travaillées' },
          'Émissions totales : ' + fr(em[1]) + ' / ' + fr(em[0]) + ' − 1 = **' + signed(100 * (em[1] / em[0] - 1), 1) + ' %**.',
          'Par meuble : ' + fr(1000 * em[0]) + ' / ' + fr(q[0]) + ' = ' + fr(i[0], 2) + ' kg, puis ' + fr(1000 * em[1]) + ' / ' + fr(q[1]) + ' = **' + fr(i[1], 2) + ' kg**, soit **' + signed(100 * (i[1] / i[0] - 1), 1) + ' %**.',
          'Déchets non recyclés : ' + fr(w[0]) + ' × ' + pct(1 - rc[0]) + ' = ' + frx(nr[0], 1) + ' t, puis ' + fr(w[1]) + ' × ' + pct(1 - rc[1]) + ' = **' + frx(nr[1], 1) + ' t**.',
          'Accidents : ' + acc + ' × 1 000 000 / ' + fr(h) + ' = **' + fr(acc * 1e6 / h, 2) + '**.',
          'À écrire : « ' + (i[1] < i[0] ? (em[1] > em[0] ? 'Chaque meuble pollue moins, mais la hausse de production fait augmenter les émissions totales.' : 'Les émissions baissent à la fois par meuble et au total.') : 'Chaque meuble émet autant ou plus qu\'avant : l\'efficacité ne progresse pas.') + ' »',
        ],
      };
    },
  },
  {
    id: 'g11-qualite', ue: 11, ch: '4.2a', title: 'Coût d\'obtention de la qualité', level: 1,
    make(r) {
      const CA = r.int(8, 60) * 100000, a = [r.int(5, 15), r.int(10, 25), r.int(25, 60), r.int(30, 80)].map((x) => x * 1000), b = [a[0] + r.int(5, 20) * 1000, a[1] + r.int(0, 8) * 1000, Math.round(a[2] * r.int(45, 80) / 100000) * 1000, Math.round(a[3] * r.int(40, 80) / 100000) * 1000], A = sum(a), B = sum(b), L = ['Prévention', 'Évaluation', 'Défaillances internes', 'Défaillances externes'];
      return {
        enonce: ['Une entreprise réalise ' + eur(CA) + ' de chiffre d\'affaires. Elle suit ses coûts liés à la qualité :', table(['', 'Avant le plan', 'Après le plan'], L.map((x, i) => [x, a[i], b[i]]))],
        fields: [num('Coût d\'obtention de la qualité avant le plan', A), num('Part du chiffre d\'affaires avant le plan', 100 * A / CA, unit('%', 2, 0.011)), num('Coût de la non-qualité après le plan', b[2] + b[3]), num('Hausse des dépenses de prévention et d\'évaluation', b[0] + b[1] - a[0] - a[1]), num('Gain net du plan (signe − si perte)', A - B)],
        solution: [
          { f: 'Coût de la qualité = prévention + évaluation (choisi)\nCoût de la non-qualité = défaillances internes + externes (subi)' },
          table(['', 'Avant', 'Après', 'Variation'], [['Coût de la qualité', a[0] + a[1], b[0] + b[1], signed(b[0] + b[1] - a[0] - a[1])], ['Coût de la non-qualité', a[2] + a[3], b[2] + b[3], signed(b[2] + b[3] - a[2] - a[3])]], { foot: ['Total', A, B, signed(B - A)] }),
          'Avant le plan : ' + fr(A) + ' / ' + fr(CA) + ' = **' + pct(A / CA) + '** du chiffre d\'affaires.',
          A > B ? 'Le plan coûte ' + eur(b[0] + b[1] - a[0] - a[1]) + ' et évite ' + eur(a[2] + a[3] - b[2] - b[3]) + ' de défaillances : gain net de **' + eur(A - B) + '**.' : 'Le plan ne se rembourse pas encore : **' + signed(A - B) + ' €**. Les effets de la prévention arrivent avec retard, il faut suivre l\'année suivante.',
          'Les clients perdus et l\'image abîmée n\'apparaissent pas dans ces chiffres.',
        ],
      };
    },
  },
  {
    id: 'g11-couts-caches', ue: 11, ch: '4.2a', title: 'Chiffrer les coûts cachés de l\'absentéisme', level: 2,
    make(r) {
      const H = r.int(20, 90) * 10, R = Math.round(H * r.int(50, 85) / 1000) * 10, w = r.int(18, 26), x = w + r.int(4, 10), g = r.int(15, 60), wg = r.int(30, 42), mh = r.int(30, 60), c = [R * (x - w), g * wg, (H - R) * mh], T = sum(c), act = Math.round(T * r.int(30, 90) / 100 / 100) * 100, red = r.pick([20, 25, 30, 40, 50]), save = T * red / 100;
      return {
        enonce: ['Un atelier a compté ' + fr(H) + ' heures d\'absence dans l\'année.', { ul: [fr(R) + ' heures ont été remplacées par des intérimaires payés ' + eur(x) + ' l\'heure, contre ' + eur(w) + ' pour un salarié ;', 'le chef d\'atelier a passé ' + g + ' heures à réorganiser le travail (' + eur(wg) + ' l\'heure) ;', 'les autres heures n\'ont pas été remplacées ; une heure de travail rapporte ' + eur(mh) + ' de marge sur coût variable.'] }, 'Un meilleur aménagement des postes coûterait ' + eur(act) + ' et réduirait les absences de ' + red + ' %.'],
        fields: [num('Sursalaire', c[0]), num('Surtemps', c[1]), num('Non-production', c[2]), num('Coût caché total', T), num('Coût caché par heure d\'absence', T / H, { dec: 2, tol: 0.02 }), num('Durée de récupération de l\'investissement', act / save * 12, unit('mois', 1, 0.15))],
        solution: [
          table(['Composante', 'Calcul', 'Coût'], [['Sursalaire', fr(R) + ' × (' + x + ' − ' + w + ')', c[0]], ['Surtemps', g + ' × ' + wg, c[1]], ['Non-production', '(' + fr(H) + ' − ' + fr(R) + ') × ' + mh, c[2]]], { foot: ['Total', '', T] }),
          'Par heure d\'absence : ' + fr(T) + ' / ' + fr(H) + ' = **' + eur(T / H, 2) + '**.',
          'Économie annuelle attendue : ' + fr(T) + ' × ' + red + ' % = ' + eur(save) + '. Récupération : ' + fr(act) + ' / ' + fr(save) + ' × 12 = **' + fr(act / save * 12, 1) + ' mois**.',
          { w: 'Seul le **surcoût** de l\'intérimaire est caché : le salaire normal aurait été payé de toute façon.' },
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
    id: 'g11-composants', ue: 11, ch: '4.2b', title: 'Coût cible réparti entre les composants', level: 3,
    make(r) {
      const w = r.pick([[50, 30, 20], [40, 40, 20], [60, 25, 15], [45, 35, 20]]), M = [r.pick([[60, 30, 10], [50, 40, 10], [70, 20, 10]]), r.pick([[20, 50, 30], [30, 50, 20], [10, 60, 30]]), r.pick([[10, 10, 80], [20, 0, 80], [0, 20, 80]])], imp = [0, 1, 2].map((j) => sum(w.map((x, i) => x * M[i][j])) / 100), pv = r.int(8, 40) * 10, mg = r.pick([15, 20, 25, 30]) / 100, hp = Math.round(pv * r.int(6, 14) / 100), T = pv * (1 - mg) - hp, tc = imp.map((x) => T * x / 100), est = tc.map((x) => roundTo(x * r.int(88, 128) / 100, 1)), gap = est.map((x, i) => x - tc[i]), C = ['Moteur', 'Batterie', 'Coque'], F = ['Puissance', 'Autonomie', 'Style'], big = gap.indexOf(Math.max(...gap));
      return {
        enonce: ['Un fabricant prépare un aspirateur sans fil. Prix de vente hors taxes : ' + eur(pv) + '. Marge souhaitée : ' + pct(mg) + ' de ce prix. Coûts hors production : ' + eur(hp) + '.', table(['Attente (poids donné par les clients)', ...C.map((x) => x + ' (%)')], F.map((x, i) => [x + ' (' + w[i] + ' %)', ...M[i]]), { caption: 'Contribution des composants aux attentes' }), table(['', ...C], [['Coût estimé (€)', ...est]], { dec: 1 })],
        fields: [num('Coût de production cible', T, { dec: 2, tol: 0.011 }), ...C.map((x, i) => num('Importance : ' + x.toLowerCase(), imp[i], unit('%', 1, 0.06))), num('Coût cible : ' + C[big].toLowerCase(), tc[big], { dec: 2, tol: 0.06 }), num('Effort total de réduction (signe − si aucun)', sum(est) - T, { dec: 2, tol: 0.06 }), choice('Composant à traiter en priorité', C, big)],
        solution: [
          'Coût cible : ' + fr(pv) + ' × (1 − ' + pct(mg) + ') − ' + fr(hp) + ' = **' + eur(T, 2) + '**.',
          'Importance du composant « ' + C[0].toLowerCase() + ' » : ' + w.map((x, i) => frx(x / 100) + ' × ' + M[i][0]).join(' + ') + ' = **' + frx(imp[0], 2) + ' %**. Même calcul pour les autres.',
          table(['', ...C], [['Importance (%)', ...imp], ['Coût cible', ...tc], ['Coût estimé', ...est], ['Écart', ...gap.map((x) => signed(x, 2))]], { dec: 2 }),
          'Coût estimé total : ' + eur(sum(est), 2) + '. Effort : **' + signed(sum(est) - T, 2) + ' €**. Priorité au composant dont l\'écart est le plus élevé : **' + C[big].toLowerCase() + '**.',
          'Pistes : renégocier l\'achat, simplifier la pièce, choisir un modèle standard, sans dégrader la fonction que les clients jugent la plus importante.',
        ],
      };
    },
  },
  {
    id: 'g11-machine', ue: 11, ch: '4.3', title: 'Contrôle d\'une machine : taux de refus et échantillon', level: 2,
    make(r) {
      const m = r.int(10, 50) * 50, s = r.pick([4, 5, 6, 8, 10, 12]), t = r.pick([1.5, 1.6, 1.75, 1.8, 2, 2.2, 2.5]), lim = m - t * s, p = 1 - normal(t), n = r.pick([25, 36, 64, 100]), e = s / Math.sqrt(n), lo = m - 1.96 * e, hi = m + 1.96 * e;
      let obs;
      do obs = roundTo(m + e * r.int(-34, 34) / 10, 1); while (Math.abs(Math.abs(obs - m) - 1.96 * e) < 0.15);
      const bad = obs < lo || obs > hi;
      return {
        enonce: ['Une machine remplit des paquets. Le poids d\'un paquet suit une loi normale de moyenne ' + fr(m) + ' g et d\'écart-type ' + s + ' g. Un paquet est refusé s\'il pèse moins de ' + frx(lim) + ' g.', 'Le contrôleur prélève au hasard un échantillon de ' + n + ' paquets : poids moyen de ' + fr(obs, 1) + ' g.', table(['t', frx(t), '1,96'], [['Π(t)', fr(normal(t), 4), '0,975']])],
        fields: [num('Part des paquets refusés', 100 * p, unit('%', 2, 0.02)), num('Écart-type de la moyenne d\'un échantillon', e, unit('g', 2, 0.011)), num('Borne inférieure de l\'intervalle à 95 %', lo, unit('g', 2, 0.03)), num('Borne supérieure', hi, unit('g', 2, 0.03)), choice('Le réglage de la machine', ['semble correct', 'est à vérifier'], bad ? 1 : 0)],
        solution: [
          'Refus : P(X < ' + frx(lim) + ') = P(T < −' + frx(t) + ') = 1 − ' + fr(normal(t), 4) + ' = **' + pct(p) + '**.',
          { f: 'Population connue : la moyenne d\'un échantillon suit N(m ; σ / √n)' },
          'Écart-type de la moyenne : ' + s + ' / √' + n + ' = **' + fr(e, 2) + ' g**.',
          'Intervalle à 95 % : ' + fr(m) + ' ± 1,96 × ' + fr(e, 2) + ' = **[' + fr(lo, 2) + ' ; ' + fr(hi, 2) + ']**.',
          'La moyenne observée (' + fr(obs, 1) + ' g) est ' + (bad ? '**hors** de l\'intervalle : un tel écart arrive par hasard moins de 5 fois sur 100. Il faut vérifier le réglage.' : '**dans** l\'intervalle : l\'écart peut venir du hasard. Rien n\'oblige à arrêter la machine.'),
        ],
      };
    },
  },
  {
    id: 'g11-intervalle', ue: 11, ch: '4.3', title: 'Estimer une moyenne : intervalle de confiance', level: 2,
    make(r) {
      const n = r.pick([50, 64, 80, 100, 144, 200]), m = r.int(20, 90) * 10, s = Math.round(m * r.int(6, 18) / 100), [lvl, z] = r.pick([[90, 1.645], [95, 1.96], [99, 2.58]]), S = s * Math.sqrt(n / (n - 1)), e = S / Math.sqrt(n), lo = m - z * e, hi = m + z * e;
      let ad;
      do ad = Math.round(m + e * r.int(-60, 60) / 10); while (Math.min(Math.abs(ad - lo), Math.abs(ad - hi)) < 1);
      const where = ad < lo ? 0 : ad > hi ? 2 : 1;
      return {
        enonce: ['Un fabricant teste ' + n + ' batteries prises au hasard. Autonomie moyenne : ' + fr(m) + ' minutes ; écart-type de l\'échantillon : ' + s + ' minutes. Sa publicité annonce une autonomie moyenne de ' + fr(ad) + ' minutes.', 'Pour une confiance de ' + lvl + ' %, t = ' + frx(z, 3) + '.'],
        fields: [num('Écart-type estimé de la population', S, unit('min', 2, 0.02)), num('Borne inférieure de l\'intervalle', lo, unit('min', 1, 0.15)), num('Borne supérieure', hi, unit('min', 1, 0.15)), choice('La publicité', ['est prudente (sous l\'intervalle)', 'est compatible avec le test', 'est exagérée (au-dessus de l\'intervalle)'], where)],
        solution: [
          { f: 'σ estimé = s × √(n / (n − 1))\nIntervalle : moyenne ± t × σ estimé / √n' },
          'σ estimé : ' + s + ' × √(' + n + ' / ' + (n - 1) + ') = **' + fr(S, 2) + ' min**.',
          'Écart-type de la moyenne : ' + fr(S, 2) + ' / √' + n + ' = ' + fr(e, 3) + '. Marge d\'erreur : ' + frx(z, 3) + ' × ' + fr(e, 3) + ' = ' + fr(z * e, 2) + '.',
          'Intervalle : **[' + fr(lo, 1) + ' ; ' + fr(hi, 1) + ']** minutes.',
          ['L\'annonce est inférieure à toutes les valeurs de l\'intervalle : elle est prudente.', 'L\'annonce est dans l\'intervalle : le test ne la contredit pas.', 'L\'annonce dépasse l\'intervalle : elle paraît exagérée, il faut la corriger ou améliorer le produit.'][where],
          { w: 'L\'intervalle porte sur la moyenne de toute la production, pas sur l\'autonomie de chaque batterie.' },
        ],
      };
    },
  },
  {
    id: 'g11-centre-investissement', ue: 11, ch: '4.4a', title: 'Évaluer un centre d\'investissement', level: 2,
    make(r) {
      let K, i0, CA, R, tx, k, ip;
      do { K = r.int(8, 40) * 100000; i0 = r.int(11, 22); CA = K * r.int(8, 25) / 10; R = K * i0 / 100; tx = r.int(7, 12); k = r.int(2, 8) * 50000; ip = r.int(6, 21); } while (ip === tx || ip === i0 || tx >= i0);
      const Rp = k * ip / 100, roi = (R + Rp) / (K + k), rr0 = R - K * tx / 100, rr1 = R + Rp - (K + k) * tx / 100;
      return {
        enonce: ['La division Sport d\'un groupe réalise un chiffre d\'affaires de ' + eur(CA) + ' et un résultat de ' + eur(R) + ' avec ' + eur(K) + ' de capitaux investis. La direction exige un rendement de ' + tx + ' %.', 'Un projet demande ' + eur(k) + ' et rapporterait ' + eur(Rp) + ' par an.'],
        fields: [num('Rentabilité actuelle des capitaux', i0, unit('%', 1, 0.06)), num('Rotation des capitaux', CA / K, unit('', 2, 0.011)), num('Résultat résiduel actuel', rr0), num('Rentabilité avec le projet', 100 * roi, unit('%', 1, 0.11)), num('Résultat résiduel avec le projet', rr1), choice('Pour l\'entreprise, le projet est', ['à accepter', 'à refuser'], ip > tx ? 0 : 1)],
        solution: [
          { f: 'Rentabilité = résultat / capitaux = taux de profitabilité × rotation\nRésultat résiduel = résultat − capitaux × taux exigé' },
          'Actuellement : ' + fr(R) + ' / ' + fr(K) + ' = **' + i0 + ' %** (' + pct(R / CA) + ' de profitabilité × ' + frx(CA / K) + ' de rotation). Résultat résiduel : ' + fr(R) + ' − ' + fr(K * tx / 100) + ' = **' + eur(rr0) + '**.',
          'Avec le projet : ' + fr(R + Rp) + ' / ' + fr(K + k) + ' = **' + pct(roi, 1) + '**. Résultat résiduel : ' + fr(R + Rp) + ' − ' + fr((K + k) * tx / 100) + ' = **' + eur(rr1) + '**.',
          'Le projet rapporte ' + ip + ' %, ' + (ip > tx ? 'plus' : 'moins') + ' que les ' + tx + ' % exigés : il ' + (ip > tx ? 'crée de la valeur, le résultat résiduel augmente.' : 'détruit de la valeur, le résultat résiduel diminue.'),
          (ip > tx) !== (ip > i0) ? { w: 'Un responsable jugé sur sa seule rentabilité refuserait ce projet, car elle passerait de ' + i0 + ' à ' + fr(100 * roi, 1) + ' %. Le résultat résiduel donne le bon signal.' } : 'Ici, la rentabilité et le résultat résiduel donnent le même conseil.',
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
];
