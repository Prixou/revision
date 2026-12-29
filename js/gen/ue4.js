// Exercices chiffrés de l'UE 4 (droit fiscal). Les barèmes et seuils sont dans rates.js.
// La calculatrice est interdite à l'épreuve : les montants tirés au sort se calculent à la main.
import { cap, choice, company, eur, fr, frx, num, pct, sum, table } from './kit.js';
import { CAPITAL, ENREGISTREMENT, FONCIER, IR, IS, LABEL, MECENAT, MICRO, TVA, VEHICULES, byBrackets, corporateTax, quickTax } from './rates.js';

const k = 1000;
const pme = 'Elle remplit les conditions du taux réduit des PME (chiffre d\'affaires inférieur à 10 M€, capital libéré et détenu à 75 % au moins par des personnes physiques).';
const YES = ['Oui', 'Non'];

// Pourcentage posé à la main : 12,8 % = 10 % + 2 % + 0,8 %.
const byHand = (x, rate) => {
  const t = Math.round(1000 * rate);
  const parts = [t - t % 100, t % 100 - t % 10, t % 10].filter(Boolean).map((p) => p / 1000);
  return parts.map((p) => pct(p) + ' = ' + frx(x * p)).join(' ; ') + '. Total : **' + eur(x * rate) + '**.';
};

