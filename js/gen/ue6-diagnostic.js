// Exercices chiffrés de l'UE 6, partie 1 : le diagnostic financier.
import { cap, choice, company, eur, fr, frx, num, pct, signed, table, unit } from './kit.js';

const IS = 0.25;

// Phrase de conclusion d'un tableau des emplois et des ressources, selon le signe des trois variations.
function cashComment(frng, bfr, cash) {
  if (cash === 0) return 'La trésorerie ne change pas.';
  if (cash < 0) return 'La trésorerie baisse : ' + (frng >= 0 ? 'le besoin en fonds de roulement augmente plus que le fonds de roulement.' : 'les ressources durables n\'ont pas couvert les emplois durables' + (bfr > 0 ? ', et le besoin en fonds de roulement a augmenté.' : '.'));
  if (frng < 0) return 'La trésorerie progresse seulement parce que le besoin en fonds de roulement diminue : les ressources durables n\'ont pas couvert les emplois durables.';
  return 'La trésorerie progresse : les ressources durables couvrent les emplois durables' + (bfr > 0 ? ' et la hausse du besoin en fonds de roulement.' : ', et le besoin en fonds de roulement n\'augmente pas.');
}

// Phrase de conclusion d'un bilan fonctionnel, selon le signe du FRNG, du BFR et de la trésorerie nette.
function balanceComment(frng, bfr, cash) {
  if (bfr < 0) return 'Le BFR est négatif : c\'est une ressource. ' + (cash >= 0 ? 'La trésorerie n\'est pas en danger.' : 'Mais le FRNG est négatif : les ressources stables ne paient pas les emplois stables, et l\'entreprise dépend de ses concours bancaires.');
  if (cash === 0) return 'Le FRNG finance exactement le BFR : la trésorerie est nulle.';
  return cash < 0 ? 'Le FRNG ne couvre pas tout le BFR : l\'entreprise dépend de ses concours bancaires.' : 'Le FRNG finance tout le BFR et laisse une trésorerie positive.';
}

