// Exercices chiffrés de l'UE 6 (finance d'entreprise).
import { cap, choice, company, eur, fr, frx, num, pct, roundTo, table } from './kit.js';

const IS = 0.25;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const annuity = (t, n) => (1 - (1 + t) ** -n) / t; // valeur actuelle de n versements de 1 €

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
    id: 'g6-fnt', ue: 6, ch: '2.3a', title: 'Flux nets de trésorerie d\'un projet', level: 2,
    make(r) {
      const n = r.pick([4, 5]), dap = r.int(20, 60) * 1000, I = n * dap, CA = Math.round(I * r.int(130, 190) / 100 / 1000) * 1000;
      const tv = r.int(35, 50) / 100, CV = CA * tv, CF = Math.round(CA * r.int(12, 20) / 100 / 1000) * 1000, days = r.pick([30, 36, 45, 60]);
      const bfr = CA * days / 360, res = CA - CV - CF - dap, caf = res * (1 - IS) + dap, vr = r.int(2, 10) * 1000, vrn = vr * (1 - IS);
      return {
        enonce: [
          cap(company(r)) + ' étudie un investissement de ' + eur(I) + ', amorti en linéaire sur ' + n + ' ans. Prévisions, identiques chaque année :',
          { ul: ['chiffre d\'affaires : ' + eur(CA) + ' ;', 'charges variables : ' + pct(tv) + ' du chiffre d\'affaires ;', 'charges fixes hors amortissements : ' + eur(CF) + ' ;', 'BFR d\'exploitation : ' + days + ' jours de chiffre d\'affaires HT (année de 360 jours), engagé dès le départ et récupéré à la fin ;', 'revente du matériel à la fin de l\'année ' + n + ' : ' + eur(vr) + ' ;', 'impôt sur les sociétés : 25 %.'] },
        ],
        fields: [num('Capacité d\'autofinancement annuelle', caf), num('Décaissement initial (en valeur positive)', I + bfr), num('Flux net d\'une année intermédiaire', caf), num('Flux net de la dernière année', caf + bfr + vrn)],
        solution: [
          table(['Résultat du projet', 'Montant'], [['Chiffre d\'affaires', CA], ['Charges variables', -CV], ['Charges fixes hors amortissements', -CF], ['Dotation (' + fr(I) + ' / ' + n + ')', -dap], ['Résultat avant impôt', res], ['Impôt à 25 %', -res * IS], ['Résultat net', res * (1 - IS)], ['+ Dotation', dap]], { foot: ['CAF annuelle', caf] }),
          'BFR : ' + fr(CA) + ' × ' + days + ' / 360 = ' + eur(bfr) + '. Le décaissement initial réunit le matériel et le BFR : **' + eur(I + bfr) + '**.',
          'Années intermédiaires : le chiffre d\'affaires ne varie pas, donc le BFR non plus : flux = CAF = **' + eur(caf) + '**.',
          'Dernière année : CAF + BFR récupéré + prix de cession net d\'impôt. La VNC est nulle, la plus-value est donc le prix : ' + fr(vr) + ' × 75 % = ' + eur(vrn) + '. Flux : ' + fr(caf) + ' + ' + fr(bfr) + ' + ' + fr(vrn) + ' = **' + eur(caf + bfr + vrn) + '**.',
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
    id: 'g6-tri', ue: 6, ch: '2.3b', title: 'Taux de rentabilité interne (TRI)', level: 2,
    make(r) {
      const n = r.int(4, 6), target = r.int(70, 165) / 1000, F = r.int(20, 80) * 1000, I = Math.round(F * annuity(target, n) / 1000) * 1000;
      const van = (t) => F * annuity(t, n) - I;
      let lo = 0.001, hi = 0.6;
      for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (van(m) > 0) lo = m; else hi = m; }
      const tri = lo, t1 = Math.floor(tri * 100) / 100, t2 = t1 + 0.01, v1 = van(t1), v2 = van(t2), inter = t1 + (t2 - t1) * v1 / (v1 - v2), k = r.int(5, 14) / 100;
      return {
        enonce: ['Un investissement de ' + eur(I) + ' rapporte un flux net de ' + eur(F) + ' à la fin de chacune des ' + n + ' prochaines années. Calcule sa VAN aux taux de ' + pct(t1) + ' et ' + pct(t2) + ', puis son TRI par interpolation linéaire (ou à la calculatrice).', 'Le coût du capital de l\'entreprise est de ' + pct(k) + '.'],
        fields: [num('VAN au taux de ' + pct(t1), v1), num('VAN au taux de ' + pct(t2), v2), num('TRI', 100 * inter, { unit: '%', dec: 2, tol: 0.06 }), choice('Le projet est-il rentable ?', ['Oui, le TRI dépasse le coût du capital', 'Non, le TRI est inférieur au coût du capital'], tri > k ? 0 : 1)],
        solution: [
          'Le TRI est le taux qui annule la VAN : ' + fr(I) + ' = ' + fr(F) + ' × [1 − (1 + x)^−' + n + '] / x.',
          'VAN à ' + pct(t1) + ' : ' + fr(F) + ' × ' + frx(annuity(t1, n), 5) + ' − ' + fr(I) + ' = **' + eur(v1) + '**.',
          'VAN à ' + pct(t2) + ' : ' + fr(F) + ' × ' + frx(annuity(t2, n), 5) + ' − ' + fr(I) + ' = **' + eur(v2) + '**.',
          'Interpolation : ' + frx(100 * t1) + ' + ' + fr(v1) + ' / (' + fr(v1) + ' + ' + fr(-v2) + ') = **' + pct(inter) + '** (la calculatrice donne ' + pct(tri) + ').',
          tri > k ? 'Le TRI dépasse le coût du capital (' + pct(k) + ') : le projet crée de la valeur.' : 'Le TRI est inférieur au coût du capital (' + pct(k) + ') : le projet est à rejeter.',
        ],
      };
    },
  },
  {
    id: 'g6-sig', ue: 6, ch: '1.2a', title: 'Soldes intermédiaires de gestion', level: 2,
    make(r) {
      const k = 1000, vm = r.int(300, 900) * k, am = Math.round(vm * r.int(55, 68) / 100 / k) * k, dsm = r.int(-9, 9) * k, pv = r.int(500, 1500) * k, ps = r.int(-15, 15) * k;
      const mp = Math.round(pv * r.int(25, 35) / 100 / k) * k, dmp = r.int(-8, 8) * k, ext = r.int(90, 180) * k, imp = r.int(15, 40) * k, sal = Math.round((vm - am + pv - mp - ext) * r.int(36, 52) / 100 / k) * k, soc = Math.round(sal * 0.42 / k) * k;
      const sub = r.pick([0, 6, 10, 15]) * k, dap = r.int(40, 110) * k, rep = r.int(0, 12) * k, ap = r.int(1, 9) * k, ac = r.int(1, 9) * k;
      const mc = vm - am - dsm, prod = pv + ps, va = mc + prod - mp - dmp - ext, ebe = va + sub - imp - sal - soc, re = ebe + rep + ap - dap - ac;
      return {
        enonce: ['Extrait du compte de résultat de ' + company(r) + ' (en euros) :', table(['Poste', 'Montant'], [
          ['Ventes de marchandises', vm], ['Production vendue', pv], ['Production stockée', ps], ['Achats de marchandises', am], ['Variation de stock de marchandises (stock initial − stock final)', dsm],
          ['Achats de matières premières', mp], ['Variation de stock de matières (stock initial − stock final)', dmp], ['Autres achats et charges externes', ext], ['Impôts, taxes et versements assimilés', imp], ['Salaires', sal], ['Cotisations sociales', soc],
          ...(sub ? [['Subvention d\'exploitation', sub]] : []), ['Dotations d\'exploitation', dap], ['Reprises d\'exploitation', rep], ['Autres produits de gestion courante', ap], ['Autres charges de gestion courante', ac]])],
        fields: [num('Marge commerciale', mc), num('Production de l\'exercice', prod), num('Valeur ajoutée', va), num('Excédent brut d\'exploitation (EBE)', ebe), num('Résultat d\'exploitation', re)],
        solution: [
          'Marge commerciale = ventes − (achats + variation de stock) = ' + fr(vm) + ' − (' + fr(am) + ' + (' + fr(dsm) + ')) = **' + eur(mc) + '**.',
          'Production de l\'exercice = production vendue + production stockée = **' + eur(prod) + '**.',
          'Valeur ajoutée = marge commerciale + production − consommations venant des tiers (' + fr(mp + dmp + ext) + ') = **' + eur(va) + '**.',
          'EBE = valeur ajoutée' + (sub ? ' + subvention d\'exploitation' : '') + ' − impôts et taxes − charges de personnel (' + fr(sal + soc) + ') = **' + eur(ebe) + '**.',
          'Résultat d\'exploitation = EBE + reprises + autres produits − dotations − autres charges = **' + eur(re) + '**.',
          { w: 'La variation de stock se lit « stock initial − stock final » : positive, elle augmente la consommation ; négative, elle la réduit.' },
        ],
      };
    },
  },
  {
    id: 'g6-caf', ue: 6, ch: '1.2b', title: 'Capacité d\'autofinancement par les deux méthodes', level: 2,
    make(r) {
      const k = 1000, ebe = r.int(180, 420) * k, dap = r.int(60, 110) * k, dpv = r.int(4, 18) * k, rep = r.int(2, 12) * k, vnc = r.int(5, 25) * k, pc = r.int(5, 35) * k, qp = r.int(2, 9) * k;
      const pf = r.int(1, 8) * k, cf = r.int(8, 26) * k, di = r.int(0, 5) * k, base = ebe + rep + pc + qp + pf - dap - dpv - vnc - cf - di, is = Math.round(base * 0.25), rn = base - is;
      const caf = ebe + pf - cf - is, div = Math.round(rn * r.int(20, 45) / 100 / k) * k;
      return {
        enonce: ['Données de l\'exercice de ' + company(r) + ' :', table(['Élément', 'Montant'], [['Excédent brut d\'exploitation', ebe], ['Reprises sur dépréciations et provisions d\'exploitation', rep], ['Dotations aux amortissements', dap], ['Dotations aux dépréciations et provisions d\'exploitation', dpv], ['Prix de cession d\'immobilisations (757)', pc], ['Valeur comptable des immobilisations cédées (657)', vnc], ['Quote-part de subvention d\'investissement virée au résultat (747)', qp], ['Produits financiers encaissables', pf], ['Charges d\'intérêts', cf], ...(di ? [['Dotations financières', di]] : []), ['Impôt sur les bénéfices', is], ['Résultat net', rn]]), 'Dividendes versés dans l\'année : ' + eur(div) + '.'],
        fields: [num('CAF', caf), num('Autofinancement', caf - div)],
        solution: [
          { h: 'Méthode soustractive (à partir de l\'EBE)' },
          'EBE + produits encaissables − charges décaissables : ' + fr(ebe) + ' + ' + fr(pf) + ' − ' + fr(cf) + ' − ' + fr(is) + ' = **' + eur(caf) + '**.',
          { h: 'Méthode additive (à partir du résultat net)' },
          table(['Élément', 'Montant'], [['Résultat net', rn], ['+ Dotations', dap + dpv + di], ['− Reprises', -rep], ['+ Valeur comptable des éléments cédés', vnc], ['− Prix de cession', -pc], ['− Quote-part de subvention', -qp]], { foot: ['CAF', caf] }),
          'Autofinancement = CAF − dividendes versés = **' + eur(caf - div) + '**.',
          { w: 'Le prix de cession est encaissé, mais il est exclu de la CAF : c\'est une ressource du plan de financement, pas de l\'activité courante. Depuis 2025, les cessions sont en 657 et 757, dans l\'exploitation : pense à les retirer.' },
        ],
      };
    },
  },
  {
    id: 'g6-bilan', ue: 6, ch: '1.4', title: 'Bilan fonctionnel : FRNG, BFR et trésorerie nette', level: 2,
    make(r) {
      const k = 1000, cp = r.int(500, 900) * k, am = r.int(200, 450) * k, df = r.int(200, 500) * k, st = r.int(80, 220) * k, cl = r.int(150, 400) * k, ac = r.int(10, 45) * k, fo = r.int(110, 260) * k, fs = r.int(50, 120) * k, dim = r.int(5, 40) * k, cb = r.int(0, 60) * k;
      const bfre = st + cl - fo - fs, bfrhe = ac - dim, tn = r.int(-40, 90) * k, tn2 = Math.max(tn, -cb), dispo = tn2 + cb, frng = bfre + bfrhe + tn2, immo = cp + am + df - frng;
      return {
        enonce: ['Bilan fonctionnel de ' + company(r) + ' (valeurs brutes, en euros) :',
          table(['Poste', 'Montant'], [['Actif immobilisé brut', immo], ['Stocks bruts', st], ['Créances clients brutes', cl], ['Autres créances (hors exploitation)', ac], ['Disponibilités', dispo], ['Capitaux propres', cp], ['Amortissements, dépréciations et provisions', am], ['Emprunts', df], ['Fournisseurs', fo], ['Dettes fiscales et sociales', fs], ['Fournisseurs d\'immobilisations', dim], ['Concours bancaires courants', cb]])],
        fields: [num('Fonds de roulement net global (FRNG)', frng), num('BFR d\'exploitation', bfre), num('BFR hors exploitation', bfrhe), num('Trésorerie nette', tn2)],
        solution: [
          'FRNG = ressources stables − emplois stables = (' + fr(cp) + ' + ' + fr(am) + ' + ' + fr(df) + ') − ' + fr(immo) + ' = **' + eur(frng) + '**.',
          'BFRE = stocks + clients − fournisseurs − dettes fiscales et sociales = **' + eur(bfre) + '**.',
          'BFRHE = autres créances − fournisseurs d\'immobilisations = **' + eur(bfrhe) + '**.',
          'Trésorerie nette = FRNG − BFR = ' + fr(frng) + ' − ' + fr(bfre + bfrhe) + ' = **' + eur(tn2) + '**. Contrôle : disponibilités − concours bancaires = ' + fr(dispo) + ' − ' + fr(cb) + '.',
          tn2 < 0 ? 'Le FRNG ne couvre pas tout le BFR : l\'entreprise dépend de ses concours bancaires.' : 'Le FRNG finance tout le BFR et laisse une trésorerie positive.',
        ],
      };
    },
  },
  {
    id: 'g6-rotation', ue: 6, ch: '1.6', title: 'Délais de paiement et rotation des stocks', level: 1,
    make(r) {
      const CA = r.int(12, 60) * 100000, ach = Math.round(CA * r.int(40, 58) / 100 / 1000) * 1000, dc = r.int(35, 75), dfo = r.int(30, 70), ds = r.int(20, 80);
      const eff = r.int(0, 3) * 10000, cli = Math.round(CA * 1.2 * dc / 360 / 100) * 100 - eff, fou = Math.round(ach * 1.2 * dfo / 360 / 100) * 100, cout = Math.round(ach * r.int(97, 103) / 100 / 1000) * 1000, stock = Math.round(cout * ds / 360 / 100) * 100;
      const a = (cli + eff) * 360 / (CA * 1.2), b = fou * 360 / (ach * 1.2), c = stock * 360 / cout;
      return {
        enonce: [cap(company(r)) + ', négociant, communique (TVA à 20 %, année de 360 jours) :', table(['Donnée', 'Montant'], [['Chiffre d\'affaires HT', CA], ['Achats de marchandises HT', ach], ['Coût d\'achat des marchandises vendues', cout], ['Stock moyen de marchandises', stock], ['Créances clients TTC au bilan', cli], ['Effets escomptés non échus', eff], ['Dettes fournisseurs TTC', fou]])],
        fields: [num('Délai moyen de règlement des clients', a, { unit: 'jours', dec: 0, tol: 0.6 }), num('Délai moyen de règlement des fournisseurs', b, { unit: 'jours', dec: 0, tol: 0.6 }), num('Durée moyenne de stockage', c, { unit: 'jours', dec: 0, tol: 0.6 })],
        solution: [
          { f: 'Clients : (créances + effets escomptés non échus) × 360 / CA TTC\nFournisseurs : dettes × 360 / achats TTC\nStocks : stock moyen × 360 / coût d\'achat des marchandises vendues' },
          'Clients : (' + fr(cli) + ' + ' + fr(eff) + ') × 360 / ' + fr(CA * 1.2) + ' = **' + fr(a) + ' jours**.',
          'Fournisseurs : ' + fr(fou) + ' × 360 / ' + fr(ach * 1.2) + ' = **' + fr(b) + ' jours**.',
          'Stocks : ' + fr(stock) + ' × 360 / ' + fr(cout) + ' = **' + fr(c) + ' jours**.',
          { w: 'Numérateur et dénominateur doivent être homogènes : les créances et dettes sont TTC, donc le chiffre d\'affaires et les achats aussi. Le stock est HT.' },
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
    id: 'g6-seuil', ue: 6, ch: '1.3b', title: 'Seuil de rentabilité et levier opérationnel', level: 1,
    make(r) {
      const CA = r.int(8, 40) * 100000, tv = r.int(45, 70) / 100, mcv = CA * (1 - tv), res = Math.round(mcv * r.int(12, 40) / 100 / 1000) * 1000, CF = mcv - res, sr = CF / (1 - tv), lo = mcv / res, dv = r.pick([5, 10, -5, -10]);
      return {
        enonce: [cap(company(r)) + ' a réalisé un chiffre d\'affaires de ' + eur(CA) + ', régulier sur l\'année. Charges variables : ' + pct(tv) + ' du chiffre d\'affaires. Charges fixes : ' + eur(CF) + '.'],
        fields: [num('Seuil de rentabilité', sr), num('Point mort, en jours (année de 360 jours)', sr / CA * 360, { unit: 'jours', dec: 0, tol: 1.1 }), num('Marge de sécurité', CA - sr), num('Levier opérationnel', lo, { unit: '', dec: 2, tol: 0.02 }), num('Variation du résultat si le CA varie de ' + (dv > 0 ? '+' : '−') + Math.abs(dv) + ' %', lo * dv, { unit: '%', dec: 1, tol: 0.25 })],
        solution: [
          'Taux de marge sur coût variable : 1 − ' + pct(tv) + ' = ' + pct(1 - tv) + ' ; marge sur coût variable : ' + eur(mcv) + ' ; résultat : ' + eur(res) + '.',
          'Seuil de rentabilité : ' + fr(CF) + ' / ' + frx(1 - tv, 2) + ' = **' + eur(sr) + '**.',
          'Point mort : ' + fr(sr) + ' / ' + fr(CA) + ' × 360 = **' + fr(sr / CA * 360) + ' jours**.',
          'Marge de sécurité : CA − seuil = **' + eur(CA - sr) + '**, soit ' + pct((CA - sr) / CA, 1) + ' du chiffre d\'affaires.',
          'Levier opérationnel : marge sur coût variable / résultat = ' + fr(mcv) + ' / ' + fr(res) + ' = **' + frx(lo) + '**. Une variation du CA de ' + fr(dv) + ' % fait donc varier le résultat de ' + frx(lo) + ' × (' + fr(dv) + ') = **' + frx(lo * dv, 1) + ' %**.',
        ],
      };
    },
  },
  {
    id: 'g6-levier', ue: 6, ch: '1.3a', title: 'Rentabilité économique, rentabilité financière et effet de levier', level: 2,
    make(r) {
      const AE = r.int(8, 40) * 100000, part = r.pick([0.3, 0.4, 0.5, 0.6]), D = AE * part, CP = AE - D, i = r.int(25, 60, 5) / 1000, re = AE * r.int(30, 150) / 1000;
      const int = D * i, rn = (re - int) * (1 - IS), Re = re * (1 - IS) / AE, Rf = rn / CP, id = i * (1 - IS), up = Rf >= Re;
      return {
        enonce: [cap(company(r)) + ' dispose d\'un actif économique de ' + eur(AE) + ', financé par ' + eur(CP) + ' de capitaux propres et ' + eur(D) + ' de dettes financières au taux de ' + pct(i) + '. Son résultat d\'exploitation est de ' + eur(re) + '. L\'impôt est de 25 %.'],
        fields: [num('Rentabilité économique après impôt', 100 * Re, { unit: '%', dec: 2, tol: 0.02 }), num('Résultat net', rn), num('Rentabilité financière', 100 * Rf, { unit: '%', dec: 2, tol: 0.02 }), num('Effet de levier (rentabilité financière − rentabilité économique)', 100 * (Rf - Re), { unit: 'points', dec: 2, tol: 0.03 }), choice('L\'endettement est-il favorable aux associés ?', ['Oui : effet de levier positif', 'Non : effet de massue'], up ? 0 : 1)],
        solution: [
          'Rentabilité économique : ' + fr(re) + ' × 75 % / ' + fr(AE) + ' = **' + pct(Re) + '**.',
          'Résultat net : (' + fr(re) + ' − ' + fr(int) + ') × 75 % = **' + eur(rn) + '**.',
          'Rentabilité financière : ' + fr(rn) + ' / ' + fr(CP) + ' = **' + pct(Rf) + '**.',
          { f: 'Rf = Re + (Re − i) × D / CP, avec i net d\'impôt' },
          'Vérification : ' + pct(Re) + ' + (' + pct(Re) + ' − ' + pct(id, 3) + ') × ' + frx(D / CP) + ' = ' + pct(Rf) + '. Effet de levier : **' + frx(100 * (Rf - Re)) + ' points**.',
          up ? 'La rentabilité économique dépasse le coût net de la dette : s\'endetter augmente la rentabilité des associés, mais aussi leur risque.' : 'La rentabilité économique est inférieure au coût net de la dette : l\'endettement réduit la rentabilité des associés (effet de massue).',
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
          'Dette : ' + pct(i) + ' × (1 − 25 %) = **' + pct(kd) + '** (les intérêts sont déductibles).',
          'CMPC : ' + pct(kc) + ' × ' + fr(CP) + ' / ' + fr(V) + ' + ' + pct(kd) + ' × ' + fr(D) + ' / ' + fr(V) + ' = **' + pct(k) + '**.',
          { w: 'Si l\'énoncé donne la rentabilité attendue du marché et non la prime de risque, retire d\'abord le taux sans risque.' },
        ],
      };
    },
  },
  {
    id: 'g6-obligation', ue: 6, ch: '3.3a', title: 'Valeur théorique d\'une obligation', level: 2,
    make(r) {
      const N = 1000, c = r.int(20, 55, 5) / 1000, n = r.int(3, 7);
      let m = c; while (Math.abs(m - c) < 0.004) m = r.int(15, 65, 5) / 1000;
      const cp = N * c, v = cp * annuity(m, n) + N * (1 + m) ** -n;
      return {
        enonce: ['Une obligation de valeur nominale ' + eur(N) + ' verse un coupon annuel de ' + pct(c) + ' et sera remboursée au pair dans ' + n + ' ans. Le dernier coupon vient d\'être payé. Le marché exige aujourd\'hui ' + pct(m) + ' pour ce type de titre.'],
        fields: [num('Coupon annuel', cp, { dec: 2 }), num('Valeur théorique de l\'obligation', v, { dec: 2, tol: 0.6 }), choice('Si les taux du marché augmentent encore, le cours', ['baisse', 'augmente', 'ne change pas'], 0)],
        solution: [
          'Coupon : ' + fr(N) + ' × ' + pct(c) + ' = **' + eur(cp, 2) + '**.',
          'La valeur est la somme actualisée des flux au taux du marché : ' + fr(cp, 2) + ' × [1 − ' + frx(1 + m, 4) + '^−' + n + '] / ' + frx(m, 4) + ' + ' + fr(N) + ' × ' + frx(1 + m, 4) + '^−' + n + ' = **' + eur(v, 2) + '**.',
          m > c ? 'Le taux du marché dépasse le taux facial : l\'obligation vaut moins que le pair.' : 'Le taux facial dépasse le taux du marché : l\'obligation vaut plus que le pair.',
          'Taux et cours varient en sens inverse : si les taux montent, le cours **baisse**.',
        ],
      };
    },
  },
  {
    id: 'g6-portefeuille', ue: 6, ch: '4.3', title: 'Rentabilité et risque d\'un portefeuille de deux titres', level: 3,
    make(r) {
      const a = r.int(40, 80, 5) / 1000, b = r.int(90, 140, 5) / 1000, sa = r.int(60, 120, 10) / 1000, sb = r.int(160, 280, 10) / 1000, x = r.int(3, 7) / 10, rho = r.pick([-0.3, -0.1, 0.1, 0.2, 0.4, 0.6]);
      const e = x * a + (1 - x) * b, cov = rho * sa * sb, v = x * x * sa * sa + (1 - x) ** 2 * sb * sb + 2 * x * (1 - x) * cov, s = Math.sqrt(v), avg = x * sa + (1 - x) * sb;
      return {
        enonce: ['Un portefeuille contient ' + pct(x) + ' de titres A et ' + pct(1 - x) + ' de titres B.', table(['Titre', 'Rentabilité espérée', 'Écart-type'], [['A', pct(a), pct(sa)], ['B', pct(b), pct(sb)]]), 'Le coefficient de corrélation entre A et B est de ' + frx(rho) + '.'],
        fields: [num('Rentabilité espérée du portefeuille', 100 * e, { unit: '%', dec: 2, tol: 0.02 }), num('Écart-type du portefeuille', 100 * s, { unit: '%', dec: 2, tol: 0.05 })],
        solution: [
          'Espérance : ' + frx(x) + ' × ' + pct(a) + ' + ' + frx(1 - x) + ' × ' + pct(b) + ' = **' + pct(e) + '**.',
          { f: 'σ² = x²σA² + (1 − x)²σB² + 2x(1 − x) × ρ × σA × σB' },
          'Covariance : ' + frx(rho) + ' × ' + frx(sa, 3) + ' × ' + frx(sb, 3) + ' = ' + frx(cov, 6) + '.',
          'Variance : ' + frx(v, 6) + ' ; écart-type : **' + pct(s) + '**.',
          'La moyenne pondérée des écarts-types serait de ' + pct(avg) + ' : la diversification réduit le risque dès que la corrélation est inférieure à 1.',
        ],
      };
    },
  },
  {
    id: 'g6-credit-bail', ue: 6, ch: '3.3a', title: 'Achat au comptant ou crédit-bail', level: 3,
    make(r) {
      const n = r.pick([4, 5]), V = n * r.int(10, 40) * 1000, t = r.int(3, 6) / 100, L = Math.round(V / annuity(t + r.int(-1, 5) / 100, n) / 100) * 100;
      const f = annuity(t, n), ec = V / n * IS, A = V - ec * f, B = L * (1 - IS) * f, cb = B < A;
      return {
        enonce: ['Un matériel de ' + eur(V) + ' HT, sans valeur au bout de ' + n + ' ans, peut être :', { ul: ['acheté au comptant et amorti en linéaire sur ' + n + ' ans ;', 'pris en crédit-bail : ' + n + ' redevances annuelles de ' + eur(L) + ' HT, versées en fin d\'année, sans levée de l\'option.'] }, 'Impôt : 25 %, payé ou économisé la même année. Taux d\'actualisation net d\'impôt : ' + pct(t) + '. Compare le coût net actualisé des deux solutions.'],
        fields: [num('Économie annuelle d\'impôt sur les dotations', ec), num('Coût net actualisé de l\'achat', A), num('Coût net actualisé du crédit-bail', B), choice('Solution la moins coûteuse', ['Achat au comptant', 'Crédit-bail'], cb ? 1 : 0)],
        solution: [
          'Coefficient d\'actualisation de ' + n + ' flux de fin d\'année à ' + pct(t) + ' : ' + frx(f, 5) + '.',
          'Achat : dotation ' + eur(V / n) + ', économie d\'impôt ' + eur(ec) + ' par an. Coût : ' + fr(V) + ' − ' + fr(ec) + ' × ' + frx(f, 5) + ' = **' + eur(A) + '**.',
          'Crédit-bail : redevance nette d\'impôt ' + fr(L) + ' × 75 % = ' + eur(L * 0.75) + '. Coût : ' + fr(L * 0.75) + ' × ' + frx(f, 5) + ' = **' + eur(B) + '**.',
          'La solution la moins coûteuse est **' + (cb ? 'le crédit-bail' : 'l\'achat au comptant') + '**, avec un écart de ' + eur(Math.abs(A - B)) + '.',
          { w: 'En crédit-bail, pas d\'amortissement : l\'entreprise n\'est pas propriétaire. Elle perd donc l\'économie d\'impôt sur les dotations, mais gagne celle sur les redevances.' },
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
    id: 'g6-flux', ue: 6, ch: '1.5b', title: 'Tableau de flux de trésorerie simplifié', level: 2,
    make(r) {
      const k = 1000, caf = r.int(120, 300) * k, db = r.int(-30, 80) * k, inv = r.int(80, 260) * k, ces = r.int(0, 30) * k, emp = r.int(0, 15) * 10 * k, rem = r.int(20, 80) * k, div = r.int(10, 60) * k, cap0 = r.pick([0, 0, 50, 80]) * k, t0 = r.int(10, 90) * k;
      const A = caf - db, B = ces - inv, C = emp + cap0 - rem - div, d = A + B + C;
      return {
        enonce: ['Données de l\'exercice de ' + company(r) + ' :', table(['Élément', 'Montant'], [['Capacité d\'autofinancement', caf], ['Variation du BFR lié à l\'activité', db], ['Acquisitions d\'immobilisations', inv], ['Cessions d\'immobilisations', ces], ['Nouveaux emprunts', emp], ['Remboursements d\'emprunts', rem], ['Augmentation de capital en numéraire', cap0], ['Dividendes versés', div], ['Trésorerie d\'ouverture', t0]])],
        fields: [num('Flux de trésorerie lié à l\'activité', A), num('Flux lié aux investissements', B), num('Flux lié au financement', C), num('Trésorerie de clôture', t0 + d)],
        solution: [
          'Activité : CAF − variation du BFR = ' + fr(caf) + ' − (' + fr(db) + ') = **' + eur(A) + '**.',
          'Investissement : cessions − acquisitions = ' + fr(ces) + ' − ' + fr(inv) + ' = **' + eur(B) + '**.',
          'Financement : emprunts + capital − remboursements − dividendes = **' + eur(C) + '**.',
          'Variation de trésorerie : ' + fr(d) + ' ; trésorerie de clôture : ' + fr(t0) + ' + (' + fr(d) + ') = **' + eur(t0 + d) + '**.',
          A >= -B ? 'L\'activité finance tous les investissements : l\'entreprise dégage un flux disponible.' : 'L\'activité ne suffit pas à financer les investissements : le reste vient du financement externe ou de la trésorerie.',
          { w: 'Une hausse du BFR consomme de la trésorerie : on la retranche. Une baisse en libère : on l\'ajoute.' },
        ],
      };
    },
  },
];
