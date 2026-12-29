// Exercices chiffrés de l'UE 2 (droit des affaires) : majorités, seuils et partages qui tombent en cas pratique.
import { cap, choice, company, eur, fr, num, table } from './kit.js';

const k = 1000;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const VOTE = ['Adoptée', 'Rejetée'], YES = ['Oui', 'Non'];
const NAMES = ['Awa', 'Bruno', 'Chloé', 'Driss', 'Élise'];

export default [
  {
    id: 'g2-sarl-votes', ue: 2, ch: '3.2b', title: 'SARL : la décision est-elle adoptée ?', level: 2,
    make(r) {
      const T = r.pick([100, 200, 500, 1000]), w = r.pick([[40, 25, 20, 10, 5], [45, 20, 15, 12, 8], [35, 30, 15, 12, 8], [51, 19, 12, 10, 8], [30, 25, 20, 15, 10]]), p = w.map((x) => x * T / 100), v = [0, 1, 2].map(() => p.map(() => r.chance(0.6))), pour = v.map((l) => sum(p.map((x, i) => (l[i] ? x : 0)))), nb = v.map((l) => l.filter(Boolean).length);
      const ok = [pour[0] * 2 > T, pour[1] * 3 >= 2 * T, nb[2] * 2 > 5 && pour[2] * 2 >= T];
      const row = (l) => l.map((x) => (x ? 'pour' : 'contre'));
      return {
        enonce: ['Une SARL constituée en 2018 compte ' + fr(T) + ' parts. Les cinq associés sont présents à l\'assemblée, réunie sur première convocation ; les statuts ne prévoient rien de particulier.', table(['Associé', ...NAMES], [['Parts', ...p], ['1. Approbation des comptes', ...row(v[0])], ['2. Changement d\'objet social', ...row(v[1])], ['3. Agrément d\'un tiers acheteur de parts', ...row(v[2])]])],
        fields: [num('Parts « pour » la résolution 1', pour[0], { unit: 'parts', tol: 0.5 }), choice('Résolution 1', VOTE, ok[0] ? 0 : 1), num('Parts « pour » la résolution 2', pour[1], { unit: 'parts', tol: 0.5 }), choice('Résolution 2', VOTE, ok[1] ? 0 : 1), choice('Résolution 3', VOTE, ok[2] ? 0 : 1)],
        solution: [
          { h: '1. Approbation des comptes : décision ordinaire' },
          'Il faut **plus de la moitié de toutes les parts**, soit plus de ' + fr(T / 2) + '. Pour : ' + fr(pour[0]) + ' : **' + VOTE[ok[0] ? 0 : 1].toLowerCase() + '**.' + (ok[0] ? '' : ' Sur seconde consultation, la majorité des votes émis suffirait.'),
          { h: '2. Changement d\'objet : modification des statuts' },
          'Quorum : un quart des parts, atteint puisque tous sont présents. Majorité : **deux tiers des parts des associés présents ou représentés**, soit au moins ' + fr(Math.ceil(2 * T / 3)) + ' parts. Pour : ' + fr(pour[1]) + ' : **' + VOTE[ok[1] ? 0 : 1].toLowerCase() + '**.',
          { h: '3. Agrément d\'un tiers : double majorité' },
          'Il faut la **majorité des associés en nombre** (au moins 3 sur 5) représentant **au moins la moitié des parts** (' + fr(T / 2) + '). Pour : ' + nb[2] + ' associé' + (nb[2] > 1 ? 's' : '') + ' et ' + fr(pour[2]) + ' parts : **' + VOTE[ok[2] ? 0 : 1].toLowerCase() + '**.',
          { w: 'Une majorité prévue par la loi se calcule soit sur toutes les parts (décision ordinaire, agrément), soit sur les parts présentes ou représentées (modification des statuts). Cite toujours la base de calcul.' },
        ],
      };
    },
  },
  {
    id: 'g2-sa-assemblee', ue: 2, ch: '3.2c', title: 'SA : quorum et majorité en assemblée', level: 2,
    make(r) {
      const age = r.chance(0.6), second = r.chance(0.35), T = r.int(20, 100) * 100, q = age ? (second ? 5 : 4) : (second ? 0 : 5), qmin = q ? T / q : 0, P = Math.round(T * r.int(14, 60) / 100), ab = Math.round(P * r.int(0, 12) / 100), ex = P - ab, pour = Math.round(ex * r.int(44, 82) / 100), hasQ = P >= qmin, need = age ? Math.ceil(ex * 2 / 3) : Math.floor(ex / 2) + 1, ok = hasQ && pour >= need;
      return {
        enonce: ['Le capital d\'une SA non cotée est divisé en ' + fr(T) + ' actions ayant toutes le droit de vote. Sur ' + (second ? 'deuxième' : 'première') + ' convocation, une assemblée générale ' + (age ? '**extraordinaire** doit modifier les statuts' : '**ordinaire** doit approuver les comptes') + '. Les actionnaires présents ou représentés détiennent ' + fr(P) + ' actions. Résultat du vote : ' + fr(pour) + ' voix pour, ' + fr(ex - pour) + ' contre, ' + fr(ab) + ' abstention' + (ab > 1 ? 's' : '') + '.'],
        fields: [num('Quorum exigé (0 si aucun)', Math.ceil(qmin), { unit: 'actions', tol: 1 }), choice('Le quorum est-il atteint ?', YES, hasQ ? 0 : 1), num('Nombre de voix favorables nécessaires', need, { unit: 'voix', tol: 1 }), choice('La résolution est-elle adoptée ?', YES, ok ? 0 : 1)],
        solution: [
          table(['Assemblée', '1re convocation', '2e convocation', 'Majorité'], [['Ordinaire', 'un cinquième', 'aucun quorum', 'majorité des voix exprimées'], ['Extraordinaire', 'un quart', 'un cinquième', 'deux tiers des voix exprimées']]),
          q ? 'Quorum : ' + fr(T) + ' / ' + q + ' = **' + fr(Math.ceil(qmin)) + ' actions**. Présents ou représentés : ' + fr(P) + ' : quorum ' + (hasQ ? '**atteint**.' : '**non atteint**, l\'assemblée ne peut pas délibérer. Il faut la convoquer une deuxième fois.') : 'Assemblée ordinaire sur deuxième convocation : aucun quorum n\'est exigé.',
          'Les abstentions ne sont pas des voix exprimées : ' + fr(P) + ' − ' + fr(ab) + ' = ' + fr(ex) + ' voix. Majorité : ' + (age ? 'deux tiers, soit **' + fr(need) + '**' : 'plus de la moitié, soit **' + fr(need) + '**') + '.',
          hasQ ? 'Voix pour : ' + fr(pour) + ' : la résolution est **' + (ok ? 'adoptée' : 'rejetée') + '**.' : 'Faute de quorum, la résolution **ne peut pas être adoptée**, quel que soit le vote.',
        ],
      };
    },
  },
  {
    id: 'g2-benefice', ue: 2, ch: '2.3b', title: 'Réserve légale et bénéfice distribuable', level: 1,
    make(r) {
      const C = r.int(5, 60) * 5 * k, rl = Math.round(C * r.int(30, 100) / 1000 / 100) * 100, B = Math.round(C * r.int(15, 80) / 100 / 100) * 100, ran = r.pick([-1, 1]) * Math.round(C * r.int(2, 9) / 100 / 100) * 100, base = B + Math.min(0, ran), max = C * 0.1 - rl, dot = Math.min(base * 0.05, max), bd = B + ran - dot;
      return {
        enonce: [cap(company(r, ['la SARL ', 'la SA '])) + ' a un capital de ' + eur(C) + ', une réserve légale de ' + eur(rl) + ' et un report à nouveau ' + (ran < 0 ? 'débiteur (pertes antérieures)' : 'créditeur') + ' de ' + eur(Math.abs(ran)) + '. Le bénéfice de l\'exercice est de ' + eur(B) + '. Les statuts ne prévoient pas d\'autre réserve.'],
        fields: [num('Dotation obligatoire à la réserve légale', dot), num('Bénéfice distribuable', bd), choice('La dotation est-elle limitée par le plafond de 10 % du capital ?', YES, base * 0.05 > max ? 0 : 1)],
        solution: [
          'Dotation : 5 % du bénéfice' + (ran < 0 ? ' diminué des pertes antérieures' : '') + ', tant que la réserve n\'atteint pas 10 % du capital.',
          '5 % × ' + fr(base) + ' = ' + eur(base * 0.05) + ' ; reste à doter avant le plafond : ' + fr(C * 0.1) + ' − ' + fr(rl) + ' = ' + eur(max) + '. Dotation : **' + eur(dot) + '**.',
          'Bénéfice distribuable : ' + fr(B) + (ran < 0 ? ' − ' : ' + ') + fr(Math.abs(ran)) + ' − ' + fr(dot) + ' = **' + eur(bd) + '**.',
          { w: 'La réserve légale est obligatoire en SARL, SA et SAS, pas en SNC. Distribuer au-delà du bénéfice distribuable et des réserves disponibles, c\'est distribuer un **dividende fictif**.' },
        ],
      };
    },
  },
  {
    id: 'g2-cac', ue: 2, ch: '2.3c', title: 'Commissaire aux comptes : les seuils sont-ils dépassés ?', level: 1,
    make(r) {
      const b = r.int(28, 80) * 100 * k, ca = r.int(60, 160) * 100 * k, s = r.int(30, 80), over = [b > 5e6, ca > 10e6, s > 50], n = over.filter(Boolean).length;
      return {
        enonce: [cap(company(r)) + ', qui n\'appartient à aucun groupe, clôture son exercice avec un total de bilan de ' + eur(b) + ', un chiffre d\'affaires HT de ' + eur(ca) + ' et ' + s + ' salariés en moyenne. Elle n\'a pas de commissaire aux comptes et doit tenir son assemblée annuelle.'],
        fields: [num('Nombre de seuils dépassés', n, { unit: 'seuils', tol: 0.1 }), choice('La nomination est-elle obligatoire ?', YES, n >= 2 ? 0 : 1), num('Durée du mandat, en exercices', 6, { unit: 'exercices', tol: 0.1 })],
        solution: [
          table(['Critère', 'Seuil', 'Société', 'Dépassé ?'], [['Total du bilan', '5 000 000 €', eur(b), over[0] ? 'oui' : 'non'], ['Chiffre d\'affaires HT', '10 000 000 €', eur(ca), over[1] ? 'oui' : 'non'], ['Salariés', '50', String(s), over[2] ? 'oui' : 'non']]),
          'La nomination est obligatoire quand **deux des trois** seuils sont dépassés à la clôture de l\'exercice, quelle que soit la forme (SARL, SA, SAS, SNC). Ici : ' + n + ' seuil' + (n > 1 ? 's' : '') + ', donc nomination **' + (n >= 2 ? 'obligatoire' : 'facultative') + '**.',
          'Mandat de **6 exercices**. En cas de nomination volontaire, la société peut choisir une mission limitée à 3 exercices.',
          'Même sous les seuils, des associés représentant une fraction du capital peuvent demander une nomination.',
        ],
        d: 'Seuils en vigueur depuis le décret n° 2024-152 du 28 février 2024',
      };
    },
  },
  {
    id: 'g2-liquidation', ue: 2, ch: '2.5', title: 'Partage après liquidation : boni ou mali', level: 2,
    make(r) {
      const w = r.pick([[50, 30, 20], [60, 25, 15], [40, 35, 25]]), C = r.int(4, 30) * 10 * k, A = Math.round(C * r.int(130, 420) / 100 / k) * k, D = Math.round(A * r.int(30, 95) / 100 / k) * k, net = A - D, boni = net - C, up = boni >= 0, parts = w.map((x) => net * x / 100), i = r.int(0, 2);
      return {
        enonce: ['Une SARL au capital de ' + eur(C) + ', entièrement libéré, est dissoute. Le liquidateur a vendu tous les actifs pour ' + eur(A) + ' ; les dettes et frais de liquidation s\'élèvent à ' + eur(D) + '. Le capital est réparti entre Awa (' + w[0] + ' %), Bruno (' + w[1] + ' %) et Chloé (' + w[2] + ' %) ; les statuts sont muets.'],
        fields: [num('Actif net restant après paiement des dettes', net), choice('Le résultat de la liquidation est', ['un boni', 'un mali'], up ? 0 : 1), num('Montant de ce boni ou mali (en valeur absolue)', Math.abs(boni)), num('Somme totale reçue par ' + NAMES[i], parts[i])],
        solution: [
          { ol: ['Payer les créanciers et les frais : ' + fr(A) + ' − ' + fr(D) + ' = **' + eur(net) + '**.', 'Rembourser les apports (le capital non amorti) : ' + eur(C) + '.', 'Partager le surplus, ou supporter la perte, selon la part de chacun dans le capital.'] },
          up ? 'Le reste dépasse le capital : **boni de liquidation** de ' + fr(net) + ' − ' + fr(C) + ' = **' + eur(boni) + '**.' : 'Le reste ne couvre pas le capital : **mali de liquidation** de ' + fr(C) + ' − ' + fr(net) + ' = **' + eur(-boni) + '**.',
          table(['Associé', 'Remboursement des apports', up ? 'Boni' : 'Perte', 'Total reçu'], w.map((x, j) => [NAMES[j], C * x / 100, boni * x / 100, parts[j]])),
          { w: 'Le liquidateur engage sa responsabilité civile s\'il répartit des fonds entre les associés avant d\'avoir payé tous les créanciers.' },
        ],
      };
    },
  },
  {
    id: 'g2-pertes', ue: 2, ch: '3.3a', title: 'Capitaux propres inférieurs à la moitié du capital', level: 2,
    make(r) {
      const C = r.int(6, 40) * 10 * k, rs = Math.round(C * r.int(2, 20) / 100 / k) * k, loss = Math.round(C * r.int(45, 100) / 100 / k) * k, cp = C + rs - loss, half = C / 2, bad = cp < half, red = Math.max(0, C - 2 * cp);
      return {
        enonce: [cap(company(r)) + ' a un capital de ' + eur(C) + ' et des réserves de ' + eur(rs) + '. Les pertes accumulées, exercice compris, atteignent ' + eur(loss) + '. L\'assemblée vient d\'approuver les comptes.'],
        fields: [num('Capitaux propres', cp), num('Moitié du capital social', half), choice('Faut-il consulter les associés sur une dissolution anticipée ?', YES, bad ? 0 : 1), num('Réduction de capital minimale pour respecter la règle (0 si inutile)', red)],
        solution: [
          'Capitaux propres : ' + fr(C) + ' + ' + fr(rs) + ' − ' + fr(loss) + ' = **' + eur(cp) + '** ; moitié du capital : **' + eur(half) + '**.',
          bad ? 'Les capitaux propres sont inférieurs à la moitié du capital : les associés doivent être consultés **dans les quatre mois** qui suivent l\'approbation des comptes, pour décider s\'il y a lieu à dissolution. La décision est publiée.' : 'Les capitaux propres atteignent au moins la moitié du capital : **aucune consultation** n\'est obligatoire.',
          ...(bad ? ['Sans dissolution, la société a jusqu\'à la clôture du **deuxième exercice** suivant pour reconstituer ses capitaux propres ou réduire son capital.', 'Réduction par imputation des pertes : les capitaux propres ne changent pas, il faut que le nouveau capital ne dépasse pas 2 × ' + fr(cp) + ' = ' + eur(2 * cp) + '. Réduction minimale : ' + fr(C) + ' − ' + fr(2 * cp) + ' = **' + eur(red) + '**.' + (2 * cp <= 0 ? ' Les capitaux propres étant nuls ou négatifs, il faut d\'abord un apport : c\'est le « coup d\'accordéon ».' : '')] : []),
          { w: 'La règle vaut pour les SARL, SA et SAS, où la responsabilité est limitée aux apports. Elle ne concerne pas la SNC.' },
        ],
      };
    },
  },
];