export default [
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
    id: 'g6-sig-retraites', ue: 6, ch: '1.2a', title: 'Soldes retraités : crédit-bail, intérim et participation', level: 3,
    make(r) {
      const k = 1000, n = r.int(4, 6), am = r.int(8, 40) * k, V = n * am, it = r.int(2, 9) * k, L = am + it, interim = r.int(10, 60) * k, part = r.pick([0, 6, 9, 14, 20]) * k;
      const va = r.int(600, 1600) * k, ebe = Math.round(va * r.int(18, 34) / 100 / k) * k, re = ebe - r.int(40, 120) * k, caf = Math.round(ebe * r.int(68, 82) / 100 / k) * k;
      return {
        enonce: ['Soldes calculés à partir du compte de résultat de ' + company(r) + ' :', table(['Solde', 'Montant'], [['Valeur ajoutée', va], ['Excédent brut d\'exploitation', ebe], ['Résultat d\'exploitation', re], ['Capacité d\'autofinancement', caf]]),
          { ul: ['une machine de ' + eur(V) + ' est louée en crédit-bail ; elle serait amortie sur ' + n + ' ans, sans valeur à la fin ; redevances de l\'année : ' + eur(L) + ' ;', 'le personnel intérimaire a coûté ' + eur(interim) + ' ;', part ? 'la participation des salariés s\'élève à ' + eur(part) + '.' : 'il n\'y a pas de participation des salariés.'] },
          'Calcule les soldes après retraitement.'],
        fields: [num('Valeur ajoutée retraitée', va + L + interim), num('EBE retraité', ebe + L - part), num('Résultat d\'exploitation retraité', re + it - part), num('CAF retraitée', caf + am)],
        solution: [
          'La redevance se partage en deux : amortissement ' + fr(V) + ' ÷ ' + n + ' = ' + eur(am) + ' ; intérêts ' + fr(L) + ' − ' + fr(am) + ' = ' + eur(it) + '.',
          table(['Retraitement', 'VA', 'EBE', 'Résultat d\'exploitation', 'CAF'], [
            ['Avant', va, ebe, re, caf], ['Redevances retirées des charges externes', L, L, L, L], ['Amortissement du bien', '', '', -am, ''], ['Intérêts, placés en charges financières', '', '', '', -it],
            ['Intérim, placé en charges de personnel', interim, 0, 0, 0], ...(part ? [['Participation, placée en charges de personnel', '', -part, -part, 0]] : [])], { foot: ['Après', va + L + interim, ebe + L - part, re + it - part, caf + am] }),
          'L\'intérim quitte les charges externes et rejoint le personnel : la valeur ajoutée augmente, l\'EBE ne change pas.',
          { w: 'Le résultat net ne change jamais : un retraitement déplace des charges, il n\'en supprime pas.' },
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
          { h: 'À partir de l\'EBE' },
          'EBE + produits encaissables − charges décaissables : ' + fr(ebe) + ' + ' + fr(pf) + ' − ' + fr(cf) + ' − ' + fr(is) + ' = **' + eur(caf) + '**.',
          { h: 'À partir du résultat net' },
          table(['Élément', 'Montant'], [['Résultat net', rn], ['+ Dotations', dap + dpv + di], ['− Reprises', -rep], ['+ Valeur comptable des éléments cédés', vnc], ['− Prix de cession', -pc], ['− Quote-part de subvention', -qp]], { foot: ['CAF', caf] }),
          'Autofinancement = CAF − dividendes versés = **' + eur(caf - div) + '**.',
          { w: 'Le prix de cession est encaissé, mais il est exclu de la CAF : c\'est une ressource du plan de financement, pas de l\'activité courante. Depuis 2025, les cessions sont en 657 et 757, dans l\'exploitation : pense à les retirer.' },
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
          'Vérification : ' + pct(Re) + ' + (' + pct(Re) + ' − ' + pct(id, 3) + ') × ' + frx(D / CP, 4) + ' ≈ ' + pct(Rf) + '. Effet de levier : **' + frx(100 * (Rf - Re)) + ' points**.',
          up ? 'La rentabilité économique dépasse le coût net de la dette : s\'endetter augmente la rentabilité des associés, mais aussi leur risque.' : 'La rentabilité économique est inférieure au coût net de la dette : l\'endettement réduit la rentabilité des associés (effet de massue).',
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
    id: 'g6-liquidite', ue: 6, ch: '1.3b', title: 'Bilan financier : solvabilité, autonomie et liquidité', level: 1,
    make(r) {
      const k = 1000, st = r.int(80, 420) * k, cr = r.int(150, 500) * k, di = r.int(5, 90) * k, fixe = r.int(500, 1500) * k, A = fixe + st + cr + di, ct = Math.round((cr + di) * r.int(65, 150) / 100 / k) * k, cp = Math.round((A - ct) * r.int(40, 75) / 100 / k) * k, lt = A - ct - cp;
      const g = (st + cr + di) / ct, red = (cr + di) / ct, im = di / ct, auto = cp / A;
      return {
        enonce: ['Bilan financier de ' + company(r) + ' (fourni, en euros) :', table(['Actif', 'Montant', 'Passif', 'Montant'], [['À plus d\'un an', fixe, 'Capitaux propres', cp], ['Stocks', st, 'Dettes à plus d\'un an', lt], ['Créances', cr, 'Dettes à moins d\'un an', ct], ['Disponibilités', di, '', '']], { foot: ['Total', A, 'Total', A] }), 'Calcule les ratios (deux décimales).'],
        fields: [num('Solvabilité générale', A / (lt + ct), unit('', 2, 0.011)), num('Autonomie financière (capitaux propres ÷ total du passif)', 100 * auto, unit('%', 1, 0.11)), num('Liquidité générale', g, unit('', 2, 0.011)), num('Liquidité réduite', red, unit('', 2, 0.011)), num('Liquidité immédiate', im, unit('', 2, 0.011)), choice('Sans vendre ses stocks, l\'entreprise peut-elle payer ses dettes à moins d\'un an ?', ['Oui', 'Non'], red >= 1 ? 0 : 1)],
        solution: [
          'Solvabilité : ' + fr(A) + ' ÷ (' + fr(lt) + ' + ' + fr(ct) + ') = **' + frx(A / (lt + ct)) + '**. Au-dessus de 1, les biens couvrent toutes les dettes.',
          'Autonomie : ' + fr(cp) + ' ÷ ' + fr(A) + ' = **' + pct(auto, 1) + '**' + (auto < 0.2 ? ', moins que les 20 à 25 % souvent demandés par les banques.' : '.'),
          'Liquidité générale : (' + fr(st) + ' + ' + fr(cr) + ' + ' + fr(di) + ') ÷ ' + fr(ct) + ' = **' + frx(g) + '**.',
          'Liquidité réduite, sans les stocks : ' + fr(cr + di) + ' ÷ ' + fr(ct) + ' = **' + frx(red) + '**.',
          'Liquidité immédiate : ' + fr(di) + ' ÷ ' + fr(ct) + ' = **' + frx(im) + '**.',
          red >= 1 ? 'Les créances et l\'argent disponible couvrent les dettes à court terme : l\'entreprise est liquide.' : 'Sans vendre ses stocks, l\'entreprise ne peut pas tout payer : elle dépend de leur rotation, d\'un crédit ou du délai accordé par ses fournisseurs.',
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
          balanceComment(frng, bfre + bfrhe, tn2),
        ],
      };
    },
  },
  {
    id: 'g6-emplois-ressources', ue: 6, ch: '1.5a', title: 'Tableau des emplois et des ressources : compléter et expliquer', level: 3,
    make(r) {
      const k = 1000, caf = r.int(90, 260) * k, inv = r.int(80, 320) * k, ces = r.int(0, 25) * k, emp = r.int(0, 18) * 10 * k, rem = r.int(20, 70) * k, div = r.int(0, 50) * k;
      const E = div + inv + rem, R = caf + ces + emp, dF = R - E;
      const base = { st: r.int(80, 220) * k, cl: r.int(150, 380) * k, fo: r.int(100, 240) * k, fs: r.int(40, 110) * k, he: r.int(5, 30) * k, dh: r.int(5, 30) * k };
      const v = { st: r.int(-20, 45) * k, cl: r.int(-25, 60) * k, fo: r.int(-25, 40) * k, fs: r.int(-12, 20) * k, he: r.int(-4, 10) * k, dh: r.int(-4, 12) * k };
      const dE = v.st + v.cl - v.fo - v.fs, dH = v.he - v.dh, dT = dF - dE - dH;
      const d0 = r.int(20, 90) * k, c0 = r.int(0, 25) * k, d1 = Math.max(d0 + dT, 5 * k), c1 = c0 + d1 - (d0 + dT); // la baisse de trésorerie vide la banque, puis creuse le découvert
      const move = (label, x, actif) => [label, (actif ? x > 0 : x < 0) ? Math.abs(x) : '', (actif ? x < 0 : x > 0) ? Math.abs(x) : ''];
      return {
        enonce: ['Informations de l\'exercice N de ' + company(r) + ' (en euros) :', table(['Opération', 'Montant'], [['Capacité d\'autofinancement', caf], ['Acquisitions d\'immobilisations', inv], ['Cessions d\'immobilisations (prix)', ces], ['Nouvel emprunt', emp], ['Remboursements d\'emprunts', rem], ['Dividendes payés', div]]),
          table(['Bas du bilan fonctionnel', 'N−1', 'N'], [['Stocks', base.st, base.st + v.st], ['Créances clients', base.cl, base.cl + v.cl], ['Fournisseurs', base.fo, base.fo + v.fo], ['Dettes fiscales et sociales', base.fs, base.fs + v.fs], ['Créances hors exploitation', base.he, base.he + v.he], ['Dettes hors exploitation', base.dh, base.dh + v.dh], ['Disponibilités', d0, d1], ['Découverts bancaires', c0, c1]]),
          'Calcule les variations. Une hausse est positive, une baisse est négative.'],
        fields: [num('Total des emplois durables', E), num('Total des ressources durables', R), num('Variation du FRNG', dF), num('Variation du BFR d\'exploitation', dE), num('Variation du BFR hors exploitation', dH), num('Variation de la trésorerie nette', dT)],
        solution: [
          { h: 'Première partie : le haut du bilan' },
          table(['Emplois', 'Montant', 'Ressources', 'Montant'], [['Dividendes', div, 'CAF', caf], ['Acquisitions', inv, 'Cessions', ces], ['Remboursements', rem, 'Nouvel emprunt', emp]], { foot: ['Total', E, 'Total', R] }),
          'Variation du FRNG : ' + fr(R) + ' − ' + fr(E) + ' = **' + eur(dF) + '**.',
          { h: 'Seconde partie : le bas du bilan' },
          table(['Poste', 'Besoin', 'Dégagement'], [move('Stocks', v.st, true), move('Créances clients', v.cl, true), move('Fournisseurs', v.fo, false), move('Dettes fiscales et sociales', v.fs, false), move('Créances hors exploitation', v.he, true), move('Dettes hors exploitation', v.dh, false), move('Disponibilités', d1 - d0, true), move('Découverts bancaires', c1 - c0, false)]),
          'BFR d\'exploitation : **' + signed(dE) + ' €**. BFR hors exploitation : **' + signed(dH) + ' €**. Trésorerie nette : (' + fr(d1) + ' − ' + fr(c1) + ') − (' + fr(d0) + ' − ' + fr(c0) + ') = **' + eur(dT) + '**.',
          'Contrôle : ' + fr(dF) + ' − (' + fr(dE + dH) + ') = ' + fr(dT) + '.',
          cashComment(dF, dE + dH, dT),
          { w: 'Besoin : un actif augmente ou une dette diminue. Dégagement : un actif diminue ou une dette augmente.' },
        ],
      };
    },
  },
  {
    id: 'g6-flux', ue: 6, ch: '1.5b', title: 'Excédent de trésorerie d\'exploitation et lecture des flux', level: 2,
    make(r) {
      const k = 1000, ebe = r.int(140, 420) * k, dE = r.int(-40, 130) * k, caf = Math.round(ebe * r.int(66, 84) / 100 / k) * k, dA = dE + r.int(-6, 8) * k, inv = r.int(60, 340) * k, ces = r.int(0, 25) * k, emp = r.int(0, 20) * 10 * k, rem = r.int(20, 80) * k, div = r.int(0, 50) * k;
      const ete = ebe - dE, A = caf - dA, B = ces - inv, C = emp - rem - div, free = A + B;
      return {
        enonce: ['Données de l\'exercice de ' + company(r) + ' :', table(['Élément', 'Montant'], [['Excédent brut d\'exploitation (EBE)', ebe], ['Variation du BFR d\'exploitation', dE], ['Capacité d\'autofinancement', caf], ['Variation du BFR lié à l\'activité', dA], ['Acquisitions d\'immobilisations', inv], ['Cessions d\'immobilisations', ces], ['Nouvel emprunt', emp], ['Remboursements d\'emprunts', rem], ['Dividendes versés', div]])],
        fields: [num('Excédent de trésorerie d\'exploitation (ETE)', ete), num('Flux net de trésorerie d\'activité', A), num('Trésorerie disponible après investissements', free), num('Variation de la trésorerie', free + C), choice('L\'activité paie-t-elle les investissements ?', ['Oui, entièrement', 'Non, il faut une autre ressource'], free >= 0 ? 0 : 1)],
        solution: [
          'ETE = EBE − variation du BFR d\'exploitation = ' + fr(ebe) + ' − (' + fr(dE) + ') = **' + eur(ete) + '**.',
          'Flux d\'activité = CAF − variation du BFR lié à l\'activité = ' + fr(caf) + ' − (' + fr(dA) + ') = **' + eur(A) + '**.',
          'Flux d\'investissement = ' + fr(ces) + ' − ' + fr(inv) + ' = ' + eur(B) + '. Après investissements : ' + fr(A) + ' + (' + fr(B) + ') = **' + eur(free) + '**.',
          'Flux de financement = ' + fr(emp) + ' − ' + fr(rem) + ' − ' + fr(div) + ' = ' + eur(C) + '. Variation de trésorerie : **' + eur(free + C) + '**.',
          dE > 0.25 * ebe ? 'Attention : le besoin en fonds de roulement absorbe ' + pct(dE / ebe, 0) + ' de l\'EBE. L\'activité est rentable, mais une partie de l\'argent reste bloquée dans les stocks et chez les clients.' : dE < 0 ? 'Le besoin en fonds de roulement diminue : l\'exploitation encaisse plus que son EBE.' : 'Le besoin en fonds de roulement augmente modérément : l\'EBE se transforme bien en argent.',
          free >= 0 ? 'L\'activité paie les investissements et laisse de quoi rembourser ou distribuer.' : 'L\'activité ne suffit pas : l\'emprunt, un apport ou la réserve de trésorerie complète.',
        ],
      };
    },
  },
  {
    id: 'g6-rotation', ue: 6, ch: '1.6', title: 'Délais de paiement et rotation des stocks', level: 1,
    make(r) {
      const CA = r.int(12, 60) * 100000, ach = Math.round(CA * r.int(40, 58) / 100 / 1000) * 1000, dc = r.int(35, 75), dfo = r.int(30, 70), ds = r.int(20, 80);
      const cli = Math.round(CA * 1.2 * dc / 360 / 100) * 100, fou = Math.round(ach * 1.2 * dfo / 360 / 100) * 100, cout = Math.round(ach * r.int(97, 103) / 100 / 1000) * 1000, stock = Math.round(cout * ds / 360 / 100) * 100;
      const a = cli * 360 / (CA * 1.2), b = fou * 360 / (ach * 1.2), c = stock * 360 / cout;
      return {
        enonce: [cap(company(r)) + ', négociant, communique (TVA à 20 %, année de 360 jours) :', table(['Donnée', 'Montant'], [['Chiffre d\'affaires HT', CA], ['Achats de marchandises HT', ach], ['Coût d\'achat des marchandises vendues', cout], ['Stock moyen de marchandises', stock], ['Créances clients TTC au bilan', cli], ['Dettes fournisseurs TTC', fou]])],
        fields: [num('Délai moyen de règlement des clients', a, { unit: 'jours', dec: 0, tol: 0.6 }), num('Délai moyen de règlement des fournisseurs', b, { unit: 'jours', dec: 0, tol: 0.6 }), num('Durée moyenne de stockage', c, { unit: 'jours', dec: 0, tol: 0.6 })],
        solution: [
          { f: 'Clients : créances × 360 / CA TTC\nFournisseurs : dettes × 360 / achats TTC\nStocks : stock moyen × 360 / coût d\'achat des marchandises vendues' },
          'Clients : ' + fr(cli) + ' × 360 / ' + fr(CA * 1.2) + ' = **' + fr(a) + ' jours**.',
          'Fournisseurs : ' + fr(fou) + ' × 360 / ' + fr(ach * 1.2) + ' = **' + fr(b) + ' jours**.',
          'Stocks : ' + fr(stock) + ' × 360 / ' + fr(cout) + ' = **' + fr(c) + ' jours**.',
          { w: 'Numérateur et dénominateur doivent être homogènes : les créances et dettes sont TTC, donc le chiffre d\'affaires et les achats aussi. Le stock est HT.' },
        ],
      };
    },
  },
];
