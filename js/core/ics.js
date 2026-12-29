// Export du plan au format iCalendar (.ics) : épreuves, inscriptions, rappel quotidien et sujets blancs.
import { addDays, weekday } from './dates.js';

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const compact = (day) => day.replace(/-/g, '');
const time = (hhmm) => hhmm.replace(':', '') + '00';
const escape = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

// Les lignes de plus de 75 octets sont repliées (RFC 5545).
function fold(line) {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

function event({ uid, day, start, end, title, text, rrule, alarm }) {
  const lines = ['BEGIN:VEVENT', 'UID:' + uid + '@revision-dcg', 'DTSTAMP:' + compact(day) + 'T000000Z'];
  if (start) lines.push('DTSTART:' + compact(day) + 'T' + time(start), 'DTEND:' + compact(day) + 'T' + time(end));
  else lines.push('DTSTART;VALUE=DATE:' + compact(day), 'DTEND;VALUE=DATE:' + compact(addDays(day, 1)));
  if (rrule) lines.push('RRULE:' + rrule);
  lines.push('SUMMARY:' + escape(title));
  if (text) lines.push('DESCRIPTION:' + escape(text));
  if (alarm) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escape(title), 'TRIGGER:' + alarm, 'END:VALARM');
  return lines.concat('END:VEVENT');
}

function plusMinutes(hhmm, min) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = Math.min(23 * 60 + 59, h * 60 + m + min);
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
}

export function calendarFile(cat, study, settings) {
  const ev = [];
  const hour = settings.hour || '18:30';
  const work = DAYS.filter((_, i) => !(settings.rest || []).includes(i));
  if (study.plan.first && work.length) {
    let first = study.today;
    while ((settings.rest || []).includes(weekday(first))) first = addDays(first, 1);
    ev.push(event({
      uid: 'seance', day: first, start: hour, end: plusMinutes(hour, settings.minutes), title: 'Révision DCG',
      text: 'Ouvre l\'application : la séance du jour est prête.', alarm: 'PT0M',
      rrule: 'FREQ=WEEKLY;BYDAY=' + work.join(',') + ';UNTIL=' + compact(study.plan.last) + 'T235959',
    }));
  }
  study.plan.days.forEach((d) => d.items.filter((i) => i.type === 'mock').forEach((i) => ev.push(event({
    uid: 'mock-' + d.day + '-' + i.ue, day: d.day, title: 'Sujet blanc UE ' + i.ue + ' (' + cat.ues[i.ue] + ')', text: 'À faire en temps réel, sans document.',
  }))));
  study.plan.exams.forEach((e) => ev.push(event({
    uid: 'epreuve-' + e.ue, day: e.date, start: e.start, end: e.end, title: 'DCG : épreuve UE ' + e.ue + ' ' + cat.ues[e.ue],
    text: 'Convocation, pièce d\'identité, stylo noir. ' + (cat.calculator(e.ue) ? 'Calculatrice autorisée (mode examen).' : 'Calculatrice interdite.'), alarm: '-P1D',
  })));
  const reg = (cat.epreuves.session || {}).inscriptions;
  if (reg && reg.to >= study.today) {
    ev.push(event({ uid: 'inscription-debut', day: reg.from, title: 'DCG : ouverture des inscriptions', text: reg.text, alarm: 'PT9H' }));
    ev.push(event({ uid: 'inscription-fin', day: reg.to, title: 'DCG : dernier jour pour s\'inscrire', text: reg.text, alarm: '-P7D' }));
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//revision-dcg//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Révision DCG']
    .concat(...ev, 'END:VCALENDAR').map(fold).join('\r\n') + '\r\n';
}
