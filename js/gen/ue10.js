// Exercices chiffrés de l'UE 10 (comptabilité approfondie) : plan comptable en vigueur depuis le 1er janvier 2025.
// Exercices comptables calés sur l'année civile ; prorata en mois entiers pour éviter les écarts de convention.
import { account, cap, choice, company, entry, eur, fr, frx, num, pct, table } from './kit.js';

const k = 1000;
const sum = (list) => list.reduce((a, b) => a + b, 0);
// Dates de début en milieu d'année : [libellé, nombre de mois jusqu'au 31 décembre]
const STARTS = [['1er mars', 10], ['1er avril', 9], ['1er mai', 8], ['1er juillet', 6], ['1er septembre', 4], ['1er octobre', 3]];
const ENDS = [['31 mars', 3], ['30 avril', 4], ['30 juin', 6], ['31 août', 8], ['30 septembre', 9]];
const ASSETS = [['une machine-outil', '2154', '28154'], ['un matériel de conditionnement', '2154', '28154'], ['un camion de livraison', '2182', '28182'], ['une ligne d\'emballage', '2154', '28154']];

export default [
  {
    id: 'g10-cout-entree', ue: 10, ch: '2.2a', title: 'Coût d\'entrée d\'une immobilisation acquise', level: 1,
    make(r) {
      const p = r.int(40, 180) * k, rem = r.pick([0.02, 0.05, 0.1]), tr = r.int(8, 30) * 100, ins = r.int(15, 60) * 100, hon = r.int(5, 20) * 100, essai = r.int(4, 18) * 100, form = r.int(10, 40) * 100, adm = r.int(5, 25) * 100, dem = r.pick([0, 0, 5, 8]) * k, net = p * (1 - rem), c = net + tr + ins + hon + essai + dem;
      return {
        enonce: [cap(company(r)) + ' achète une machine. Montants hors taxes (TVA récupérable) :', table(['Élément', 'Montant (€)'], [['Prix catalogue', p], ['Remise obtenue', pct(rem)], ['Transport', tr], ['Installation et raccordement', ins], ['Honoraires de l\'architecte pour l\'implantation', hon], ['Essais de mise au point avant la mise en service', essai], ['Formation des opérateurs, assurée en interne', form], ['Frais administratifs du service achats', adm], ...(dem ? [['Coût estimé du démantèlement, imposé par la réglementation', dem]] : [])])],
        fields: [num('Prix d\'achat net', net), num('Coût d\'entrée de la machine', c), num('Total laissé en charges', form + adm)],
        solution: [
          { f: 'Coût d\'acquisition = prix net de remises et de TVA récupérable + coûts directement attribuables à la mise en état de fonctionnement + coûts de remise en état obligatoires' },
          table(['Élément', 'Montant'], [['Prix net de remise', net], ['Transport', tr], ['Installation', ins], ['Honoraires', hon], ['Essais', essai], ...(dem ? [['Démantèlement (contrepartie : provision)', dem]] : [])], { foot: ['Coût d\'entrée', c] }),
          'La formation interne et les frais administratifs généraux restent en **charges** (' + eur(form + adm) + '). Seule une formation externe nécessaire à la mise en service pourrait, sur option, être incorporée au coût.',
          { w: 'Les droits de mutation, honoraires, commissions et frais d\'actes sont en principe incorporés au coût, mais l\'entreprise peut choisir de les laisser en charges. Un escompte de règlement réduit aussi le prix d\'achat.' },
        ],
      };
    },
  },
  {
    id: 'g10-production-immo', ue: 10, ch: '2.2a', title: 'Immobilisation produite par l\'entreprise', level: 2,
    make(r) {
      const mp = r.int(30, 90) * k, mod = r.int(25, 80) * k, ind = r.int(15, 50) * k, pf = r.pick([0.2, 0.25, 0.3, 0.4]), sa = r.pick([0.1, 0.15, 0.2]), adm = r.int(4, 15) * k, E = r.int(10, 30) * 10 * k, t = r.int(30, 60, 5) / 1000, m = r.int(4, 9), fix = ind * pf, exc = fix * sa, it = E * t * m / 12, c = mp + mod + ind - exc + it;
      return {
        enonce: [cap(company(r)) + ' a construit elle-même un entrepôt, terminé dans l\'année. Dépenses engagées :', { ul: ['matières : ' + eur(mp) + ' ; main-d\'œuvre directe : ' + eur(mod) + ' ;', 'charges indirectes de production : ' + eur(ind) + ', dont ' + pct(pf) + ' de charges fixes ; la sous-activité représente ' + pct(sa) + ' de ces charges fixes ;', 'quote-part d\'administration générale : ' + eur(adm) + ' ;', 'emprunt de ' + eur(E) + ' au taux de ' + pct(t) + ', souscrit pour ce chantier ; les travaux ont duré ' + m + ' mois. L\'entreprise a choisi d\'incorporer les intérêts.'] }],
        fields: [num('Charges fixes de sous-activité à exclure', exc), num('Intérêts incorporables', it), num('Coût de production de l\'entrepôt', c), account('Compte de produit crédité (immobilisation corporelle)', '722')],
        solution: [
          'Sous-activité : ' + fr(ind) + ' × ' + pct(pf) + ' × ' + pct(sa) + ' = **' + eur(exc) + '**, exclue du coût.',
          'Intérêts de la période de production : ' + fr(E) + ' × ' + pct(t) + ' × ' + m + ' / 12 = **' + eur(it) + '**.',
          'Coût de production : ' + fr(mp) + ' + ' + fr(mod) + ' + (' + fr(ind) + ' − ' + fr(exc) + ') + ' + fr(it) + ' = **' + eur(c) + '**. L\'administration générale n\'entre jamais dans le coût.',
          entry('Entrée de l\'entrepôt', [['213', 'Constructions', c, 0], ['722', 'Production immobilisée – immobilisations corporelles', 0, c]]),
          'S\'y ajoute la TVA sur la livraison à soi-même quand le bien n\'ouvre pas droit à déduction complète.',
        ],
      };
    },
  },
  {
    id: 'g10-lineaire', ue: 10, ch: '2.2b', title: 'Amortissement linéaire avec prorata et valeur résiduelle', level: 1,
    make(r) {
      const n = r.pick([4, 5, 8, 10]), da = r.int(3, 20) * 1200, vr = r.pick([0, 0, 2, 3, 5]) * k, V = da * n + vr, [d, m] = r.pick(STARTS), d1 = da * m / 12, [a, c] = r.pick(ASSETS);
      return {
        enonce: ['Le ' + d + ' N, ' + company(r) + ' met en service ' + a + ' acquis' + (a.startsWith('une') ? 'e' : '') + ' ' + eur(V) + ' HT. Durée d\'utilisation prévue : ' + n + ' ans. ' + (vr ? 'Valeur de revente estimée au terme, nette des frais de cession : ' + eur(vr) + ', jugée significative et mesurable.' : 'Aucune valeur résiduelle.') + ' L\'usage est régulier.'],
        fields: [num('Base amortissable', V - vr), num('Dotation de l\'année N', d1), num('Dotation de l\'année N + 1', da), num('Valeur nette comptable au 31 décembre N + 1', V - d1 - da), account('Compte de dotation débité', '68112', '6811')],
        solution: [
          'Base amortissable = coût d\'entrée' + (vr ? ' − valeur résiduelle' : '') + ' = **' + eur(V - vr) + '** ; annuité complète : ' + fr(V - vr) + ' / ' + n + ' = ' + eur(da) + '.',
          'Année N : l\'amortissement part de la mise en service, soit ' + m + ' mois : ' + fr(da) + ' × ' + m + ' / 12 = **' + eur(d1) + '**.',
          'Valeur nette comptable au 31 décembre N + 1 : ' + fr(V) + ' − ' + fr(d1) + ' − ' + fr(da) + ' = **' + eur(V - d1 - da) + '**.',
          entry('31 décembre N', [['68112', 'Dotations aux amortissements – immobilisations corporelles', d1, 0], [c.replace(/^2/, '28'), 'Amortissements du matériel', 0, d1]]),
          vr ? { w: 'La valeur résiduelle réduit la base amortissable, mais la valeur nette comptable se calcule toujours à partir du coût d\'entrée total.' } : 'La dernière annuité, en N + ' + n + ', sera de ' + (12 - m) + ' mois pour compléter le plan.',
        ],
      };
    },
  },
  {
    id: 'g10-derogatoire', ue: 10, ch: '2.2b', title: 'Amortissement dégressif fiscal et amortissement dérogatoire', level: 3,
    make(r) {
      const [n, co] = r.pick([[5, 1.75], [8, 2.25], [10, 2.25]]), V = r.int(4, 20) * 100 * n * 12 / 2, [d, m] = r.pick(STARTS), l = V / n, tx = co / n, e1 = l * m / 12, f1 = V * tx * m / 12, f2 = (V - f1) * tx, x1 = f1 - e1, x2 = f2 - l;
      return {
        enonce: ['Le ' + d + ' N, une entreprise acquiert et met en service un matériel industriel neuf de ' + eur(V) + ' HT. Amortissement comptable linéaire sur ' + n + ' ans ; elle opte pour l\'amortissement dégressif fiscal sur la même durée (coefficient ' + frx(co) + ').'],
        fields: [num('Amortissement économique (linéaire) de N', e1), num('Annuité dégressive fiscale de N', f1), num('Dotation dérogatoire de N', x1), num('Annuité dégressive fiscale de N + 1', f2), num('Dotation (+) ou reprise (−) dérogatoire de N + 1', x2), account('Compte de provision réglementée', '145')],
        solution: [
          'Taux linéaire : ' + pct(1 / n) + ' ; taux dégressif : ' + pct(1 / n) + ' × ' + frx(co) + ' = ' + pct(tx) + '.',
          'Année N, ' + m + ' mois (le dégressif part du premier jour du mois d\'acquisition) : linéaire ' + fr(V) + ' × ' + pct(1 / n) + ' × ' + m + ' / 12 = **' + eur(e1) + '** ; dégressif ' + fr(V) + ' × ' + pct(tx) + ' × ' + m + ' / 12 = **' + eur(f1) + '**.',
          'Dérogatoire de N : ' + fr(f1) + ' − ' + fr(e1) + ' = **' + eur(x1) + '**.',
          'Année N + 1 : dégressif sur la valeur nette fiscale : (' + fr(V) + ' − ' + fr(f1) + ') × ' + pct(tx) + ' = **' + eur(f2) + '** ; linéaire : ' + eur(l) + ' ; différence : **' + eur(x2) + '**, ' + (x2 >= 0 ? 'une dotation.' : 'une reprise.'),
          entry('31 décembre N', [['68112', 'Dotations aux amortissements', e1, 0], ['28154', 'Amortissements du matériel industriel', 0, e1]]),
          entry('31 décembre N', [['68725', 'Dotations aux amortissements dérogatoires', x1, 0], ['145', 'Amortissements dérogatoires', 0, x1]]),
          { w: 'On passe au linéaire sur la durée restante dès que ce taux dépasse le taux dégressif. La somme des dotations dérogatoires est toujours égale à la somme des reprises.' },
        ],
      };
    },
  },
  {
    id: 'g10-composants', ue: 10, ch: '2.2c', title: 'Décomposition d\'une immobilisation et remplacement d\'un composant', level: 2,
    make(r) {
      const ns = r.pick([10, 12, 15]), nc = r.pick([4, 5, 6]), s = r.int(5, 25) * k * ns, c = r.int(3, 12) * k * nc, y = nc - 1, nv = Math.round(c * r.int(104, 118) / 100 / 100) * 100, vnc = c - y * c / nc, old = (s + c) / ns;
      return {
        enonce: ['Le 1er janvier N, ' + company(r) + ' met en service une installation de ' + eur(s + c) + ' HT, dont un moteur de ' + eur(c) + ' à remplacer tous les ' + nc + ' ans. Le reste de l\'installation servira ' + ns + ' ans. Amortissement linéaire, sans valeur résiduelle.', 'Le moteur tombe en panne plus tôt que prévu : il est remplacé le 1er janvier N + ' + y + ' par un neuf de ' + eur(nv) + ' HT, prévu pour ' + nc + ' ans.'],
        fields: [num('Dotation annuelle de la structure', s / ns), num('Dotation annuelle du moteur d\'origine', c / nc), num('Dotation totale de l\'année N', s / ns + c / nc), num('Valeur nette comptable du moteur remplacé', vnc), num('Dotation totale de l\'année N + ' + y, s / ns + nv / nc)],
        solution: [
          'Chaque élément qui a une durée d\'utilisation différente est amorti séparément.',
          'Structure : ' + fr(s) + ' / ' + ns + ' = **' + eur(s / ns) + '** ; moteur : ' + fr(c) + ' / ' + nc + ' = **' + eur(c / nc) + '** ; total : **' + eur(s / ns + c / nc) + '**.',
          'Moteur remplacé après ' + y + ' ans : VNC = ' + fr(c) + ' − ' + y + ' × ' + fr(c / nc) + ' = **' + eur(vnc) + '**, sortie en charge.',
          entry('Sortie de l\'ancien moteur, 1er janvier N + ' + y, [['28154', 'Amortissements du moteur', c - vnc, 0], ['657', 'Valeurs comptables des immobilisations cédées', vnc, 0], ['2154', 'Moteur (composant)', 0, c]]),
          'Le nouveau moteur est immobilisé pour ' + eur(nv) + ' et amorti sur ' + nc + ' ans : dotation totale de N + ' + y + ' = ' + fr(s / ns) + ' + ' + fr(nv / nc) + ' = **' + eur(s / ns + nv / nc) + '**.',
          'Sans décomposition, on aurait doté ' + eur(old) + ' par an et le remplacement aurait pesé sur une seule année.',
        ],
      };
    },
  },
  {
    id: 'g10-depreciation', ue: 10, ch: '2.2b', title: 'Dépréciation d\'une immobilisation et nouveau plan d\'amortissement', level: 2,
    make(r) {
      const n = r.pick([8, 10]), y = r.int(3, 5), l = r.int(6, 24) * 600, V = l * n, vnc = V - y * l, rest = n - y, va = Math.round(vnc * r.int(65, 88) / 100 / 100) * 100, vv = r.chance(0.5) ? va : va - r.int(5, 30) * 100, vu = vv === va ? va - r.int(5, 30) * 100 : va, dep = vnc - va;
      return {
        enonce: ['Un matériel acquis ' + eur(V) + ' le 1er janvier N est amorti en linéaire sur ' + n + ' ans. À la fin de N + ' + (y - 1) + ', un indice de perte de valeur conduit à un test : valeur vénale nette des coûts de sortie ' + eur(vv) + ', valeur d\'usage ' + eur(vu) + '. La durée d\'utilisation reste inchangée.'],
        fields: [num('Valeur nette comptable avant dépréciation', vnc), num('Valeur actuelle', va), num('Dépréciation à comptabiliser', dep), num('Dotation aux amortissements de l\'année suivante', va / rest), account('Compte de dotation débité', '68162', '6816')],
        solution: [
          'VNC : ' + fr(V) + ' − ' + y + ' × ' + fr(l) + ' = **' + eur(vnc) + '**.',
          'Valeur actuelle = la plus élevée de la valeur vénale et de la valeur d\'usage = **' + eur(va) + '**.',
          'Dépréciation : ' + fr(vnc) + ' − ' + fr(va) + ' = **' + eur(dep) + '**.',
          entry('31 décembre N + ' + (y - 1), [['68162', 'Dotations pour dépréciations des immobilisations corporelles', dep, 0], ['2915', 'Dépréciations du matériel industriel', 0, dep]]),
          'La base amortissable change : ' + fr(va) + ' sur ' + rest + ' ans restants = **' + eur(va / rest) + '** par an, au lieu de ' + eur(l) + '.',
          { w: 'Si la valeur remonte, la reprise est limitée : la VNC ne peut pas dépasser celle qu\'on aurait eue sans dépréciation.' },
        ],
      };
    },
  },
  {
    id: 'g10-cession', ue: 10, ch: '2.2d', title: 'Cession d\'une immobilisation', level: 2,
    make(r) {
      const n = r.pick([5, 8, 10]), l = r.int(4, 20) * 600, V = l * n, y = r.int(2, 3), [d, m] = r.pick(ENDS), [a, c, ca] = r.pick(ASSETS), dc = l * m / 12, cum = y * l + dc, vnc = V - cum, p = Math.round(vnc * r.int(70, 130) / 100 / 100) * 100, res = p - vnc;
      return {
        enonce: ['Le 1er janvier N, ' + company(r) + ' a mis en service ' + a + ' de ' + eur(V) + ' HT, amorti' + (a.startsWith('une') ? 'e' : '') + ' en linéaire sur ' + n + ' ans. Elle ' + (a.startsWith('une') ? 'la' : 'le') + ' cède à crédit le ' + d + ' N + ' + y + ' pour ' + eur(p) + ' HT, TVA à 20 %.'],
        fields: [num('Dotation complémentaire de N + ' + y, dc), num('Valeur nette comptable à la date de cession', vnc), num('Résultat de la cession (négatif si perte)', res), account('Compte crédité du prix de cession', '757'), account('Compte débité de la valeur nette comptable', '657')],
        solution: [
          'Dotation du 1er janvier au ' + d + ' : ' + fr(l) + ' × ' + m + ' / 12 = **' + eur(dc) + '**. Amortissements cumulés : ' + y + ' × ' + fr(l) + ' + ' + fr(dc) + ' = ' + eur(cum) + '.',
          'VNC : ' + fr(V) + ' − ' + fr(cum) + ' = **' + eur(vnc) + '**. Résultat : ' + fr(p) + ' − ' + fr(vnc) + ' = **' + eur(res) + '** (' + (res >= 0 ? 'plus-value' : 'moins-value') + ').',
          entry('Dotation complémentaire', [['68112', 'Dotations aux amortissements', dc, 0], [ca, 'Amortissements', 0, dc]]),
          entry('Prix de cession', [['462', 'Créances sur cessions d\'immobilisations', p * 1.2, 0], ['757', 'Produits des cessions d\'immobilisations', 0, p], ['44571', 'TVA collectée', 0, p * 0.2]]),
          entry('Sortie du bien', [[ca, 'Amortissements cumulés', cum, 0], ['657', 'Valeurs comptables des immobilisations cédées', vnc, 0], [c, 'Immobilisation', 0, V]]),
          { w: 'Depuis le 1er janvier 2025, les cessions d\'immobilisations passent en 657 et 757, dans le résultat d\'exploitation (avant : 675 et 775, en exceptionnel).' },
        ],
      };
    },
  },
  {
    id: 'g10-subvention', ue: 10, ch: '4.1e', title: 'Subvention d\'investissement virée au résultat', level: 2,
    make(r) {
      const n = r.pick([4, 5, 8, 10]), l = r.int(4, 20) * 1200, V = l * n, ts = r.pick([0.2, 0.25, 0.3, 0.4, 0.5]), S = V * ts, [d, m] = r.pick(STARTS), d1 = l * m / 12, q1 = d1 * ts, q2 = l * ts;
      return {
        enonce: [cap(company(r)) + ' met en service le ' + d + ' N un équipement de ' + eur(V) + ' HT, amorti en linéaire sur ' + n + ' ans. Elle a obtenu pour cet achat une subvention d\'investissement de ' + eur(S) + ', qu\'elle étale au même rythme que l\'amortissement.'],
        fields: [num('Dotation aux amortissements de N', d1), num('Quote-part virée au résultat en N', q1), num('Quote-part virée au résultat en N + 1', q2), num('Subvention nette au bilan au 31 décembre N + 1', S - q1 - q2), account('Compte débité lors du virement au résultat', '139'), account('Compte de produit crédité', '747')],
        solution: [
          'Taux de financement : ' + fr(S) + ' / ' + fr(V) + ' = ' + pct(ts) + '. La quote-part suit la dotation : quote-part = dotation × ' + pct(ts) + '.',
          'N : dotation ' + fr(l) + ' × ' + m + ' / 12 = **' + eur(d1) + '** ; quote-part **' + eur(q1) + '**.',
          'N + 1 : dotation ' + eur(l) + ' ; quote-part **' + eur(q2) + '**.',
          entry('Droit acquis à la subvention', [['441', 'État – Subventions à recevoir', S, 0], ['131', 'Subventions d\'investissement octroyées', 0, S]]),
          entry('31 décembre N', [['139', 'Subventions d\'investissement inscrites au compte de résultat', q1, 0], ['747', 'Quote-part des subventions d\'investissement virée au résultat', 0, q1]]),
          'Montant net au passif fin N + 1 : ' + fr(S) + ' − ' + fr(q1) + ' − ' + fr(q2) + ' = **' + eur(S - q1 - q2) + '**.',
        ],
      };
    },
  },
  {
    id: 'g10-devises', ue: 10, ch: '3.2b', title: 'Créances et dettes en devises à la clôture', level: 2,
    make(r) {
      const A = r.int(5, 40) * k, B = r.int(5, 40) * k, h1 = r.int(84, 96) / 100, h2 = r.int(84, 96) / 100;
      let c = r.int(83, 97) / 100;
      while (c === h1 || c === h2) c = r.int(83, 97) / 100;
      const da = A * (c - h1), db = B * (h2 - c), items = [['Créance client', A, h1, da], ['Dette fournisseur', B, h2, db]], eca = sum(items.map((i) => Math.max(0, -i[3]))), ecp = sum(items.map((i) => Math.max(0, i[3])));
      return {
        enonce: ['Au 31 décembre N, une entreprise a deux positions commerciales en dollars, non couvertes et d\'échéances différentes :', { ul: ['une créance de ' + fr(A) + ' USD, enregistrée au cours de 1 USD = ' + frx(h1) + ' € ;', 'une dette fournisseur de ' + fr(B) + ' USD, enregistrée au cours de 1 USD = ' + frx(h2) + ' €.'] }, 'Cours au 31 décembre : 1 USD = ' + frx(c) + ' €.'],
        fields: [num('Total des écarts de conversion – actif (476)', eca), num('Total des écarts de conversion – passif (477)', ecp), num('Provision pour pertes de change', eca), account('Compte de cette provision', '1515'), choice('Le gain latent est', ['laissé au bilan, sans produit', 'comptabilisé en produit', 'imputé sur la provision'], 0)],
        solution: [
          table(['Position', 'Valeur d\'origine', 'Valeur au 31/12', 'Résultat latent'], items.map(([n, q, h, x]) => [n, q * h, q * c, (x > 0 ? 'gain ' : 'perte ') + fr(Math.abs(x))])),
          'Une créance perd de la valeur quand la devise baisse ; une dette s\'allège quand la devise baisse.',
          ...items.map(([n, , , x]) => (n === 'Créance client'
            ? entry(n + ' : ' + (x > 0 ? 'gain' : 'perte') + ' latent' + (x > 0 ? '' : 'e'), x > 0 ? [['411', 'Clients', x, 0], ['477', 'Différences de conversion – passif', 0, x]] : [['476', 'Différences de conversion – actif', -x, 0], ['411', 'Clients', 0, -x]])
            : entry(n + ' : ' + (x > 0 ? 'gain' : 'perte') + ' latent' + (x > 0 ? '' : 'e'), x > 0 ? [['401', 'Fournisseurs', x, 0], ['477', 'Différences de conversion – passif', 0, x]] : [['476', 'Différences de conversion – actif', -x, 0], ['401', 'Fournisseurs', 0, -x]]))),
          eca ? entry('Provision pour perte de change (opérations commerciales)', [['6815', 'Dotations aux provisions d\'exploitation', eca, 0], ['1515', 'Provisions pour pertes de change', 0, eca]]) : 'Aucune perte latente : pas de provision.',
          { w: 'Prudence : la perte latente est provisionnée, le gain latent n\'apparaît jamais en produit. Pas de compensation entre une perte et un gain, sauf couverture ou position globale de change.' },
        ],
      };
    },
  },
  {
    id: 'g10-titres', ue: 10, ch: '2.4a', title: 'Titres à l\'inventaire et résultat de cession', level: 2,
    make(r) {
      const L = [['Titres de participation Orion', r.int(5, 20) * 100, r.int(40, 90), 'valeur d\'utilité'], ['VMP Astra', r.int(2, 9) * 100, r.int(20, 60), 'cours moyen de décembre'], ['VMP Boréal', r.int(2, 9) * 100, r.int(20, 60), 'cours moyen de décembre']], v = L.map((l, i) => l[2] + (i === 2 ? r.int(1, 8) : r.pick([-1, -1, -1, 1]) * r.int(2, 9))), dep = L.map((l, i) => Math.max(0, l[1] * (l[2] - v[i]))), q = L[1][1] / 2, pc = L[1][2] + r.int(-6, 9) || 1, res = q * (pc - L[1][2]);
      return {
        enonce: ['Portefeuille de titres au 31 décembre N, avant tout inventaire :', table(['Ligne', 'Nombre', 'Coût d\'achat unitaire', 'Valeur d\'inventaire unitaire', 'Référence'], L.map((l, i) => [l[0], l[1], l[2], v[i], l[3]])), 'En N + 1, l\'entreprise revend ' + fr(q) + ' titres Astra à ' + eur(pc) + ' l\'un.'],
        fields: [num('Dépréciation des titres de participation', dep[0]), num('Dépréciation des VMP', dep[1] + dep[2]), account('Compte de dépréciation des titres de participation', '2961', '296'), num('Résultat de cession des titres Astra, hors reprise de dépréciation (négatif si perte)', res)],
        solution: [
          table(['Ligne', 'Coût', 'Valeur d\'inventaire', 'Différence', 'Dépréciation'], L.map((l, i) => [l[0], l[1] * l[2], l[1] * v[i], l[1] * (v[i] - l[2]), dep[i]])),
          'On raisonne ligne par ligne : les plus-values latentes ne sont ni comptabilisées, ni compensées avec les moins-values d\'autres lignes.',
          sum(dep) ? entry('31 décembre N', [['6866', 'Dotations pour dépréciations des éléments financiers', sum(dep), 0], ['2961', 'Dépréciations des titres de participation', 0, dep[0]], ['590', 'Dépréciations des valeurs mobilières de placement', 0, dep[1] + dep[2]]]) : 'Aucune dépréciation à comptabiliser.',
          'Cession : ' + fr(q) + ' × (' + fr(pc) + ' − ' + fr(L[1][2]) + ') = **' + eur(res) + '**. ' + (res >= 0 ? 'Le gain net est crédité au compte 767.' : 'La perte nette est débitée au compte 667.') + (dep[1] ? ' La dépréciation des titres vendus est reprise (compte 7866).' : ''),
        ],
      };
    },
  },
  {
    id: 'g10-affectation', ue: 10, ch: '3.1c', title: 'Affectation du résultat d\'une SA', level: 2,
    make(r) {
      const n = r.int(5, 20) * k, vn = r.pick([10, 20, 50]), C = n * vn, rl = Math.round(C * r.int(40, 100) / 1000 / 100) * 100, ran = r.pick([-1, 1, 1]) * Math.round(C * r.int(5, 40) / 1000 / 100) * 100, B = Math.round(C * r.int(12, 40) / 100 / 100) * 100, base = B + Math.min(0, ran), dot = Math.min(base * 0.05, Math.max(0, C * 0.1 - rl)), bd = B + ran - dot, ti = 0.05, pd = C * ti, rf = Math.round((bd - pd) * r.int(20, 40) / 100 / k) * k, sd = Math.floor((bd - pd - rf) / n * 10) / 10, div = pd + sd * n, reste = bd - rf - div;
      return {
        enonce: [cap(company(r, ['la SA '])) + ' : capital de ' + eur(C) + ' en actions de ' + eur(vn) + ', entièrement libéré ; réserve légale : ' + eur(rl) + ' ; report à nouveau ' + (ran < 0 ? 'débiteur' : 'créditeur') + ' : ' + eur(Math.abs(ran)) + ' ; bénéfice de N : ' + eur(B) + '.', 'Décisions : doter la réserve légale au minimum obligatoire ; verser l\'intérêt statutaire de 5 % ; doter les réserves facultatives de ' + eur(rf) + ' ; verser un superdividende unitaire arrondi aux dix centimes inférieurs ; porter le reste en report à nouveau.'],
        fields: [num('Dotation à la réserve légale', dot), num('Bénéfice distribuable', bd), num('Dividende total par action', div / n, { dec: 2, tol: 0.011 }), num('Nouveau report à nouveau', reste, { tol: 2 })],
        solution: [
          { f: 'Réserve légale : 5 % × (bénéfice − pertes antérieures), jusqu\'à 10 % du capital\nBénéfice distribuable = bénéfice − pertes antérieures − dotation à la réserve légale + report à nouveau créditeur' },
          'Réserve légale : 5 % × ' + fr(base) + ' = ' + eur(base * 0.05) + ' ; plafond : 10 % × ' + fr(C) + ' − ' + fr(rl) + ' = ' + eur(C * 0.1 - rl) + '. Dotation : **' + eur(dot) + '**.',
          'Bénéfice distribuable : ' + fr(B) + (ran < 0 ? ' − ' : ' + ') + fr(Math.abs(ran)) + ' − ' + fr(dot) + ' = **' + eur(bd) + '**.',
          'Intérêt statutaire : ' + fr(C) + ' × 5 % = ' + eur(pd) + ', soit ' + eur(vn * ti, 2) + ' par action. Superdividende : (' + fr(bd) + ' − ' + fr(pd) + ' − ' + fr(rf) + ') / ' + fr(n) + ', arrondi à ' + eur(sd, 2) + '. Total par action : **' + eur(div / n, 2) + '**.',
          'Report à nouveau : ' + fr(bd) + ' − ' + fr(rf) + ' − ' + fr(div) + ' = **' + eur(reste) + '**.',
          entry('Affectation du résultat', [['120', 'Résultat de l\'exercice (bénéfice)', B, 0], ...(ran > 0 ? [['110', 'Report à nouveau (solde créditeur)', ran, 0]] : [['119', 'Report à nouveau (solde débiteur)', 0, -ran]]), ['1061', 'Réserve légale', 0, dot], ['1068', 'Autres réserves', 0, rf], ['457', 'Associés – Dividendes à payer', 0, div], ['110', 'Report à nouveau (solde créditeur)', 0, reste]], 2),
        ],
      };
    },
  },
  {
    id: 'g10-augmentation-capital', ue: 10, ch: '3.1b', title: 'Augmentation de capital en numéraire et droit de souscription', level: 2,
    make(r) {
      const ratio = r.pick([2, 3, 4, 5]), N1 = r.int(5, 20) * 100, N0 = N1 * ratio, vn = r.pick([10, 20, 50]), V = vn * r.int(18, 30) / 10 + r.int(1, 9), E = Math.round(vn + (V - vn) * r.int(35, 75) / 100), post = (N0 * V + N1 * E) / (N0 + N1), ds = V - post, vers = N1 * (vn / 4 + E - vn);
      return {
        enonce: ['Le capital de ' + company(r, ['la SA ', 'la SAS ']) + ' compte ' + fr(N0) + ' actions de ' + eur(vn) + ', valant ' + eur(V, 2) + ' l\'une. Elle émet ' + fr(N1) + ' actions nouvelles à ' + eur(E) + ' en numéraire. À la souscription, elle appelle le minimum légal.'],
        fields: [num('Augmentation du capital social', N1 * vn), num('Prime d\'émission totale', N1 * (E - vn)), num('Versement total à la souscription', vers), num('Valeur théorique de l\'action après l\'opération', post, { dec: 2, tol: 0.011 }), num('Valeur théorique du droit de souscription', ds, { dec: 2, tol: 0.011 })],
        solution: [
          'Capital : ' + fr(N1) + ' × ' + fr(vn) + ' = **' + eur(N1 * vn) + '** ; prime : ' + fr(N1) + ' × (' + fr(E) + ' − ' + fr(vn) + ') = **' + eur(N1 * (E - vn)) + '**.',
          'Minimum légal : un quart du nominal et la totalité de la prime : ' + fr(N1) + ' × (' + frx(vn / 4) + ' + ' + fr(E - vn) + ') = **' + eur(vers) + '**.',
          entry('Versement des souscripteurs', [['512', 'Banque', vers, 0], ['4563', 'Associés – Versements reçus sur augmentation de capital', 0, vers]]),
          entry('Réalisation de l\'augmentation', [['4563', 'Associés – Versements reçus sur augmentation de capital', vers, 0], ['109', 'Actionnaires : capital souscrit non appelé', N1 * vn * 0.75, 0], ['1011', 'Capital souscrit – non appelé', 0, N1 * vn * 0.75], ['1013', 'Capital souscrit – appelé, versé', 0, N1 * vn * 0.25], ['1041', 'Primes d\'émission', 0, N1 * (E - vn)]]),
          'Valeur après : (' + fr(N0) + ' × ' + fr(V, 2) + ' + ' + fr(N1) + ' × ' + fr(E) + ') / ' + fr(N0 + N1) + ' = **' + eur(post, 2) + '**.',
          'Droit de souscription : ' + fr(V, 2) + ' − ' + fr(post, 2) + ' = **' + eur(ds, 2) + '**. Il faut ' + ratio + ' droits pour une action nouvelle : ' + fr(E) + ' + ' + ratio + ' × ' + fr(ds, 2) + ' ≈ ' + eur(post, 2) + ', l\'ancien et le nouvel actionnaire sont à égalité.',
        ],
      };
    },
  },
  {
    id: 'g10-incorporation', ue: 10, ch: '3.1b', title: 'Incorporation de réserves et droit d\'attribution', level: 1,
    make(r) {
      const ratio = r.pick([2, 3, 4, 5, 8]), N1 = r.int(3, 15) * 100, N0 = N1 * ratio, vn = r.pick([10, 20, 25]), V = vn * r.int(14, 32) / 10, post = N0 * V / (N0 + N1);
      return {
        enonce: ['Une société dont le capital compte ' + fr(N0) + ' actions de ' + eur(vn) + ' (valeur réelle : ' + eur(V, 2) + ') incorpore des réserves en distribuant une action gratuite pour ' + ratio + ' anciennes.'],
        fields: [num('Nombre d\'actions gratuites', N1, { unit: 'actions' }), num('Montant des réserves incorporées', N1 * vn), num('Valeur théorique de l\'action après l\'opération', post, { dec: 2, tol: 0.011 }), num('Valeur théorique du droit d\'attribution', V - post, { dec: 2, tol: 0.011 }), choice('Les capitaux propres de la société', ['ne changent pas', 'augmentent', 'diminuent'], 0)],
        solution: [
          'Actions gratuites : ' + fr(N0) + ' / ' + ratio + ' = **' + fr(N1) + '** ; capital : + ' + fr(N1) + ' × ' + fr(vn) + ' = **' + eur(N1 * vn) + '**.',
          entry('Incorporation', [['1068', 'Autres réserves', N1 * vn, 0], ['1013', 'Capital souscrit – appelé, versé', 0, N1 * vn]]),
          'Valeur après : ' + fr(N0) + ' × ' + fr(V, 2) + ' / ' + fr(N0 + N1) + ' = **' + eur(post, 2) + '**. Droit d\'attribution : ' + fr(V, 2) + ' − ' + fr(post, 2) + ' = **' + eur(V - post, 2) + '**.',
          'C\'est un transfert à l\'intérieur des capitaux propres : leur total ne change pas, seule la valeur par action baisse.',
        ],
      };
    },
  },
  {
    id: 'g10-obligations', ue: 10, ch: '3.2c', title: 'Emprunt obligataire remboursé in fine', level: 3,
    make(r) {
      const n = r.int(4, 30) * 100, vn = r.pick([500, 1000]), pe = vn * r.pick([0.97, 0.98, 0.99, 1]), pr = vn * r.pick([1.01, 1.02, 1.03]), t = r.int(25, 55, 5) / 1000, y = r.pick([4, 5, 8]), [d, m] = r.pick(STARTS), prime = n * (pr - pe), ic = n * vn * t * m / 12, am = prime / y * m / 12;
      return {
        enonce: ['Le ' + d + ' N, ' + company(r, ['la SA ']) + ' émet ' + fr(n) + ' obligations de ' + eur(vn) + ' de nominal : prix d\'émission ' + eur(pe) + ', prix de remboursement ' + eur(pr) + ', taux nominal ' + pct(t) + '. Remboursement en totalité dans ' + y + ' ans ; coupon annuel. La prime est amortie en linéaire sur la durée de l\'emprunt.'],
        fields: [num('Montant encaissé', n * pe), num('Montant de la dette au passif (163)', n * pr), num('Primes de remboursement (169)', prime), num('Intérêts courus au 31 décembre N', ic), num('Amortissement de la prime en N', am)],
        solution: [
          'Encaissement : ' + fr(n) + ' × ' + fr(pe) + ' = **' + eur(n * pe) + '**. Dette : ' + fr(n) + ' × ' + fr(pr) + ' = **' + eur(n * pr) + '** (valeur de remboursement). Prime : **' + eur(prime) + '**.',
          entry('Émission', [['512', 'Banque', n * pe, 0], ['169', 'Primes de remboursement des emprunts', prime, 0], ['163', 'Autres emprunts obligataires', 0, n * pr]]),
          'Le coupon se calcule sur le **nominal** : ' + fr(n * vn) + ' × ' + pct(t) + ' × ' + m + ' / 12 = **' + eur(ic) + '**.',
          entry('31 décembre N : intérêts courus', [['661', 'Charges d\'intérêts', ic, 0], ['1688', 'Intérêts courus', 0, ic]]),
          'Prime : ' + fr(prime) + ' / ' + y + ' × ' + m + ' / 12 = **' + eur(am) + '**.',
          entry('31 décembre N : prime', [['6861', 'Dotations aux amortissements des primes de remboursement', am, 0], ['169', 'Primes de remboursement des emprunts', 0, am]]),
        ],
      };
    },
  },
  {
    id: 'g10-contrat', ue: 10, ch: '4.1b', title: 'Contrat à long terme : avancement et perte à terminaison', level: 3,
    make(r) {
      const P = r.int(30, 120) * 10 * k, loss = r.chance(0.45), C = Math.round(P * (loss ? r.int(103, 112) : r.int(80, 93)) / 100 / k) * k, a = r.pick([0.2, 0.25, 0.3, 0.4, 0.6]), inc = C * a, ca = P * a, res = P - C, prov = loss ? -res * (1 - a) : 0;
      return {
        enonce: [cap(company(r)) + ' a signé un contrat de construction sur trois ans au prix ferme de ' + eur(P) + ' HT. À la fin de la première année, les coûts engagés sont de ' + eur(inc) + ' et le coût total est estimé à ' + eur(C) + '. L\'entreprise applique la méthode à l\'avancement, mesuré par les coûts, et peut estimer le résultat de façon fiable.'],
        fields: [num('Pourcentage d\'avancement', 100 * a, { unit: '%', dec: 1, tol: 0.11 }), num('Chiffre d\'affaires à constater', ca), num('Résultat à terminaison (négatif si perte)', res), num('Provision pour perte à terminaison à la clôture', prov, { tol: 2 })],
        solution: [
          'Avancement : ' + fr(inc) + ' / ' + fr(C) + ' = **' + pct(a) + '**.',
          'Chiffre d\'affaires : ' + fr(P) + ' × ' + pct(a) + ' = **' + eur(ca) + '** ; résultat constaté : ' + fr(ca) + ' − ' + fr(inc) + ' = ' + eur(ca - inc) + '.',
          'Résultat à terminaison : ' + fr(P) + ' − ' + fr(C) + ' = **' + eur(res) + '**.',
          loss ? 'La perte totale doit être constatée tout de suite. ' + fr(-res) + ' × ' + pct(a) + ' est déjà dans le résultat ; le reste est provisionné : ' + fr(-res) + ' × ' + pct(1 - a) + ' = **' + eur(prov) + '**.' : 'Le contrat est bénéficiaire : aucune provision (**0 €**).',
          loss ? entry('Provision', [['6815', 'Dotations aux provisions d\'exploitation', prov, 0], ['1516', 'Provisions pour pertes sur contrats', 0, prov]]) : { w: 'Avec la méthode à l\'achèvement, aucun résultat ne serait constaté avant la fin du contrat, mais une perte prévisible serait quand même provisionnée.' },
        ],
      };
    },
  },
  {
    id: 'g10-valeur-titre', ue: 10, ch: '2.4b', title: 'Valeur mathématique d\'une action', level: 2,
    make(r) {
      const n = r.int(5, 30) * k, cp = r.int(60, 250) * 10 * k, pv = r.int(10, 60) * 5 * k, af = r.int(2, 20) * k, div = r.int(5, 40) * k, sub = r.int(0, 8) * 5 * k, tx = 0.25, an = cp - af - sub * tx - div, ic = an + pv * (1 - tx);
      return {
        enonce: ['Pour évaluer les ' + fr(n) + ' actions de ' + company(r, ['la SA ', 'la SAS ']) + ' au 31 décembre N, on dispose de ces éléments :', table(['Élément', 'Montant (€)'], [['Capitaux propres avant répartition', cp], ['dont subventions d\'investissement', sub], ['Frais d\'établissement et frais d\'émission à étaler nets', af], ['Plus-value latente sur un terrain', pv], ['Dividendes à distribuer au titre de N', div]]), 'Tenir compte de l\'impôt latent à 25 % sur la plus-value et sur les subventions. Évaluation coupon détaché.'],
        fields: [num('Actif net comptable corrigé', ic), num('Valeur mathématique intrinsèque d\'une action', ic / n, { dec: 2, tol: 0.011 }), num('Plus-value nette d\'impôt latent', pv * (1 - tx))],
        solution: [
          table(['Calcul', 'Montant'], [['Capitaux propres', cp], ['− Actifs fictifs', -af], ['− Impôt latent sur subventions (' + pct(tx) + ')', -sub * tx], ['− Dividendes à verser (coupon détaché)', -div], ['+ Plus-value latente nette d\'impôt', pv * (1 - tx)]], { foot: ['Actif net comptable corrigé', ic] }),
          'Valeur par action : ' + fr(ic) + ' / ' + fr(n) + ' = **' + eur(ic / n, 2) + '**.',
          { w: '« Coupon attaché » : le dividende à venir reste dans la valeur. « Coupon détaché » (ex-dividende) : on le retire.' },
        ],
      };
    },
  },
  {
    id: 'g10-stock', ue: 10, ch: '2.3a', title: 'Stock de produits finis : sous-activité et dépréciation', level: 2,
    make(r) {
      const N = r.int(20, 60) * 100, a = r.pick([0.8, 0.85, 0.9]), Q = Math.round(N * a), cv = r.int(15, 45), f = r.int(8, 25), CF = N * f, adm = r.int(5, 20) * k, cu = cv + f, S = Math.round(Q * r.int(10, 25) / 100 / 10) * 10, pv = cu + r.int(-6, 8), fd = r.int(1, 4), va = pv - fd, dep = Math.max(0, S * (cu - va));
      return {
        enonce: ['Une usine a produit ' + fr(Q) + ' unités pour une capacité normale de ' + fr(N) + '. Coûts de l\'année : charges variables de production ' + eur(cv * Q) + ', charges fixes de production ' + eur(CF) + ', administration générale ' + eur(adm) + '. Au 31 décembre, ' + fr(S) + ' unités sont en stock. Prix de vente prévu : ' + eur(pv) + ' ; frais de distribution restant à engager : ' + eur(fd) + ' par unité.'],
        fields: [num('Coût de production unitaire à retenir', cu, { dec: 2, tol: 0.011 }), num('Valeur brute du stock', S * cu), num('Valeur actuelle unitaire', va, { dec: 2, tol: 0.011 }), num('Dépréciation du stock', dep)],
        solution: [
          'Charges fixes incorporables : ' + fr(CF) + ' × ' + fr(Q) + ' / ' + fr(N) + ' = ' + eur(CF * Q / N) + '. Le coût de la sous-activité (' + eur(CF - CF * Q / N) + ') et l\'administration générale restent en charges.',
          'Coût unitaire : (' + fr(cv * Q) + ' + ' + fr(CF * Q / N) + ') / ' + fr(Q) + ' = **' + eur(cu, 2) + '** ; stock : ' + fr(S) + ' × ' + fr(cu, 2) + ' = **' + eur(S * cu) + '**.',
          'Valeur actuelle : prix de vente − frais restant à engager = **' + eur(va, 2) + '**.',
          dep ? 'Elle est inférieure au coût : dépréciation de ' + fr(S) + ' × (' + fr(cu, 2) + ' − ' + fr(va, 2) + ') = **' + eur(dep) + '**.' : 'Elle n\'est pas inférieure au coût : **aucune dépréciation**.',
          dep ? entry('31 décembre', [['68173', 'Dotations pour dépréciations des stocks et en-cours', dep, 0], ['395', 'Dépréciations des stocks de produits', 0, dep]]) : 'Une plus-value latente sur stock n\'est jamais comptabilisée.',
        ],
      };
    },
  },
  {
    id: 'g10-credit-bail', ue: 10, ch: '2.2f', title: 'Crédit-bail dans les comptes individuels et levée de l\'option', level: 2,
    make(r) {
      const L = r.int(6, 30) * 600, y = r.pick([3, 4]), [d, m] = r.pick(STARTS), po = r.int(4, 20) * 600, life = r.pick([2, 3, 4]), ch = L * m / 12, cca = L - ch, dot = po / life;
      return {
        enonce: ['Le ' + d + ' N, ' + company(r) + ' prend une machine en crédit-bail pour ' + y + ' ans. Redevance annuelle : ' + eur(L) + ' HT, payée d\'avance chaque ' + d + '. À la fin du contrat, elle lève l\'option d\'achat pour ' + eur(po) + ' HT et prévoit d\'utiliser la machine encore ' + life + ' ans.'],
        fields: [num('Charge de crédit-bail de l\'année N', ch), num('Charge constatée d\'avance au 31 décembre N', cca), num('Coût d\'entrée de la machine à la levée de l\'option', po), num('Dotation d\'une année complète après la levée', dot), account('Compte de charge des redevances', '6122', '612')],
        solution: [
          'Pendant le contrat, le bien n\'est pas à l\'actif : l\'entreprise n\'en est pas propriétaire. Les redevances sont des charges externes ; l\'engagement est décrit dans l\'annexe.',
          'Charge de N : ' + fr(L) + ' × ' + m + ' / 12 = **' + eur(ch) + '**. Le reste concerne N + 1 : charge constatée d\'avance de **' + eur(cca) + '**.',
          entry('Redevance payée le ' + d + ' N', [['6122', 'Redevances de crédit-bail mobilier', L, 0], ['44566', 'TVA déductible sur autres biens et services', L * 0.2, 0], ['512', 'Banque', 0, L * 1.2]]),
          entry('31 décembre N', [['486', 'Charges constatées d\'avance', cca, 0], ['6122', 'Redevances de crédit-bail mobilier', 0, cca]]),
          'Levée de l\'option : le bien entre à l\'actif pour le prix payé, **' + eur(po) + '**, amorti sur la durée d\'utilisation restante : ' + fr(po) + ' / ' + life + ' = **' + eur(dot) + '** par an.',
        ],
      };
    },
  },
  {
    id: 'g10-provision', ue: 10, ch: '3.2a', title: 'Ajustement des provisions à l\'inventaire', level: 1,
    make(r) {
      const g0 = r.int(8, 30) * 500, ca = r.int(10, 60) * 50 * k, t = r.int(8, 20, 2) / 1000, g1 = ca * t, l0 = r.int(5, 25) * k, l1 = r.pick([0, Math.round(l0 * r.int(50, 90) / 100 / 500) * 500, Math.round(l0 * r.int(120, 180) / 100 / 500) * 500]), dg = g1 - g0, dl = l1 - l0;
      return {
        enonce: ['Au bilan de N − 1 : provision pour garanties données aux clients ' + eur(g0) + ' ; provision pour litige ' + eur(l0) + '. Situation au 31 décembre N :', { ul: ['ventes de l\'année sous garantie : ' + eur(ca) + ' ; coût probable des réparations, d\'après les statistiques : ' + pct(t) + ' des ventes ;', l1 === 0 ? 'le litige s\'est terminé sans condamnation.' : 'selon l\'avocat, la condamnation probable est maintenant de ' + eur(l1) + '.'] }],
        fields: [num('Provision pour garanties nécessaire au 31 décembre N', g1), num('Ajustement de la garantie : dotation (+) ou reprise (−)', dg), num('Ajustement du litige : dotation (+) ou reprise (−)', dl), account('Compte de la provision pour garanties', '1512'), account('Compte de la provision pour litiges', '1511')],
        solution: [
          'Garanties : ' + fr(ca) + ' × ' + pct(t) + ' = **' + eur(g1) + '** ; déjà provisionné : ' + eur(g0) + ' ; ' + (dg >= 0 ? 'dotation' : 'reprise') + ' de **' + eur(Math.abs(dg)) + '**.',
          'Litige : ' + (dl >= 0 ? 'dotation' : 'reprise') + ' de **' + eur(Math.abs(dl)) + '**' + (l1 === 0 ? ', la provision est devenue sans objet.' : '.'),
          ...[[dg, '1512', 'Provisions pour garanties données aux clients'], [dl, '1511', 'Provisions pour litiges']].filter(([x]) => x).map(([x, c, n]) => entry(n, x > 0 ? [['6815', 'Dotations aux provisions d\'exploitation', x, 0], [c, n, 0, x]] : [[c, n, -x, 0], ['7815', 'Reprises sur provisions d\'exploitation', 0, -x]])),
          'Une provision suppose une **obligation** envers un tiers, une **sortie de ressources** probable sans contrepartie et une estimation fiable.',
        ],
      };
    },
  },
  {
    id: 'g10-actions-propres', ue: 10, ch: '2.4b', title: 'Rachat et annulation d\'actions propres', level: 2,
    make(r) {
      const N = r.int(10, 50) * k, vn = r.pick([10, 20, 50]), n = N * r.pick([0.02, 0.05, 0.1]), p = vn + r.int(4, 30), diff = n * (p - vn);
      return {
        enonce: [cap(company(r, ['la SA '])) + ', au capital de ' + fr(N) + ' actions de ' + eur(vn) + ', rachète ' + fr(n) + ' de ses propres actions à ' + eur(p) + ' pour les annuler et réduire son capital. Elle dispose de réserves facultatives suffisantes.'],
        fields: [num('Coût total du rachat', n * p), num('Réduction du capital', n * vn), num('Montant imputé sur les réserves', diff), num('Capital après l\'opération', (N - n) * vn)],
        solution: [
          'Rachat : ' + fr(n) + ' × ' + fr(p) + ' = **' + eur(n * p) + '**.',
          entry('Rachat', [['2772', 'Actions propres en voie d\'annulation', n * p, 0], ['512', 'Banque', 0, n * p]]),
          'Annulation : le capital baisse du nominal, ' + fr(n) + ' × ' + fr(vn) + ' = **' + eur(n * vn) + '** ; l\'excédent, ' + fr(n) + ' × (' + fr(p) + ' − ' + fr(vn) + ') = **' + eur(diff) + '**, s\'impute sur les réserves disponibles.',
          entry('Annulation', [['1013', 'Capital souscrit – appelé, versé', n * vn, 0], ['1068', 'Autres réserves', diff, 0], ['2772', 'Actions propres en voie d\'annulation', 0, n * p]]),
          'Nouveau capital : (' + fr(N) + ' − ' + fr(n) + ') × ' + fr(vn) + ' = **' + eur((N - n) * vn) + '**.',
          { w: 'Si le prix de rachat est inférieur au nominal, la différence est un gain porté dans un compte de prime (104), jamais en résultat.' },
        ],
      };
    },
  },
];
