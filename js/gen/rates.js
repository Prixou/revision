// Paramètres fiscaux utilisés par les exercices : le seul fichier à modifier quand une loi de finances change un chiffre.
// `label` s'affiche sous le corrigé (pastille 📅).
export const LABEL = 'Taux et seuils en vigueur en 2026';

export const TVA = { normal: 0.2 };

export const IS = {
  normal: 0.25, reduit: 0.15, plafondReduit: 42500, seuilCA: 10e6,
  deficitFranchise: 1e6, deficitFraction: 0.5, carryBackMax: 1e6,
  quotePartDividendes: 0.05, quotePartTitres: 0.12, dispenseAcompte: 3000,
  label: 'Taux d\'IS : 15 % jusqu\'à 42 500 € pour les PME, 25 % au-delà (règle en vigueur en 2026)',
};

export const IR = {
  tranches: [[0, 0], [11600, 0.11], [29579, 0.3], [84577, 0.41], [181917, 0.45]], // [à partir de, taux]
  plafondDemiPart: 1807,
  label: 'Barème 2026 (revenus de 2025) ; plafond de 1 807 € par demi-part',
};

export const CAPITAL = {
  pfuIR: 0.128, ps: 0.186, csgDeductible: 0.068, abattementDividendes: 0.4,
  label: 'Prélèvement forfaitaire de 31,4 % en 2026 : 12,8 % d\'IR et 18,6 % de prélèvements sociaux',
};

export const FONCIER = {
  microMax: 15000, abattement: 0.3, deficitGlobal: 10700,
  label: 'Micro-foncier jusqu\'à 15 000 € ; déficit imputable sur le revenu global dans la limite de 10 700 €',
};

export const MECENAT = { taux: 0.6, plafond: 20000, fractionCA: 0.005, label: 'Mécénat : 60 % des dons, dans la limite de 20 000 € ou de 5 ‰ du chiffre d\'affaires si ce montant est plus élevé' };

// Base amortissable maximale d'un véhicule de tourisme, selon ses émissions (g de CO2 par km, norme WLTP)
export const VEHICULES = { plafonds: [[20, 30000], [50, 20300], [161, 18300], [Infinity, 9900]], label: 'Plafonds d\'amortissement des véhicules de tourisme en vigueur en 2026' };

export const MICRO = {
  regimes: [['vente de marchandises', 'micro-BIC', 203100, 0.71], ['prestations de services artisanales', 'micro-BIC', 83600, 0.5], ['profession libérale non réglementée', 'micro-BNC', 83600, 0.34]],
  label: 'Seuils des régimes micro pour 2026 à 2028',
};

export const ENREGISTREMENT = {
  fonds: [[0, 0], [23000, 0.03], [200000, 0.05]], parts: 0.03, abattementParts: 23000, actions: 0.001,
  label: 'Droits de cession en vigueur en 2026',
};

// Formule rapide d'un barème : [[seuil, taux, constante], …], impôt = R × taux − constante × parts
export function quickTax(tranches) {
  let c = 0;
  return tranches.slice(1).map(([from, rate], i) => [from, rate, Math.round((c += from * (rate - tranches[i][1])) * 100) / 100]);
}
// Impôt progressif par tranches : [[seuil, taux], …]
export function byBrackets(base, tranches) {
  return tranches.reduce((tot, [from, rate], i) => {
    const to = i + 1 < tranches.length ? tranches[i + 1][0] : Infinity;
    return tot + Math.max(0, Math.min(base, to) - from) * rate;
  }, 0);
}

export function corporateTax(profit, small) {
  if (profit <= 0) return 0;
  const low = small ? Math.min(profit, IS.plafondReduit) : 0;
  return low * IS.reduit + (profit - low) * IS.normal;
}
