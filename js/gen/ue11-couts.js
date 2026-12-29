// Exercices chiffrés de l'UE 11, parties 1 et 2 : calcul des coûts, seuil et risque d'exploitation.
import { cap, choice, company, eur, fr, frx, normal, num, pct, roundTo, signed, sum, table, unit } from './kit.js';

export default [
  {
    id: 'g11-seuil', ue: 11, ch: '2.1a', title: 'Seuil de profitabilité et résultat visé', level: 1,
    make(r) {
      const p = r.int(20, 90), v = Math.round(p * r.int(40, 70) / 100), m = p - v, sq = r.int(10, 60) * 100, CF = sq * m, q = Math.round(sq * r.int(110, 160) / 1000) * 10, CA = q * p, M = q * m, R = M - CF, goal = r.int(5, 40) * 1000, qg = Math.ceil((CF + goal) / m);
      return {
        enonce: [cap(company(r)) + ' vend ' + fr(q) + ' unités d\'un produit à ' + eur(p) + ' l\'unité. Coût variable unitaire : ' + eur(v) + '. Charges fixes : ' + eur(CF) + '.'],
        fields: [num('Marge sur coût variable totale', M), num('Taux de marge sur coût variable', 100 * m / p, unit('%', 2, 0.011)), num('Seuil de profitabilité en valeur', sq * p, { tol: Math.max(5, sq * p * 0.001) }), num('Seuil de profitabilité en quantité', sq, unit('unités', 0, 1.1)), num('Taux de profitabilité', 100 * R / CA, unit('%', 2, 0.011)), num('Quantité à vendre pour un résultat de ' + eur(goal), qg, unit('unités', 0, 1.1))],
        solution: [
          table(['', 'Montant', '%'], [['Chiffre d\'affaires', CA, 100], ['Charges variables', q * v, 100 * v / p], ['Marge sur coût variable', M, 100 * m / p], ['Charges fixes', CF, 100 * CF / CA]], { foot: ['Résultat', R, 100 * R / CA], dec: 2 }),
          { f: 'Seuil en valeur = charges fixes / taux de marge sur coût variable\nSeuil en quantité = charges fixes / marge sur coût variable unitaire' },
          'En quantité : ' + fr(CF) + ' / ' + fr(m) + ' = **' + fr(sq) + ' unités**. En valeur : ' + fr(sq) + ' × ' + fr(p) + ' = **' + eur(sq * p) + '**.',
          'Résultat visé : (' + fr(CF) + ' + ' + fr(goal) + ') / ' + fr(m) + ' = **' + fr(qg) + ' unités**' + ((CF + goal) % m ? ' (arrondi à l\'unité supérieure)' : '') + '.',
          { w: 'Le taux de profitabilité (résultat / chiffre d\'affaires) n\'est pas le taux de marge sur coût variable.' },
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
        fields: [num('Seuil de profitabilité en quantité', sr, unit('unités')), num('Probabilité que le résultat soit positif', 100 * p, unit('%', 2, 0.06)), num('Quantité à prévoir pour satisfaire la demande avec une probabilité de ' + frx(lvl) + ' %', stock, unit('unités', 0, 3))],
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
    id: 'g11-seuil-deux-produits', ue: 11, ch: '2.1b', title: 'Seuil probabilisé avec deux produits', level: 3,
    make(r) {
      const n = ['A', 'B'], m = [r.int(20, 60), r.int(20, 60)], q = [r.int(20, 80) * 10, r.int(20, 80) * 10], s = q.map((x) => Math.round(x * r.int(6, 14) / 100)), E = sum(m.map((x, i) => x * q[i])), V = sum(m.map((x, i) => (x * s[i]) ** 2)), S = Math.sqrt(V);
      let CF, t;
      do { CF = Math.round((E - S * r.int(-6, 18) / 10) / 500) * 500; t = roundTo((CF - E) / S, 2); } while (Math.abs(t) < 0.1);
      const p = 1 - normal(t), a = Math.abs(t), ts = [a - 0.05, a, a + 0.05];
      return {
        enonce: ['Les ventes annuelles de deux produits sont indépendantes et suivent des lois normales :', table(['', 'Moyenne', 'Écart-type', 'Marge sur coût variable unitaire (€)'], n.map((x, i) => ['Produit ' + x, q[i], s[i], m[i]])), 'Charges fixes : ' + eur(CF) + '.', table(['t', ...ts.map((x) => fr(x, 2))], [['Π(t)', ...ts.map((x) => fr(normal(x), 4))]])],
        fields: [num('Espérance de la marge totale', E), num('Écart-type de la marge totale', S, { tol: Math.max(2, S * 0.002) }), num('Probabilité d\'atteindre l\'équilibre', 100 * p, unit('%', 1, 0.6))],
        solution: [
          { f: 'X = ' + m[0] + ' A + ' + m[1] + ' B\nE(X) = ' + m[0] + ' E(A) + ' + m[1] + ' E(B)     V(X) = ' + m[0] + '² V(A) + ' + m[1] + '² V(B)' },
          'Espérance : ' + m[0] + ' × ' + q[0] + ' + ' + m[1] + ' × ' + q[1] + ' = **' + eur(E) + '**.',
          'Variance : ' + m[0] + '² × ' + s[0] + '² + ' + m[1] + '² × ' + s[1] + '² = ' + fr(V) + '. Écart-type : √' + fr(V) + ' = **' + eur(S) + '**.',
          'Équilibre : la marge couvre les charges fixes. P(X ≥ ' + fr(CF) + ') = P(T ≥ (' + fr(CF) + ' − ' + fr(E) + ') / ' + fr(S) + ') = P(T ≥ ' + fr(t, 2) + ').',
          (t < 0 ? 'Par symétrie : Π(' + fr(a, 2) + ')' : '1 − Π(' + fr(a, 2) + ')') + ' = **' + pct(p, 1) + '**.',
          'À écrire : « L\'équilibre serait atteint avec une probabilité d\'environ ' + fr(100 * p) + ' %' + (p > 0.75 ? ' : le risque de perte existe, mais il reste limité. »' : p > 0.5 ? ' : le risque de perte est élevé, il faut réduire les charges fixes ou sécuriser des ventes. »' : ' : la perte est plus probable que le bénéfice, le projet doit être revu. »'),
          { w: 'On additionne les variances, pas les écarts-types, et chaque marge unitaire est élevée au carré.' },
        ],
      };
    },
  },
  {
    id: 'g11-risque', ue: 11, ch: '2.2', title: 'Risque d\'exploitation d\'une activité saisonnière', level: 2,
    make(r) {
      const q = [r.int(4, 9), r.int(6, 14), r.int(12, 22), r.int(5, 12)].map((x) => x * 10000), CA = sum(q), t = r.int(30, 60) / 100, CF = Math.round(CA * r.int(62, 92) / 100 * t / 100) * 100, SP = CF / t, M = CA * t, R = M - CF, ind = (CA - SP) / CA, lev = M / R, cum = q.map((_, i) => sum(q.slice(0, i + 1))), i = cum.findIndex((c) => c >= SP), before = i ? cum[i - 1] : 0, months = (SP - before) / q[i] * 3, b = r.pick([5, 8, 10]), T = ['1er', '2e', '3e', '4e'];
      return {
        enonce: ['Chiffre d\'affaires prévu d\'une entreprise touristique :', table(['Trimestre', ...T, 'Total'], [['Chiffre d\'affaires (€)', ...q, CA]]), 'Taux de marge sur coût variable : ' + pct(t) + '. Charges fixes annuelles : ' + eur(CF) + '. Les ventes sont régulières à l\'intérieur de chaque trimestre.'],
        fields: [num('Seuil de profitabilité', SP, { tol: Math.max(5, SP * 0.001) }), num('Indice de sécurité', 100 * ind, unit('%', 1, 0.11)), num('Levier opérationnel', lev, unit('', 2, 0.05)), choice('Trimestre où le seuil est atteint', T, i), num('Nombre de mois écoulés dans ce trimestre', months, unit('mois', 1, 0.11)), num('Baisse du résultat si les ventes reculent de ' + b + ' %', lev * b, unit('%', 1, 0.6))],
        solution: [
          'Seuil : ' + fr(CF) + ' / ' + frx(t) + ' = **' + eur(SP) + '**. Marge de sécurité : ' + fr(CA) + ' − ' + fr(SP) + ' = ' + eur(CA - SP) + ', soit un indice de **' + pct(ind, 1) + '**.',
          'Résultat : ' + fr(CA) + ' × ' + frx(t) + ' − ' + fr(CF) + ' = ' + eur(R) + '. Levier : ' + fr(M) + ' / ' + fr(R) + ' = **' + fr(lev, 2) + '** (c\'est aussi 1 / indice de sécurité).',
          table(['Trimestre', ...T], [['Cumul des ventes', ...cum]]),
          'Le cumul dépasse le seuil au **' + T[i] + ' trimestre** : (' + fr(SP) + ' − ' + fr(before) + ') / ' + fr(q[i]) + ' × 3 = **' + fr(months, 1) + ' mois** après le début du trimestre.',
          'Ventes en baisse de ' + b + ' % : le résultat recule de ' + fr(lev, 2) + ' × ' + b + ' = **' + fr(lev * b, 1) + ' %**.',
          'À écrire : « ' + (ind < 0.15 ? 'La marge de sécurité est faible : une légère baisse d\'activité suffit à créer une perte.' : 'L\'entreprise dispose d\'une réserve : ses ventes peuvent reculer de ' + fr(100 * ind) + ' % avant la perte.') + ' »',
          { w: 'Activité saisonnière : la règle « seuil / chiffre d\'affaires × 12 mois » donnerait une date fausse.' },
        ],
      };
    },
  },
  {
    id: 'g11-elasticite', ue: 11, ch: '2.2', title: 'Élasticité de la demande et décision de prix', level: 2,
    make(r) {
      let p0, dp, e, q0, v, p1, q1, dM;
      do {
        p0 = r.int(4, 20) * 5; dp = r.pick([-10, -5, 5, 10]); e = -r.pick([4, 6, 8, 12, 14, 16, 20, 24, 28]) / 10; q0 = r.int(5, 40) * 200; v = Math.round(p0 * r.int(35, 70) / 100);
        p1 = p0 * (1 + dp / 100); q1 = q0 * (1 + e * dp / 100); dM = q1 * (p1 - v) - q0 * (p0 - v);
      } while (Math.abs(dM) < 100);
      const dq = e * dp, dCA = q1 * p1 - q0 * p0, dx = r.pick([5, 8, 10]), dy = r.pick([-6, -4, -2, 2, 3, 4]), ex = dy / dx;
      return {
        enonce: ['Un article proposé à ' + eur(p0) + ' se vend à ' + fr(q0) + ' exemplaires par an. Un test au prix de ' + eur(p1, 2) + ' laisse attendre ' + fr(q1) + ' ventes. Le coût variable unitaire est de ' + eur(v) + '.', 'Par ailleurs, quand le prix d\'un second article a augmenté de ' + dx + ' %, les ventes du premier ont ' + (dy > 0 ? 'augmenté' : 'diminué') + ' de ' + Math.abs(dy) + ' %.'],
        fields: [num('Élasticité-prix de la demande', e, unit('', 2, 0.02)), choice('La demande est', ['élastique', 'peu élastique'], e < -1 ? 0 : 1), num('Variation du chiffre d\'affaires avec le nouveau prix', dCA, { tol: Math.max(5, Math.abs(dCA) * 0.002) }), num('Variation de la marge sur coût variable', dM, { tol: Math.max(5, Math.abs(dM) * 0.002) }), choice('Faut-il adopter le nouveau prix ?', ['Oui', 'Non'], dM > 0 ? 0 : 1), choice('Les deux articles sont', ['substituables', 'complémentaires'], ex > 0 ? 0 : 1)],
        solution: [
          { f: 'Élasticité-prix = variation des quantités en % / variation du prix en %' },
          'Prix : ' + signed(dp) + ' %. Quantités : ' + signed(dq, 1) + ' %. Élasticité : ' + frx(dq, 1) + ' / ' + fr(dp) + ' = **' + frx(e) + '**. ' + (e < -1 ? 'Inférieure à −1 : la demande est élastique.' : 'Comprise entre −1 et 0 : la demande est peu élastique.'),
          table(['', 'Ancien prix', 'Nouveau prix'], [['Chiffre d\'affaires', q0 * p0, q1 * p1], ['Charges variables', q0 * v, q1 * v]], { foot: ['Marge sur coût variable', q0 * (p0 - v), q1 * (p1 - v)] }),
          'Chiffre d\'affaires : **' + signed(dCA) + ' €**. Marge : **' + signed(dM) + ' €**. ' + (dM > 0 ? 'Le nouveau prix améliore la marge.' : 'Le nouveau prix réduit la marge.') + (dCA * dM < 0 ? ' Le chiffre d\'affaires et la marge varient en sens contraire : c\'est la marge qui compte.' : ''),
          'Élasticité croisée : ' + fr(dy) + ' / ' + dx + ' = ' + frx(ex) + '. ' + (ex > 0 ? 'Positive : les clients passent d\'un article à l\'autre, ils sont **substituables**.' : 'Négative : les articles s\'achètent ensemble, ils sont **complémentaires**.'),
        ],
      };
    },
  },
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
    id: 'g11-externalisation', ue: 11, ch: '2.3d', title: 'Produire ou sous-traiter : comparer les coûts évitables', level: 2,
    make(r) {
      let q, v, spec, com, px, fx, own, ext;
      do {
        q = r.int(20, 90) * 100; v = r.int(20, 90) / 10; spec = r.int(8, 40) * 500; com = r.int(6, 30) * 500; own = q * v + spec; px = roundTo(own / q * r.int(88, 110) / 100, 2); fx = r.int(1, 6) * 500; ext = q * px + fx;
      } while (Math.abs(own - ext) < 200);
      return {
        enonce: ['Une cantine d\'entreprise prépare ' + fr(q) + ' repas par an.', { ul: ['coût variable : ' + eur(v, 2) + ' par repas ;', 'charges fixes de la cuisine : ' + eur(spec) + ', qui disparaîtraient si la cuisine fermait ;', 'quote-part de loyer et d\'administration : ' + eur(com) + ', qui resterait à payer.'] }, 'Un traiteur propose de livrer les repas à ' + eur(px, 2) + ' l\'unité, avec ' + eur(fx) + ' de frais annuels de coordination.'],
        fields: [num('Coût complet actuel', own + com), num('Coût évitable si la cuisine ferme', own), num('Coût annuel du traiteur', ext), num('Économie annuelle procurée par le traiteur (signe − si surcoût)', own - ext), choice('Sur le seul critère financier', ['garder la cuisine', 'choisir le traiteur'], own > ext ? 1 : 0)],
        solution: [
          'La question porte sur ce qui **disparaît** : on retient le coût spécifique (coût variable et charges fixes propres), pas le coût complet.',
          'Coût évitable : ' + fr(q) + ' × ' + fr(v, 2) + ' + ' + fr(spec) + ' = **' + eur(own) + '**. Le loyer et l\'administration (' + eur(com) + ') restent : on les ignore.',
          'Traiteur : ' + fr(q) + ' × ' + fr(px, 2) + ' + ' + fr(fx) + ' = **' + eur(ext) + '**.',
          'Différence : ' + fr(own) + ' − ' + fr(ext) + ' = **' + signed(own - ext) + ' €**. ' + (own > ext ? 'Le traiteur coûte moins cher.' : 'Garder la cuisine coûte moins cher.'),
          own < ext && own + com > ext ? { w: 'Avec le coût complet (' + eur(own + com) + '), on aurait choisi le traiteur à tort.' } : { w: 'Comparer le prix du traiteur au coût complet fausserait la décision.' },
          'À écrire : compléter par la qualité des repas, l\'emploi des cuisiniers, la dépendance envers le traiteur et l\'impact environnemental des livraisons.',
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
];
