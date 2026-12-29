// Dates au format AAAA-MM-JJ (jour local). Toutes les fonctions acceptent une date « now » pour être testables.

const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export function pad(n) { return String(n).padStart(2, '0'); }

export function dayStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

export function today(now = new Date()) { return dayStr(now); }

export function inDays(n, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + n);
  return dayStr(d);
}

export function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

// Décale un jour AAAA-MM-JJ de n jours.
export function addDays(day, n) { return inDays(n, parseDay(day)); }

// Nombre de jours entiers de `from` à `to` (négatif si `to` est passé).
export function daysBetween(from, to) {
  const a = parseDay(from), b = parseDay(to);
  if (!a || !b) return null;
  return Math.round((b - a) / 86400000);
}

export function weekday(day) { return parseDay(day).getDay(); }

// « lundi 24 mai » (ou « lun. 24 mai » en version courte).
export function frDay(day, short = false) {
  const d = parseDay(day);
  if (!d) return '';
  const w = WEEKDAYS[d.getDay()];
  return (short ? w.slice(0, 3) + '.' : w) + ' ' + d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MONTHS[d.getMonth()];
}

export function frMonth(day) { const d = parseDay(day); return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

// « 09:30 » → « 9 h 30 », « 14:00 » → « 14 h »
export function frHour(hhmm) {
  const [hh, mm] = hhmm.split(':');
  return Number(hh) + ' h' + (mm === '00' ? '' : ' ' + mm);
}

// Horaire d'une épreuve : « 9 h 30 – 12 h 30 » (vide si l'heure n'est pas connue).
export function frSlot({ start, end }) { return start ? frHour(start) + ' – ' + frHour(end) : ''; }