export default [
  {
    id: 'g4-main', ue: 4, ch: '2.1e', chs: ['2.3c', '3.1e'], title: 'Calculer sans calculatrice : cinq opérations courantes', level: 1,
    make(r) {
      const ht = 125 * r.int(16, 380), ttc = 60 * r.int(20, 900), low = 200 * r.int(10, 150), pay = 100 * r.int(40, 400), profit = IS.plafondReduit + 1000 * r.int(5, 120);
      const year = 120 * r.int(10, 150), months = r.int(2, 11), daily = r.int(5, 60), days = r.int(20, 340), div = 500 * r.int(4, 90), over = 100 * r.int(10, 170), from = IR.tranches[1][0];
      const sales = r.pick([400, 500, 800, 1250]) * k, share = 10 * r.int(55, 95) + r.pick([0, 3, 6]), coef = Math.ceil(share / 10) / 100;
      const s = r.sample([
        ['TVA à 20 % sur ' + eur(ht) + ' hors taxes.', ht * TVA.normal, 'Divise par 5 : ' + fr(ht) + ' ÷ 5 = **' + eur(ht * TVA.normal) + '**. Ou double les 10 % : ' + frx(ht / 10) + ' × 2.'],
        ['TVA à 20 % contenue dans ' + eur(ttc) + ' toutes taxes comprises.', ttc / 6, 'La taxe vaut 20 pour 120 de prix TTC : divise par 6. ' + fr(ttc) + ' ÷ 6 = **' + eur(ttc / 6) + '**. Prendre 20 % du prix TTC serait faux.'],
        ['TVA à 5,5 % sur ' + eur(low) + ' hors taxes.', low * 0.055, '10 % = ' + fr(low / 10) + ' ; 5 % = la moitié, ' + fr(low / 20) + ' ; 0,5 % = un dixième de ce résultat, ' + fr(low / 200) + '. Total : **' + eur(low * 0.055) + '**.'],
        ['Acompte d\'IS égal au quart d\'un impôt de ' + eur(pay) + '.', pay / 4, 'Divise deux fois par 2 : ' + fr(pay) + ', puis ' + fr(pay / 2) + ', puis **' + eur(pay / 4) + '**.'],
        ['IS d\'une PME au taux réduit, pour un bénéfice de ' + eur(profit) + '.', corporateTax(profit, true), 'Taux de ' + pct(IS.reduit) + ' jusqu\'à ' + fr(IS.plafondReduit) + ' : ' + byHand(IS.plafondReduit, IS.reduit) + ' Reste : ' + fr(profit) + ' − ' + fr(IS.plafondReduit) + ' = ' + fr(profit - IS.plafondReduit) + ', divisé par 4 = ' + fr((profit - IS.plafondReduit) * IS.normal) + '. IS : **' + eur(corporateTax(profit, true)) + '**.'],
        ['Amortissement annuel de ' + eur(year) + ', pour un bien utilisé ' + months + ' mois dans l\'année.', year * months / 12, 'Un mois : ' + fr(year) + ' ÷ 12 = ' + fr(year / 12) + '. Puis ' + fr(year / 12) + ' × ' + months + ' = **' + eur(year * months / 12) + '**.'],
        ['Amortissement annuel de ' + eur(360 * daily) + ', pour un bien utilisé ' + days + ' jours (année de 360 jours).', daily * days, 'Un jour : ' + fr(360 * daily) + ' ÷ 360 = ' + daily + '. Puis ' + daily + ' × ' + days + ' = **' + eur(daily * days) + '**.'],
        ['Impôt au taux de ' + pct(CAPITAL.pfuIR) + ' sur ' + eur(div) + ' de dividendes.', div * CAPITAL.pfuIR, byHand(div, CAPITAL.pfuIR)],
        ['Prélèvements sociaux de ' + pct(CAPITAL.ps) + ' sur ' + eur(div) + ' de dividendes.', div * CAPITAL.ps, byHand(div, CAPITAL.ps)],
        ['Dividendes de ' + eur(div) + ', après l\'abattement de ' + pct(CAPITAL.abattementDividendes) + '.', div * (1 - CAPITAL.abattementDividendes), 'Il reste ' + pct(1 - CAPITAL.abattementDividendes) + ' : ' + fr(div / 10) + ' × ' + frx(10 - 10 * CAPITAL.abattementDividendes) + ' = **' + eur(div * (1 - CAPITAL.abattementDividendes)) + '**.'],
        ['Impôt de la tranche à ' + pct(IR.tranches[1][1]) + ', pour un quotient de ' + eur(from + over) + ' (la tranche commence à ' + eur(from) + ').', over * IR.tranches[1][1], fr(from + over) + ' − ' + fr(from) + ' = ' + fr(over) + '. ' + byHand(over, IR.tranches[1][1])],
        ['Coefficient de taxation : ' + eur(sales * share / 1000) + ' de ventes taxées sur ' + eur(sales) + ' au total.', coef, '1 % du total = ' + fr(sales / 100) + '. ' + fr(sales * share / 1000) + ' ÷ ' + fr(sales / 100) + ' = ' + frx(share / 10) + ' %, arrondi au centième supérieur : **' + frx(coef) + '**.', { unit: '', dec: 2, tol: 0.001 }],
      ], 5);
      return {
        enonce: ['La calculatrice est interdite à l\'épreuve. Pose chaque opération sur une feuille et vise cinq minutes en tout.', { ol: s.map((x) => x[0]) }],
        fields: s.map((x, i) => num('Opération ' + (i + 1), x[1], x[3])),
        solution: [{ ol: s.map((x) => x[2]) }, { w: 'Vérifie toujours l\'ordre de grandeur : l\'erreur la plus fréquente est un zéro de trop ou de moins.' }],
        d: LABEL,
      };
    },
  },
  {
    id: 'g4-exigibilite', ue: 4, ch: '2.1b', title: 'Exigibilité de la TVA : sur quelle déclaration ?', level: 1,
    make(r) {
      const M = ['mars', 'avril', 'mai', 'juin'], ans = [...M, 'pas de TVA à déclarer'];
      const pool = [
        ['Marchandises livrées le 28 mars, facturées le 4 avril, payées en mai.', 0, 'Vente de biens : la TVA est exigible à la **livraison**, donc en mars.'],
        ['Prestation de conseil terminée le 20 mars, facturée le 31 mars, payée le 15 mai (pas d\'option pour les débits).', 2, 'Prestation de services : la TVA est exigible à l\'**encaissement**, donc en mai.'],
        ['Prestation de maintenance facturée le 12 avril, payée le 3 juin ; le prestataire a opté pour les débits.', 1, 'Option pour les débits : la TVA est exigible dès l\'inscription au débit du compte client, en pratique la **facturation**, donc en avril.'],
        ['Acompte encaissé le 10 avril sur des meubles qui seront livrés en juin.', 1, 'Depuis 2023, la TVA est exigible dès l\'**encaissement de l\'acompte**, même pour une livraison de biens.'],
        ['Acompte encaissé le 5 mars sur des travaux d\'installation réalisés en mai.', 0, 'Prestation de services : chaque encaissement, **acompte compris**, rend la TVA exigible.'],
        ['Machine vendue à crédit et livrée le 30 avril, payée en trois fois à partir de juin.', 1, 'Vente de biens : seule la **livraison** compte, pas les paiements.'],
        ['Acquisition intracommunautaire : marchandises reçues le 25 mars, facture datée du 8 avril.', 1, 'Acquisition intracommunautaire : exigibilité le 15 du mois suivant la livraison, ou à la **date de la facture** si elle est émise avant. Ici le 8 avril.'],
        ['Marchandises expédiées à un client installé au Canada le 14 mai.', 4, 'Exportation hors de l\'Union européenne : livraison **exonérée**, sous réserve du justificatif de sortie du territoire.'],
      ];
      const s = r.sample(pool, 5);
      return {
        enonce: ['Une entreprise au régime réel normal mensuel te demande sur la déclaration de quel mois porter la TVA de chaque opération.', { ol: s.map((x) => x[0]) }],
        fields: s.map((x, i) => choice('Opération ' + (i + 1), ans, x[1])),
        solution: [{ ol: s.map((x) => x[2]) }, { w: 'Distingue le fait générateur (l\'événement qui crée la taxe) de l\'exigibilité (la date à laquelle l\'État peut la réclamer). C\'est l\'exigibilité qui commande la déclaration, et aussi le droit à déduction du client.' }],
      };
    },
  },
  {
    id: 'g4-territorialite', ue: 4, ch: '2.1a', title: 'TVA et échanges internationaux : quel traitement ?', level: 2,
    make(r) {
      const ans = ['TVA française facturée au client', 'Livraison exonérée, facture sans TVA', 'TVA autoliquidée par l\'acheteur français', 'Hors du champ de la TVA française : le client étranger autoliquide'];
      const pool = [
        ['Vente de vin, livré depuis Dijon à un restaurateur belge qui a fourni son numéro de TVA.', 1, 'Livraison intracommunautaire entre assujettis : **exonérée** en France ; le client belge déclare l\'acquisition chez lui. Il faut son numéro de TVA valide et la preuve du transport.'],
        ['Vente d\'outillage expédié de Lyon à une société marocaine.', 1, 'Exportation : **exonérée**, avec le justificatif de sortie du territoire douanier.'],
        ['Achat de tissus à un fournisseur italien, livrés à Lille.', 2, 'Acquisition intracommunautaire : la TVA est due en France par **l\'acheteur**, qui la collecte et la déduit sur la même déclaration.'],
        ['Importation de composants depuis la Chine, livrés à Nantes.', 2, 'Importation : la TVA est due par l\'importateur et **autoliquidée** sur sa déclaration de TVA depuis 2022.'],
        ['Prestation d\'audit réalisée par un cabinet de Paris pour une entreprise espagnole.', 3, 'Prestation entre assujettis : le lieu d\'imposition est celui du **preneur**. Pas de TVA française ; le client espagnol autoliquide dans son pays.'],
        ['Étude réalisée par un bureau d\'ingénieurs allemand pour une société de Tours.', 2, 'Prestation entre assujettis : lieu du preneur, donc la France. Le prestataire est étranger : la société de Tours **autoliquide**.'],
        ['Vente en magasin, à Strasbourg, d\'un meuble emporté par un particulier allemand.', 0, 'Vente sur place à un particulier : livraison en France, **TVA française**.'],
        ['Travaux de peinture dans des bureaux situés à Lyon, facturés à leur propriétaire suisse par un artisan français.', 0, 'Prestation rattachée à un immeuble : imposable **au lieu de l\'immeuble**, donc en France, quel que soit le client.'],
      ];
      const s = r.sample(pool, 5);
      return {
        enonce: ['Choisis le traitement de TVA de chaque opération, du point de vue de l\'entreprise française.', { ol: s.map((x) => x[0]) }],
        fields: s.map((x, i) => choice('Opération ' + (i + 1), ans, x[1])),
        solution: [{ ol: s.map((x) => x[2]) }, 'Méthode : bien ou service ? Client assujetti ou particulier ? D\'où part le bien et où arrive-t-il ? Puis seulement le régime.'],
      };
    },
  },
  {
    id: 'g4-tva', ue: 4, ch: '2.1e', title: 'TVA à payer au titre d\'un mois', level: 2,
    make(r) {
      const t = TVA.normal, v = r.int(60, 200) * k, ex = r.int(10, 60) * k, sf = r.int(8, 30) * k, se = r.int(5, 25) * k, ac = r.int(2, 12) * k, a = r.int(25, 90) * k, aic = r.int(5, 30) * k, hon = r.int(2, 9) * k, m = r.int(5, 40) * k, auto = r.int(18, 32) * k, cr = r.pick([0, 0, r.int(3, 30) * 100]);
      const col = (v + se + ac + aic) * t, dI = m * t, dA = (a + aic) * t, net = col - dI - dA - cr;
      return {
        enonce: [cap(company(r)) + ', au régime réel normal mensuel, n\'a pas opté pour les débits. Opérations de mai, hors taxes, au taux de 20 % :', { ul: [
          'marchandises livrées en France : ' + eur(v) + ' ; marchandises exportées au Canada : ' + eur(ex) + ' ;', 'prestations de services facturées : ' + eur(sf) + ' ; prestations encaissées dans le mois : ' + eur(se) + ' ;', 'acompte encaissé sur une livraison de biens prévue en juin : ' + eur(ac) + ' ;',
          'achats de marchandises livrées par des fournisseurs français : ' + eur(a) + ' ;', 'acquisitions intracommunautaires de marchandises (exigibles en mai) : ' + eur(aic) + ' ;', 'honoraires d\'avocat facturés en mai, payés en juin : ' + eur(hon) + ' ;', 'achat d\'une machine, livrée le 12 mai : ' + eur(m) + ' ; achat d\'une voiture de tourisme : ' + eur(auto) + '.'] },
          cr ? 'Crédit de TVA reporté d\'avril : ' + eur(cr) + '.' : 'Aucun crédit de TVA antérieur.'],
        fields: [num('TVA collectée', col), num('TVA déductible sur immobilisations', dI), num('TVA déductible sur autres biens et services', dA), num('TVA à payer (négatif si crédit)', net)],
        solution: [
          table(['TVA collectée', 'Base', 'TVA'], [['Livraisons en France', v, v * t], ['Exportation (exonérée)', ex, 0], ['Services encaissés', se, se * t], ['Acompte encaissé', ac, ac * t], ['Acquisitions intracommunautaires', aic, aic * t]], { foot: ['Total', '', fr(col)] }),
          table(['TVA déductible', 'Base', 'TVA'], [['Machine (immobilisation)', m, dI], ['Achats de marchandises', a, a * t], ['Acquisitions intracommunautaires', aic, aic * t], ['Honoraires non payés', hon, 0], ['Voiture de tourisme (exclue)', auto, 0]], { foot: ['Total', '', fr(dI + dA)] }),
          'TVA à payer : ' + fr(col) + ' − ' + fr(dI) + ' − ' + fr(dA) + (cr ? ' − ' + fr(cr) : '') + ' = **' + eur(net) + '**' + (net < 0 ? ' : c\'est un crédit de TVA, à reporter ou à faire rembourser.' : '.'),
          { w: 'La TVA d\'une prestation est déductible quand elle devient exigible chez le prestataire, donc au paiement. L\'acquisition intracommunautaire figure deux fois : en collectée et en déductible.' },
        ],
      };
    },
  },
  {
    id: 'g4-coefficient', ue: 4, ch: '2.1d', title: 'Coefficient de déduction d\'une entreprise partiellement redevable', level: 2,
    make(r) {
      const tx = r.int(6, 18) * 50 * k, exo = r.int(2, 12) * 50 * k, exp = r.int(0, 4) * 50 * k, raw = (tx + exp) / (tx + exp + exo), c = Math.ceil(raw * 100 - 1e-9) / 100, A = r.int(2, 12) * 5 * k, B = r.int(1, 6) * 5 * k, C = r.int(2, 16) * 5 * k, d = (A + C * c) * TVA.normal;
      return {
        enonce: ['Une société réalise des ventes soumises à la TVA (' + eur(tx) + ' HT)' + (exp ? ', des exportations (' + eur(exp) + ')' : '') + ' et des opérations exonérées sans droit à déduction (' + eur(exo) + '). Toutes sont dans le champ de la TVA. Dépenses du mois, HT, TVA à 20 % :', { ul: ['matériel réservé à l\'activité taxée : ' + eur(A) + ' ;', 'matériel réservé à l\'activité exonérée : ' + eur(B) + ' ;', 'logiciel de gestion commun aux deux activités : ' + eur(C) + '.'] }],
        fields: [num('Coefficient de taxation forfaitaire', c, { unit: '', dec: 2, tol: 0.001 }), num('TVA déductible sur le logiciel commun', C * TVA.normal * c), num('TVA déductible totale', d)],
        solution: [
          { f: 'Coefficient de déduction = assujettissement × taxation × admission\nTaxation forfaitaire = CA ouvrant droit à déduction / CA total dans le champ, arrondi au centième supérieur' },
          'Coefficient de taxation : ' + fr(tx + exp) + ' / ' + fr(tx + exp + exo) + ' = ' + frx(raw, 4) + ', arrondi par excès à **' + frx(c) + '**.' + (exp ? ' Les exportations sont exonérées mais ouvrent droit à déduction : elles comptent au numérateur.' : ''),
          'Matériel taxé : coefficient 1, soit ' + eur(A * TVA.normal) + ' ; matériel exonéré : coefficient 0.',
          'Logiciel commun : ' + fr(C * TVA.normal) + ' × ' + frx(c) + ' = **' + eur(C * TVA.normal * c) + '**.',
          'Total déductible : **' + eur(d) + '**. La TVA non déductible s\'ajoute au coût d\'entrée du bien ou à la charge.',
        ],
      };
    },
  },
  {
    id: 'g4-regularisation', ue: 4, ch: '2.1c', title: 'Régularisation globale lors de la vente d\'un immeuble', level: 3,
    make(r) {
      const p = r.int(3, 15) * 100 * k, y0 = r.int(2012, 2019), y1 = r.int(Math.max(y0 + 6, 2024), 2027), n = y1 - y0 + 1, tv = p * TVA.normal, rev = tv * (20 - n) / 20, opt = r.chance(0.3), pv = Math.round(p * r.int(105, 150) / 100 / k / 10) * 10 * k;
      return {
        enonce: ['En ' + y0 + ', une entreprise entièrement redevable de la TVA a fait construire un atelier de ' + eur(p) + ' HT et a déduit toute la TVA (20 %). Elle le vend en ' + y1 + ' pour ' + eur(pv) + ' HT, plus de cinq ans après son achèvement. ' + (opt ? 'Elle **opte** pour la TVA sur cette vente.' : 'Elle n\'opte pas pour la TVA : la vente est exonérée.')],
        fields: [num('TVA déduite à l\'origine', tv), num('Nombre d\'années écoulées à retenir', n, { unit: 'ans', dec: 0, tol: 0.1 }), num('TVA à reverser au Trésor', opt ? 0 : rev), num('TVA collectée sur la vente', opt ? pv * TVA.normal : 0)],
        solution: [
          'TVA d\'origine : ' + fr(p) + ' × 20 % = **' + eur(tv) + '**.',
          'Pour un immeuble, la période de régularisation est de 20 ans. Toute année civile commencée compte pour une année entière : de ' + y0 + ' à ' + y1 + ' compris, **' + n + ' ans**. Il reste ' + (20 - n) + ' vingtièmes.',
          opt ? 'La vente étant soumise à la TVA sur option, il n\'y a **aucune régularisation** ; l\'entreprise collecte ' + fr(pv) + ' × 20 % = **' + eur(pv * TVA.normal) + '**.' : 'La vente est exonérée : reversement de ' + fr(tv) + ' × ' + (20 - n) + ' / 20 = **' + eur(rev) + '**. Aucune TVA n\'est collectée.',
          { w: opt ? 'L\'option n\'a d\'intérêt que si l\'acheteur peut déduire la TVA. Le vendeur peut aussi avoir droit à un complément de déduction si l\'immeuble n\'avait pas été déduit en totalité.' : 'En optant pour la TVA sur la vente, l\'entreprise aurait évité ce reversement. Pour les biens meubles, la période est de 5 ans, mais leur vente est en principe taxée : il n\'y a alors pas de reversement.' },
        ],
      };
    },
  },
  {
    id: 'g4-is', ue: 4, ch: '2.3c', title: 'Calcul et solde de l\'impôt sur les sociétés', level: 1,
    make(r) {
      const small = r.chance(0.7), b = (small ? IS.plafondReduit : 0) + r.int(small ? 5 : 15, 90) * 4 * k, is = corporateTax(b, small), low = small ? Math.min(b, IS.plafondReduit) : 0, ac = Math.round(is * r.int(60, 112) / 100 / 100) * 100, red = r.pick([0, 0, 12, 24, 36]) * 100, solde = is - red - ac;
      return {
        enonce: ['Bénéfice fiscal de N de ' + company(r) + ' : ' + eur(b) + ', pour un exercice de 12 mois. ' + (small ? pme : 'Son capital est détenu en totalité par une société cotée.'), 'Acomptes versés : ' + eur(ac) + '. ' + (red ? 'Réduction d\'impôt pour mécénat : ' + eur(red) + '.' : 'Aucune réduction ni crédit d\'impôt.')],
        fields: [num('IS au taux réduit', low * IS.reduit), num('IS au taux normal', (b - low) * IS.normal), num('IS total avant réductions', is), num('Solde à payer (négatif si trop versé)', solde)],
        solution: [
          small ? 'Taux réduit : ' + fr(low) + ' × 15 % = **' + eur(low * IS.reduit) + '** ; taux normal : (' + fr(b) + ' − ' + fr(low) + ') × 25 % = **' + eur((b - low) * IS.normal) + '**.' : 'Le capital n\'est pas détenu à 75 % par des personnes physiques : pas de taux réduit. Taux normal : ' + fr(b) + ' × 25 % = **' + eur(is) + '**.',
          'IS total : **' + eur(is) + '**.',
          'Solde : ' + fr(is) + (red ? ' − ' + fr(red) : '') + ' − ' + fr(ac) + ' = **' + eur(solde) + '**' + (solde >= 0 ? ', à payer au plus tard le 15 mai N + 1 pour un exercice clos le 31 décembre.' : ' : l\'excédent est remboursé ou imputé.'),
        ],
        d: IS.label,
      };
    },
  },
  {
    id: 'g4-acomptes', ue: 4, ch: '2.3c', title: 'Acomptes d\'IS et régularisation du deuxième acompte', level: 2,
    make(r) {
      const u = 16 * k, n2 = r.int(4, 12), b2 = n2 * u, b1 = r.int(Math.ceil(n2 * 0.7), 16) * u, b0 = r.int(5, 18) * u, [i2, i1, i0] = [b2, b1, b0].map((b) => corporateTax(b, false)), a1 = i2 / 4, a2 = i1 / 2 - a1, a3 = i1 / 4, solde = i0 - i1;
      return {
        enonce: [cap(company(r)) + ' clôture ses comptes le 31 décembre. Son capital est détenu en totalité par une société cotée : elle relève du taux normal de ' + pct(IS.normal) + '.', table(['Exercice', 'N − 2', 'N − 1', 'N'], [['Bénéfice fiscal', b2, b1, b0]]), 'Calcule les acomptes versés en N et le solde payé en N + 1.'],
        fields: [num('1er acompte (15 mars N)', a1), num('2e acompte (15 juin N)', a2), num('3e acompte (15 septembre N)', a3), num('Solde payé en mai N + 1 (négatif si excédent)', solde)],
        solution: [
          'IS à ' + pct(IS.normal) + ' : N − 2 : ' + eur(i2) + ' ; N − 1 : ' + eur(i1) + ' ; N : ' + eur(i0) + '.',
          '1er acompte : au 15 mars, le résultat de N − 1 n\'est pas encore déclaré ; on part de N − 2 : ' + fr(i2) + ' / 4 = **' + eur(a1) + '**.',
          '2e acompte : on régularise pour atteindre la moitié de l\'IS de N − 1 : ' + fr(i1) + ' / 2 − ' + fr(a1) + ' = **' + eur(a2) + '**.',
          '3e et 4e acomptes : ' + fr(i1) + ' / 4 = **' + eur(a3) + '** chacun. Total des acomptes : ' + eur(i1) + '.',
          'Solde : ' + fr(i0) + ' − ' + fr(i1) + ' = **' + eur(solde) + '**.',
          { w: 'Pas d\'acompte si l\'IS de référence ne dépasse pas 3 000 €. Si l\'entreprise prévoit une baisse de son bénéfice, elle peut réduire ses derniers acomptes sous sa responsabilité.' },
        ],
        d: IS.label,
      };
    },
  },
  {
    id: 'g4-resultat-fiscal', ue: 4, ch: '2.3b', title: 'Du résultat comptable au résultat fiscal (IS)', level: 3,
    make(r) {
      const is = r.int(8, 40) * k, dv = r.int(5, 40) * k, pv = r.int(10, 80) * k, a = () => r.int(2, 60) * 100, X = Array.from({ length: 6 }, a), auto = r.int(26, 45) * k, pl = 18300, y = 5;
      const pool = [
        ['amende pour excès de vitesse d\'un véhicule de la société : ' + eur(X[0]), X[0], 0, 'Amende : jamais déductible'],
        ['dons à une association d\'aide alimentaire : ' + eur(X[1]), X[1], 0, 'Dons : réintégrés en totalité (ils ouvrent droit à une réduction d\'impôt de 60 %)'],
        ['provision pour litige prud\'homal, estimée par l\'avocat : ' + eur(X[2]), 0, 0, 'Provision pour litige probable et précis : déductible, aucune correction'],
        ['provision pour indemnités de départ à la retraite : ' + eur(X[3]), X[3], 0, 'Provision pour retraite : interdite de déduction par la loi'],
        ['intérêts de retard payés à un fournisseur : ' + eur(X[4]), 0, 0, 'Pénalités commerciales : déductibles, ce ne sont pas des sanctions publiques'],
        ['taxes annuelles sur les véhicules de tourisme : ' + eur(X[5]), X[5], 0, 'Taxes sur l\'affectation des véhicules de tourisme : non déductibles à l\'IS'],
        ['amortissement linéaire sur ' + y + ' ans, pour une année entière, d\'une voiture de tourisme achetée ' + eur(auto) + ' TTC (plafond fiscal applicable : ' + eur(pl) + ')', (auto - pl) / y, 0, 'Voiture : fraction d\'amortissement au-delà du plafond, (' + fr(auto) + ' − ' + fr(pl) + ') / ' + y],
        ['dividende reçu d\'une filiale détenue à 30 % depuis quatre ans : ' + eur(dv) + ' (régime mère-fille)', dv * 0.05, dv, 'Dividende mère-fille : déduit en totalité, quote-part de 5 % réintégrée'],
        ['plus-value sur des titres de participation détenus depuis cinq ans : ' + eur(pv), pv * 0.12, pv, 'Plus-value à long terme sur titres de participation : déduite, quote-part de 12 % réintégrée'],
        ['location d\'une chasse pour des clients : ' + eur(X[0] + 900), X[0] + 900, 0, 'Dépense somptuaire : exclue par la loi'],
      ];
      const s = r.sample(pool, 6), ri = is + sum(s.map((x) => x[1])), de = sum(s.map((x) => x[2])), rc = r.int(60, 260) * k, rf = rc + ri - de;
      return {
        enonce: [cap(company(r)) + ', soumise à l\'IS, a un résultat comptable de ' + eur(rc) + ' après impôt. Ce résultat tient compte des éléments suivants :', { ul: ['impôt sur les sociétés comptabilisé : ' + eur(is) + ' ;', ...s.map((x, i) => x[0] + (i === s.length - 1 ? '.' : ' ;'))] }],
        fields: [num('Total des réintégrations', ri), num('Total des déductions', de), num('Résultat fiscal', rf)],
        solution: [
          table(['Élément', 'Réintégration', 'Déduction'], [['Résultat comptable', fr(rc), ''], ['Impôt sur les sociétés : non déductible', fr(is), ''], ...s.map((x) => [x[3], x[1] ? fr(x[1]) : '', x[2] ? fr(x[2]) : ''])], { foot: ['Totaux des corrections', fr(ri), fr(de)] }),
          'Résultat fiscal : ' + fr(rc) + ' + ' + fr(ri) + ' − ' + fr(de) + ' = **' + eur(rf) + '**.',
          { w: 'Dans une copie, cite chaque élément, même sans correction, et justifie en une phrase : c\'est la justification qui rapporte les points.' },
        ],
        d: 'Règles de déductibilité en vigueur en 2026',
      };
    },
  },
  {
    id: 'g4-vehicule', ue: 4, ch: '2.2b', title: 'Amortissement d\'un véhicule de tourisme', level: 2,
    make(r) {
      const co = r.pick([0, 15, 35, 45, 95, 120, 150, 170, 190]), lim = VEHICULES.plafonds.find(([max]) => co < max)[1], p = lim + (co < 20 && r.chance(0.3) ? -1 : r.int(1, 8)) * 4 * k, y = 5, [d, m] = r.pick([['1er janvier', 12], ['1er avril', 9], ['1er juillet', 6], ['1er octobre', 3]]), dot = p / y * m / 12, ex = Math.max(0, p - lim) / y * m / 12;
      return {
        enonce: ['Le ' + d + ' N, une société soumise à l\'IS met en service une voiture de tourisme achetée ' + eur(p) + ' TTC, qui émet ' + co + ' g de CO2 par kilomètre (norme WLTP). Elle l\'amortit en linéaire sur ' + y + ' ans.', table(['Émissions de CO2 (g/km)', 'Base amortissable maximale'], [['moins de 20', '30 000 €'], ['de 20 à 49', '20 300 €'], ['de 50 à 160', '18 300 €'], ['plus de 160', '9 900 €']])],
        fields: [num('Dotation comptable de N', dot), num('Dotation fiscalement déductible', dot - ex), num('Montant à réintégrer', ex), choice('La TVA sur l\'achat est-elle déductible ?', YES, 1)],
        solution: [
          'La TVA sur une voiture de tourisme n\'est pas déductible : le coût d\'entrée est le prix **TTC**.',
          'Dotation comptable : ' + fr(p) + ' / ' + y + ' × ' + m + ' / 12 = **' + eur(dot) + '**.',
          'Plafond applicable : ' + eur(lim) + '. ' + (ex ? 'À réintégrer : (' + fr(p) + ' − ' + fr(lim) + ') / ' + y + ' × ' + m + ' / 12 = **' + eur(ex) + '**.' : 'Le prix ne le dépasse pas : **aucune réintégration**.'),
          'Dotation déductible : **' + eur(dot - ex) + '**.',
          { w: 'Lors de la revente, la plus-value fiscale se calcule avec tous les amortissements comptabilisés, y compris la part réintégrée.' },
        ],
        d: VEHICULES.label,
      };
    },
  },
  {
    id: 'g4-mecenat', ue: 4, ch: '2.3c', title: 'Réduction d\'impôt pour mécénat', level: 2,
    make(r) {
      const ca = r.int(10, 160) * 100 * k, lim = Math.max(MECENAT.plafond, ca * MECENAT.fractionCA), don = Math.round(lim * r.int(40, 160) / 100 / 100) * 100, base = Math.min(don, lim), b = r.int(20, 75) * 4 * k, is = corporateTax(b, false);
      return {
        enonce: ['Une société soumise à l\'IS au taux normal a réalisé un chiffre d\'affaires HT de ' + eur(ca) + '. Elle a versé ' + eur(don) + ' à une fondation reconnue d\'utilité publique et l\'a comptabilisé en charge. Son bénéfice, calculé après déduction de ce don et sans aucun autre retraitement à faire, est de ' + eur(b) + '.'],
        fields: [num('Montant à réintégrer', don), num('Plafond des dons retenus', lim), num('Réduction d\'impôt de l\'année', base * MECENAT.taux), num('Excédent reportable sur les cinq exercices suivants', don - base), num('IS à payer après réduction', Math.max(0, corporateTax(b + don, false) - base * MECENAT.taux))],
        solution: [
          'Le don n\'est pas une charge déductible : on réintègre **' + eur(don) + '**. En contrepartie, il ouvre droit à une réduction d\'impôt.',
          'Plafond : 20 000 € ou 5 ‰ × ' + fr(ca) + ' = ' + eur(ca * MECENAT.fractionCA) + ' ; on retient le plus élevé : **' + eur(lim) + '**.',
          'Réduction : ' + fr(base) + ' × 60 % = **' + eur(base * MECENAT.taux) + '**. ' + (don > lim ? 'L\'excédent de **' + eur(don - base) + '** ouvre droit à réduction sur les cinq exercices suivants.' : 'Aucun excédent (**0 €**).'),
          'IS : (' + fr(b) + ' + ' + fr(don) + ') × 25 % − ' + fr(base * MECENAT.taux) + ' = ' + fr(corporateTax(b + don, false)) + ' − ' + fr(base * MECENAT.taux) + ' = **' + eur(Math.max(0, corporateTax(b + don, false) - base * MECENAT.taux)) + '**.',
        ],
        d: MECENAT.label,
      };
    },
  },
  {
    id: 'g4-participations', ue: 4, ch: '2.3b', title: 'Dividendes et cession de titres de participation', level: 2,
    make(r) {
      const dv = r.int(10, 90) * k, n = r.int(5, 40) * 100, pa = r.int(30, 80), pc = pa + r.int(10, 60), pv = n * (pc - pa), rf = r.int(100, 400) * k, q1 = dv * IS.quotePartDividendes, q2 = pv * IS.quotePartTitres, res = rf - dv + q1 - pv + q2;
      return {
        enonce: [cap(company(r)) + ', soumise à l\'IS, détient depuis plus de deux ans des titres de participation. En N :', { ul: ['elle encaisse ' + eur(dv) + ' de dividendes d\'une filiale détenue à 40 % et choisit le régime des sociétés mères ;', 'elle vend ' + fr(n) + ' titres d\'une autre filiale ' + eur(pc) + ' l\'un, achetés ' + eur(pa) + '.'] }, 'Avant traitement de ces deux opérations, qui y sont incluses, le résultat est de ' + eur(rf) + '.'],
        fields: [num('Quote-part de frais et charges sur les dividendes', q1), num('Plus-value de cession des titres', pv), num('Quote-part de frais et charges sur la plus-value', q2), num('Résultat fiscal', res)],
        solution: [
          'Dividendes : déduction de ' + eur(dv) + ' et réintégration de 5 % : **' + eur(q1) + '**.',
          'Plus-value : ' + fr(n) + ' × (' + pc + ' − ' + pa + ') = **' + eur(pv) + '**. Titres de participation détenus depuis au moins deux ans : plus-value à long terme taxée à 0 %, sauf une quote-part de 12 % : **' + eur(q2) + '**.',
          'Résultat fiscal : ' + fr(rf) + ' − ' + fr(dv) + ' + ' + fr(q1) + ' − ' + fr(pv) + ' + ' + fr(q2) + ' = **' + eur(res) + '**.',
          { w: 'Régime mère-fille : au moins 5 % du capital, titres conservés deux ans. Sans l\'option, le dividende serait imposé en totalité.' },
        ],
        d: 'Quotes-parts de 5 % et 12 % en vigueur en 2026',
      };
    },
  },
  {
    id: 'g4-interets-associes', ue: 4, ch: '2.3b', title: 'Intérêts des comptes courants d\'associés', level: 2,
    make(r) {
      const C = r.int(2, 12) * 10 * k, t = r.int(45, 80, 5) / 1000, tm = r.int(38, 60, 2) / 1000, lib = r.chance(0.8), it = C * t, dd = lib ? C * Math.min(t, tm) : 0;
      return {
        enonce: ['Un associé a laissé ' + eur(C) + ' en compte courant pendant toute l\'année N. La société, soumise à l\'IS, lui a versé des intérêts au taux de ' + pct(t) + '. Son capital est ' + (lib ? 'entièrement libéré' : '**libéré à moitié seulement**') + '. Taux maximal de déduction pour l\'exercice : ' + pct(tm) + '.'],
        fields: [num('Intérêts versés', it), num('Intérêts déductibles', dd), num('Montant à réintégrer', it - dd)],
        solution: [
          'Intérêts versés : ' + fr(C) + ' × ' + pct(t) + ' = **' + eur(it) + '**.',
          lib ? 'Condition remplie : le capital est entièrement libéré. Limite de taux : ' + fr(C) + ' × ' + pct(Math.min(t, tm)) + ' = **' + eur(dd) + '**.' : 'Le capital n\'est pas entièrement libéré : **aucun** intérêt n\'est déductible.',
          'Réintégration : ' + fr(it) + ' − ' + fr(dd) + ' = **' + eur(it - dd) + '**.',
          'Pour l\'associé, la fraction non déductible est imposée comme un revenu distribué.',
        ],
      };
    },
  },
  {
    id: 'g4-deficits', ue: 4, ch: '2.4a', title: 'Report en avant d\'un déficit fiscal', level: 2,
    make(r) {
      const big = r.chance(0.6), b = big ? r.int(12, 40) * 100 * k : r.int(2, 9) * 100 * k, df = Math.round((big ? r.int(110, 180) / 100 * (1e6 + (b - 1e6) / 2) : b * r.int(40, 150) / 100) / k) * k, lim = b <= 1e6 ? b : 1e6 + (b - 1e6) * 0.5, imp = Math.min(df, lim), net = b - imp;
      return {
        enonce: ['Une société soumise à l\'IS au taux normal dispose d\'un déficit reportable de ' + eur(df) + '. En N, elle réalise un bénéfice fiscal de ' + eur(b) + '.'],
        fields: [num('Déficit imputable en N', imp), num('Bénéfice imposable après imputation', net), num('IS de N', net * IS.normal), num('Déficit restant à reporter', df - imp)],
        solution: [
          { f: 'Plafond d\'imputation = 1 000 000 € + 50 % de la fraction du bénéfice supérieure à 1 000 000 €' },
          b > 1e6 ? 'Plafond : 1 000 000 + 50 % × (' + fr(b) + ' − 1 000 000) = ' + eur(lim) + '.' : 'Le bénéfice ne dépasse pas 1 000 000 € : le déficit s\'impute sans plafond, dans la limite du bénéfice.',
          'Imputation : **' + eur(imp) + '** ; bénéfice imposable : **' + eur(net) + '** ; IS : **' + eur(net * IS.normal) + '**.',
          'Reste à reporter, sans limite de durée : ' + fr(df) + ' − ' + fr(imp) + ' = **' + eur(df - imp) + '**.',
        ],
        d: 'Plafond d\'imputation en vigueur en 2026',
      };
    },
  },
  {
    id: 'g4-carry-back', ue: 4, ch: '2.4a', title: 'Report en arrière du déficit (carry-back)', level: 3,
    make(r) {
      const u = 20 * k, b = r.int(5, 25) * u, div = Math.round(b * r.pick([0, 0.2, 0.3, 0.4]) / u) * u, df = r.int(3, 30) * u, base = b - div, imp = Math.min(df, base, IS.carryBackMax), cre = imp * IS.normal;
      return {
        enonce: ['Une société imposée à l\'IS au taux normal subit en N un déficit fiscal de ' + eur(df) + '. En N − 1, elle avait déclaré un bénéfice imposé de ' + eur(b) + (div ? ', dont ' + eur(div) + ' ont été distribués aux associés' : ', entièrement mis en réserve') + '. Elle opte pour le report en arrière.'],
        fields: [num('Bénéfice d\'imputation de N − 1', base), num('Déficit reporté en arrière', imp), num('Créance sur l\'État', cre), num('Déficit restant, reportable en avant', df - imp)],
        solution: [
          'Le déficit s\'impute sur le bénéfice de l\'exercice précédent, hors fraction distribuée, dans la limite de 1 000 000 €.',
          'Bénéfice d\'imputation : ' + fr(b) + (div ? ' − ' + fr(div) : '') + ' = **' + eur(base) + '**.',
          'Déficit reporté : le plus petit de ' + fr(df) + ' et ' + fr(base) + ' = **' + eur(imp) + '**.',
          'Créance : ' + fr(imp) + ' × 25 % = **' + eur(cre) + '**. Elle sert à payer l\'IS des cinq exercices suivants, puis l\'État rembourse le reste.',
          'En comptabilité, c\'est un produit (débit 444, crédit 699), non imposable : il faut le **déduire** pour calculer le résultat fiscal.',
        ],
        d: 'Taux d\'IS de 25 % et plafond de 1 M€ en vigueur en 2026',
      };
    },
  },
  {
    id: 'g4-ir', ue: 4, ch: '3.1e', title: 'Impôt sur le revenu : quotient familial et plafonnement', level: 2,
    make(r) {
      const m = r.chance(0.75), kids = r.int(0, 3), base = m ? 2 : 1, parts = base + (kids <= 2 ? kids / 2 : kids - 1), extra = (parts - base) * 2, tax = (x, p) => byBrackets(x / p, IR.tranches) * p;
      let R, tn;
      do { R = r.int(m ? 60 : 35, m ? 210 : 120) * k; tn = tax(R, parts); } while (tn < 4500);
      const t0 = tax(R, base), lim = extra * IR.plafondDemiPart, capped = t0 - tn > lim, due = Math.round(capped ? t0 - lim : tn), kidsText = kids ? kids + ' enfant' + (kids > 1 ? 's' : '') + ' mineur' + (kids > 1 ? 's' : '') + ' à charge' : 'sans enfant';
      const rows = quickTax(IR.tranches), at = (x) => rows.filter(([from]) => x > from).pop();
      const work = (n) => { const [, t, c] = at(R / n); return 'quotient ' + eur(R / n) + ', tranche à ' + pct(t) + ' : ' + fr(R) + ' × ' + frx(t) + ' − ' + frx(c) + ' × ' + frx(n) + ' = **' + eur(tax(R, n)) + '**'; };
      const until = (i) => i + 1 < rows.length ? ' à ' + fr(rows[i + 1][0]) + ' €' : '', name = (n) => frx(n) + ' part' + (n >= 2 ? 's' : '');
      return {
        enonce: [(m ? 'Un couple marié, ' + kidsText : 'Une personne divorcée' + (kids ? ', ' + kidsText + ' en résidence exclusive (elle vit avec un nouveau concubin)' : ', sans enfant')) + ', déclare un revenu net imposable de ' + eur(R) + '. R est le revenu net imposable, N le nombre de parts.', table(['Quotient R ÷ N', 'Impôt'], [['jusqu\'à ' + fr(rows[0][0]) + ' €', '0'], ...rows.map(([f, t, c], i) => [(i + 1 < rows.length ? 'de ' : 'plus de ') + fr(f) + (until(i) || ' €'), 'R × ' + frx(t) + ' − ' + frx(c) + ' × N'])]), extra ? 'L\'avantage de chaque demi-part supplémentaire est plafonné à ' + eur(IR.plafondDemiPart) + '.' : ''].filter(Boolean),
        fields: [num('Nombre de parts', parts, { unit: '', dec: 1, tol: 0.01 }), num('Impôt calculé avec toutes les parts', tn, { tol: 3 }), ...(extra ? [num('Impôt calculé avec ' + name(base) + ' seulement', t0, { tol: 3 }), choice('Le plafonnement s\'applique-t-il ?', YES, capped ? 0 : 1)] : []), num('Impôt brut du foyer', due, { tol: 3 })],
        solution: [
          'Parts : ' + (m ? '2 pour le couple' : '1 pour la personne seule') + (kids ? ' + ' + frx(parts - base) + ' pour ' + kids + ' enfant' + (kids > 1 ? 's' : '') + (kids === 3 ? ' (0,5 + 0,5 + 1)' : '') : '') + ' = **' + frx(parts) + '**.',
          'Avec ' + name(parts) + ' : ' + work(parts) + '.',
          ...(extra ? ['Avec ' + name(base) + ' : ' + work(base) + '.', 'Avantage procuré par les demi-parts supplémentaires (' + extra + ') : ' + fr(t0) + ' − ' + fr(tn) + ' = ' + eur(t0 - tn) + ' ; maximum autorisé : ' + extra + ' × ' + fr(IR.plafondDemiPart) + ' = ' + eur(lim) + '.', capped ? 'L\'avantage est plafonné : impôt = ' + fr(t0) + ' − ' + fr(lim) + ' = **' + eur(due) + '**.' : 'L\'avantage reste sous le plafond : l\'impôt est de **' + eur(due) + '**.'] : ['Pas de demi-part supplémentaire : aucun plafonnement. Impôt brut : **' + eur(due) + '**.']),
          'Viennent ensuite les réductions et crédits d\'impôt, puis le prélèvement à la source déjà versé.',
        ],
        d: IR.label,
      };
    },
  },
  {
    id: 'g4-salaires', ue: 4, ch: '3.1b', title: 'Salaires : déduction de 10 % ou frais réels', level: 1,
    make(r) {
      const S = r.int(24, 60) * k, dist = r.pick([12, 18, 25, 32, 38, 46, 55]), kept = Math.min(dist, 40), days = r.int(200, 220, 10), rate = r.int(35, 55, 5) / 100, meal = r.int(0, 12) * 100, km = kept * 2 * days, real = km * rate + meal, f10 = S * 0.1, best = Math.max(real, f10);
      return {
        enonce: ['Une salariée a perçu ' + eur(S) + ' de salaire net imposable (avant déduction pour frais professionnels). Elle habite à ' + dist + ' km de son travail, par choix personnel, et s\'y rend en voiture ' + days + ' jours par an, un aller-retour par jour. Barème kilométrique simplifié pour l\'exercice : ' + eur(rate, 2) + ' par kilomètre. Autres frais professionnels justifiés : ' + eur(meal) + '.'],
        fields: [num('Kilomètres retenus dans l\'année', km, { unit: 'km' }), num('Déduction forfaitaire de 10 %', f10), num('Total des frais réels', real), num('Revenu imposable avec la solution la plus favorable', S - best)],
        solution: [
          dist > 40 ? 'La distance domicile-travail est limitée à 40 km à l\'aller, sauf circonstances particulières justifiées ; habiter plus loin par choix n\'en est pas une. On retient 40 km.' : 'La distance ne dépasse pas 40 km à l\'aller : elle est retenue en totalité.',
          'Kilomètres : ' + kept + ' × 2 × ' + days + ' = **' + fr(km) + ' km**.',
          'Frais réels : ' + fr(km) + ' × ' + fr(rate, 2) + ' + ' + fr(meal) + ' = **' + eur(real) + '** ; déduction forfaitaire : **' + eur(f10) + '**.',
          'Solution la plus favorable : ' + (real > f10 ? 'les **frais réels**' : 'la **déduction de 10 %**') + '. Revenu imposable : ' + fr(S) + ' − ' + fr(best) + ' = **' + eur(S - best) + '**.',
          { w: 'La déduction de 10 % est appliquée d\'office, avec un minimum et un maximum révisés chaque année. Les frais réels demandent une option et des justificatifs, membre du foyer par membre du foyer.' },
        ],
      };
    },
  },
  {
    id: 'g4-dividendes', ue: 4, ch: '3.1c', title: 'Dividendes : prélèvement forfaitaire ou barème', level: 2,
    make(r) {
      const D = r.int(1, 20) * k, t = r.pick([0.11, 0.3, 0.41]);
      const a = D * CAPITAL.pfuIR, ps = D * CAPITAL.ps, csg = D * CAPITAL.csgDeductible;
      const brut = D * (1 - CAPITAL.abattementDividendes) * t, b = brut - csg * t, best = b < a;
      return {
        enonce: ['Un contribuable a reçu ' + eur(D) + ' de dividendes d\'une société française. Son taux marginal d\'imposition est de ' + pct(t) + ' et le restera. Compare les deux modes d\'imposition, en tenant compte de la CSG déductible (6,8 points).'],
        fields: [num('Impôt sur le revenu avec le prélèvement forfaitaire', a), num('CSG déductible en cas d\'option pour le barème', csg), num('Impôt sur le revenu avec l\'option pour le barème', b), num('Prélèvements sociaux, dans les deux cas', ps), choice('Solution la plus favorable', ['Prélèvement forfaitaire unique', 'Option pour le barème'], best ? 1 : 0)],
        solution: [
          'Prélèvement forfaitaire : ' + fr(D) + ' × 12,8 % = **' + eur(a) + '**, sans abattement ni CSG déductible.',
          'Barème, dividende imposable : abattement de 40 %, soit ' + fr(D) + ' × 60 % = ' + eur(D * 0.6) + ', et CSG déductible de ' + fr(D) + ' × 6,8 % = **' + eur(csg) + '**.',
          'Impôt au barème : (' + fr(D * 0.6) + ' − ' + fr(csg) + ') × ' + pct(t) + ' = **' + eur(b) + '**.',
          'Prélèvements sociaux : ' + fr(D) + ' × ' + pct(CAPITAL.ps) + ' = **' + eur(ps) + '**.',
          'Le barème est ' + (best ? 'plus' : 'moins') + ' favorable : (60 % − 6,8 %) × ' + pct(t) + ' = ' + pct(0.532 * t) + ', à comparer à 12,8 %.',
          { w: 'L\'option pour le barème est globale : elle vaut pour tous les dividendes, intérêts et plus-values mobilières du foyer de l\'année.' },
        ],
        d: CAPITAL.label,
      };
    },
  },
  {
    id: 'g4-foncier', ue: 4, ch: '3.1c', title: 'Revenus fonciers : micro-foncier ou régime réel', level: 1,
    make(r) {
      const L = r.int(60, 180) * 100, tf = r.int(6, 16) * 100, ass = r.int(15, 40) * 10, ges = Math.round(L * 0.06 / 10) * 10, tr = r.int(0, 30) * 100, it = r.int(0, 25) * 100, ch = tf + ass + ges + tr + it, real = L - ch, can = L <= FONCIER.microMax, micro = L * (1 - FONCIER.abattement), useReal = !can || real < micro;
      return {
        enonce: ['Un propriétaire loue un appartement vide. Il a encaissé ' + eur(L) + ' de loyers dans l\'année et payé :', { ul: ['taxe foncière : ' + eur(tf) + ' ; assurance : ' + eur(ass) + ' ; frais de gestion : ' + eur(ges) + ' ;', 'travaux de réparation : ' + eur(tr) + ' ; intérêts d\'emprunt : ' + eur(it) + '.'] }, 'C\'est son seul revenu foncier.'],
        fields: [choice('Peut-il relever du micro-foncier ?', YES, can ? 0 : 1), num('Total des charges déductibles au régime réel', ch), num('Revenu foncier au régime réel (négatif si déficit)', real), num('Revenu foncier imposable avec le régime le plus favorable', useReal ? real : micro)],
        solution: [
          can ? 'Loyers bruts de ' + eur(L) + ', au plus 15 000 € : le micro-foncier s\'applique de plein droit. Revenu imposable : ' + fr(L) + ' × 70 % = ' + eur(micro) + '.' : 'Loyers bruts supérieurs à 15 000 € : le régime réel est obligatoire.',
          'Régime réel : charges de **' + eur(ch) + '** ; revenu : ' + fr(L) + ' − ' + fr(ch) + ' = **' + eur(real) + '**.',
          useReal ? (can ? 'Les charges dépassent 30 % des loyers : il a intérêt à **opter pour le régime réel** (option valable trois ans).' : 'Le revenu imposable est celui du régime réel.') : 'Les charges ne dépassent pas 30 % des loyers : le **micro-foncier** est plus favorable, **' + eur(micro) + '**.',
          { w: 'L\'abattement de 30 % remplace toutes les charges : avec le micro-foncier, on ne déduit ni travaux, ni intérêts, et on ne constate jamais de déficit.' },
        ],
        d: FONCIER.label,
      };
    },
  },
  {
    id: 'g4-deficit-foncier', ue: 4, ch: '3.1c', title: 'Déficit foncier : imputation et report', level: 3,
    make(r) {
      const L = r.int(60, 140) * 100, it = Math.round(L * r.int(20, 140) / 100 / 100) * 100, oth = Math.max(L - Math.min(it, L), 0) + r.int(20, 220) * 100, def = it + oth - L, defI = Math.max(0, it - L), defO = def - defI, glob = Math.min(defO, FONCIER.deficitGlobal), rep = def - glob;
      return {
        enonce: ['Un contribuable au régime réel a encaissé ' + eur(L) + ' de loyers. Il a payé ' + eur(it) + ' d\'intérêts d\'emprunt et ' + eur(oth) + ' d\'autres charges déductibles (travaux d\'amélioration, taxe foncière, assurance). Le reste de ses revenus est largement suffisant.'],
        fields: [num('Déficit foncier total', def), num('Part du déficit provenant des intérêts', defI), num('Part imputable sur le revenu global', glob), num('Part reportable sur les revenus fonciers des dix années suivantes', rep)],
        solution: [
          'Déficit : ' + fr(L) + ' − ' + fr(it) + ' − ' + fr(oth) + ' = −' + eur(def) + ', soit **' + eur(def) + '**.',
          'Les loyers compensent d\'abord les intérêts. ' + (defI ? 'Les intérêts dépassent les loyers de **' + eur(defI) + '** : cette part ne peut pas s\'imputer sur le revenu global.' : 'Ils les couvrent en totalité : aucune part du déficit ne vient des intérêts (**0 €**).'),
          'Déficit provenant des autres charges : ' + eur(defO) + '. Il s\'impute sur le revenu global dans la limite de 10 700 € : **' + eur(glob) + '**.',
          'Report sur les revenus fonciers : ' + fr(def) + ' − ' + fr(glob) + ' = **' + eur(rep) + '**, pendant dix ans.',
          { w: 'Le propriétaire doit continuer à louer le bien jusqu\'au 31 décembre de la troisième année qui suit l\'imputation, sinon elle est remise en cause.' },
        ],
        d: FONCIER.label,
      };
    },
  },
  {
    id: 'g4-pv-pro', ue: 4, ch: '2.2c', title: 'Plus-value professionnelle d\'un entrepreneur individuel', level: 2,
    make(r) {
      const n = r.pick([5, 8, 10]), l = r.int(3, 15) * k, V = l * n, kind = r.pick(['loss', 'ct', 'mix', 'mix']), y = r.int(kind === 'mix' ? 2 : 1, 4), cum = l * y, vnc = V - cum, p = kind === 'loss' ? vnc - r.int(1, Math.max(1, Math.floor(vnc / k / 3))) * k : kind === 'ct' ? vnc + Math.round(cum * r.int(20, 90) / 100 / 100) * 100 : V + r.int(1, 12) * k, pv = p - vnc, long = y >= 2, ct = !long || pv <= cum ? pv : cum, lt = pv - ct;
      return {
        enonce: ['Un entrepreneur individuel imposé à l\'IR (BIC, régime réel) cède une machine utilisée pour son activité pendant exactement ' + y + ' an' + (y > 1 ? 's' : '') + '. Prix d\'achat : ' + eur(V) + ' HT ; amortissements déduits : ' + eur(cum) + ' ; prix de vente : ' + eur(p) + ' HT. Aucune exonération ne s\'applique.'],
        fields: [num('Plus-value totale (négative si moins-value)', pv), num('Part à court terme', ct), num('Part à long terme', lt)],
        solution: [
          'VNC : ' + fr(V) + ' − ' + fr(cum) + ' = ' + eur(vnc) + '. Résultat de cession : ' + fr(p) + ' − ' + fr(vnc) + ' = **' + eur(pv) + '**.',
          !long ? 'Bien détenu depuis moins de deux ans : tout est à **court terme**.' : pv < 0 ? 'Bien amortissable vendu à perte : la moins-value est toujours à **court terme**.' : lt > 0 ? 'Bien amortissable détenu depuis au moins deux ans : court terme à hauteur des amortissements déduits (**' + eur(ct) + '**), long terme pour le surplus (**' + eur(lt) + '**).' : 'La plus-value ne dépasse pas les amortissements déduits (' + eur(cum) + ') : elle est entièrement à **court terme**.',
          'La part à court terme entre dans le bénéfice imposable (étalement possible sur trois ans) ; la part à long terme est taxée au taux réduit.',
          { w: 'Cette distinction ne concerne que les entreprises à l\'IR. À l\'IS, la plus-value sur une machine est imposée au taux normal ; seul le régime des titres de participation subsiste.' },
        ],
      };
    },
  },
  {
    id: 'g4-micro', ue: 4, ch: '2.2a', title: 'Régime micro ou régime réel', level: 1,
    make(r) {
      const [act, reg, max, ab] = r.pick(MICRO.regimes), ca = Math.round(max * r.int(45, 125) / 100 / 100) * 100, ch = Math.round(ca * (ab + r.int(-20, 15) / 100) / 100) * 100, can = ca <= max, micro = ca * (1 - ab), real = ca - ch, useMicro = can && micro < real;
      return {
        enonce: ['Un entrepreneur individuel exerce une activité de ' + act + '. Chiffre d\'affaires de l\'année : ' + eur(ca) + ' (niveau comparable les deux années précédentes). Charges réelles : ' + eur(ch) + '. Seuil du régime ' + reg + ' : ' + eur(max) + ' ; abattement forfaitaire : ' + pct(ab) + '.'],
        fields: [choice('Peut-il relever du régime micro ?', YES, can ? 0 : 1), num('Bénéfice au régime réel', real), num('Bénéfice imposable avec le régime le plus favorable', useMicro ? micro : real)],
        solution: [
          can ? 'Le chiffre d\'affaires ne dépasse pas ' + eur(max) + ' : le régime ' + reg + ' est possible. Bénéfice : ' + fr(ca) + ' × ' + pct(1 - ab) + ' = ' + eur(micro) + '.' : 'Le chiffre d\'affaires dépasse ' + eur(max) + ' durablement : le régime micro est exclu.',
          'Régime réel : ' + fr(ca) + ' − ' + fr(ch) + ' = **' + eur(real) + '**.',
          useMicro ? 'Ses charges réelles (' + pct(ch / ca, 1) + ' du CA) sont inférieures à l\'abattement : le **régime micro** est plus favorable, **' + eur(micro) + '**.' : can ? 'Ses charges réelles dépassent l\'abattement : il a intérêt à **opter pour le régime réel**.' : 'Le bénéfice imposable est celui du **régime réel**.',
          { w: 'Avec le régime micro, aucun déficit n\'est possible et aucune charge réelle n\'est déductible.' },
        ],
        d: MICRO.label,
      };
    },
  },
  {
    id: 'g4-enregistrement', ue: 4, ch: '1.1b', title: 'Droits d\'enregistrement : fonds, parts sociales ou actions', level: 2,
    make(r) {
      const p = r.int(6, 60) * 10 * k, part = r.pick([0.4, 0.5, 0.6, 1]), pt = p * part, f = byBrackets(p, ENREGISTREMENT.fonds), ab = ENREGISTREMENT.abattementParts * part, s = Math.max(0, pt - ab) * ENREGISTREMENT.parts, a = pt * ENREGISTREMENT.actions;
      return {
        enonce: ['Compare les droits d\'enregistrement dus dans trois situations :', { ul: ['vente d\'un fonds de commerce pour ' + eur(p) + ' ;', 'vente de ' + pct(part) + ' des parts d\'une SARL pour ' + eur(pt) + ' ;', 'vente de ' + pct(part) + ' des actions d\'une SAS (non immobilière) pour ' + eur(pt) + '.'] }],
        fields: [num('Droits sur la vente du fonds', f), num('Abattement applicable aux parts sociales', ab), num('Droits sur la vente des parts sociales', s), num('Droits sur la vente des actions', a)],
        solution: [
          'Fonds : 0 % jusqu\'à 23 000 €, 3 % de 23 000 à 200 000 €, 5 % au-delà : ' + (p > 200000 ? '177 000 × 3 % + (' + fr(p) + ' − 200 000) × 5 %' : '(' + fr(p) + ' − 23 000) × 3 %') + ' = **' + eur(f) + '**.',
          'Parts : abattement de 23 000 € × ' + pct(part) + ' (part du capital cédée) = **' + eur(ab) + '** ; droits : (' + fr(pt) + ' − ' + fr(ab) + ') × 3 % = **' + eur(s) + '**.',
          'Actions : ' + fr(pt) + ' × 0,1 % = **' + eur(a) + '**, sans abattement.',
          'Ces droits sont payés par l\'acquéreur. Transformer une SARL en SAS avant la vente réduit les droits, mais l\'opération doit avoir une vraie justification.',
        ],
        d: ENREGISTREMENT.label,
      };
    },
  },
];
