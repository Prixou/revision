// Écriture du contenu en texte simple, sans JSON : « node tools/add.js 2 lessons cours.txt ».
// Le format est décrit dans le README (« Ajouter du contenu »).

const cells = (line) => line.replace(/^\|[#=]?/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
const NUMBER = /^\d+\.\d+ /; // « 1.2 » en tête de question : l'affichage numérote déjà
const parts = (line) => line.split(' | ').map((c) => c.trim());

// Lignes → blocs (voir blocks() dans js/ui/components.js).
export function parseBlocks(lines) {
  const out = [];
  let group = null, caption = '';
  const push = (key, value) => {
    if (group && group.key === key) return group.add(value);
    const b = { [key]: value };
    out.push(b);
    group = { key, add: (v) => { b[key] = Array.isArray(b[key]) ? b[key].concat(v) : b[key] + '\n' + v; } };
  };
  lines.forEach((raw) => {
    const line = raw.trimEnd();
    if (!line) { group = null; return; }
    const text = line.slice(2).trim();
    if (line.startsWith('## ')) { out.push({ h: line.slice(3).trim() }); group = null; }
    else if (line.startsWith('- ')) push('ul', [text]);
    else if (/^\d+\. /.test(line)) push('ol', [line.replace(/^\d+\. /, '').trim()]);
    else if (line.startsWith('^ ')) { caption = text; group = null; }   // un titre ouvre toujours un nouveau tableau
    else if (line[0] === '|') {
      if (!group || group.key !== 't' || line[1] === '#') {   // « |# » est toujours un en-tête : il ouvre un nouveau tableau
        const t = { ...(caption && { caption }), header: cells(line), rows: [], ...(line[1] === '#' && { num: true }) };
        caption = '';
        out.push({ t });
        group = { key: 't', add: (l) => {
          // Une ligne « |= » suivie d'autres lignes est un sous-total : elle reste à sa place, en gras.
          if (t.foot) { t.rows.push(t.foot.map((c) => c && '**' + c + '**')); delete t.foot; }
          if (l[1] === '=') t.foot = cells(l); else t.rows.push(cells(l));
        } };
      } else group.add(line);
    } else if (line.startsWith('€ ')) {
      if (!group || group.key !== 'e' || !text.includes('|')) {   // chaque titre ouvre une nouvelle écriture
        const e = { titre: text.includes('|') ? '' : text, lignes: [] };
        out.push({ e });
        group = { key: 'e', add: (s) => e.lignes.push(s.split('|').map((c) => c.trim())) };
        if (e.titre) return;
      }
      group.add(text);
    } else if (line.startsWith('> ')) push('x', text);
    else if (line.startsWith('! ')) push('w', text);
    else if (line.startsWith('= ')) push('f', text);
    else { out.push(line.trim()); group = null; }
  });
  return out;
}

// Découpe un texte en sections commençant par une ligne « marque … ».
function sections(lines, mark) {
  const out = [];
  lines.forEach((l) => {
    if (l.startsWith(mark + ' ')) out.push({ head: l.slice(mark.length + 1).trim(), lines: [] });
    else if (out.length) out[out.length - 1].lines.push(l);
    else if (l.trim()) throw new Error('ligne avant le premier « ' + mark + ' » : ' + l);
  });
  return out;
}
// Retire les lignes qui commencent par `mark` et les renvoie à part.
function take(lines, mark) {
  const found = [];
  const rest = lines.filter((l) => { const hit = l.startsWith(mark + ' '); if (hit) found.push(l.slice(mark.length + 1).trim()); return !hit; });
  return [found, rest];
}
const lead = (lines, mark) => { const i = lines.findIndex((l) => l.startsWith(mark + ' ')); return i < 0 ? [lines, []] : [lines.slice(0, i), lines.slice(i)]; };

function lesson({ head, lines }) {
  const [ch, minutes, d] = parts(head);
  const [retenir, l1] = take(lines, '+');
  const [pieges, l2] = take(l1, '?');
  return { ch, minutes: Number(minutes), blocks: parseBlocks(l2), ...(retenir.length && { retenir }), ...(pieges.length && { pieges }), ...(d && { d }) };
}

function quiz({ head, lines }) {
  const [ch] = parts(head);
  return sections(lines, 'q').map((s) => {
    const it = { ch, q: s.head, choices: [], answer: -1, expl: '' };
    s.lines.forEach((l) => {
      const v = l.slice(2).trim();
      if (l.startsWith('* ')) { it.answer = it.choices.length; it.choices.push(v); }
      else if (l.startsWith('- ')) it.choices.push(v);
      else if (l.startsWith('> ')) it.expl = v;
      else if (l.startsWith('d ')) it.d = v;
      else if (l.trim()) throw new Error('QCM : ligne non reconnue : ' + l);
    });
    return it;
  });
}

function questionAnswer({ head, lines }) {
  const [ch, n] = parts(head);
  return lines.filter((l) => l.trim()).map((raw) => {
    const [body, d] = raw.split(' ~~ ');
    const tail = { ch, ...(n && { n }), ...(d && { d: d.trim() }) };
    const kind = /^(calc|ecr|formule): /.exec(body);
    const text = (kind ? body.slice(kind[0].length) : body).trim();
    if (text.includes('{{')) return { kind: 'cloze', t: text, ...tail };
    const at = text.indexOf(' => ');
    if (at < 0) throw new Error('« => » manquant : ' + raw);
    return { ...(kind && { kind: kind[1] }), q: text.slice(0, at).trim(), a: text.slice(at + 4).trim(), ...tail };
  });
}

// « ? points | chapitre | question » dans un sujet, « ? points | question » dans un cas ; puis la réponse et le barème.
function question({ head, lines }, withChapter) {
  const [points, ...rest] = parts(head);
  const ch = withChapter ? rest.shift() : null;
  const [bareme, answer] = take(lines, '*');
  return { q: rest.join(' | ').replace(NUMBER, ''), points: Number(points.replace(',', '.')), ...(ch && { ch }), a: parseBlocks(answer), ...(bareme.length && { bareme }) };
}

function exam({ head, lines }) {
  const [title, minutes, d] = parts(head);
  const [top, rest] = lead(lines, '#');
  const [conseil, intro] = take(top, 'c');
  const introBlocks = parseBlocks(intro);
  return {
    title, minutes: Number(minutes), ...(introBlocks.length && { intro: introBlocks }), ...(d && { d }), ...(conseil.length && { conseil: conseil.join(' ') }),
    dossiers: sections(rest, '#').map((s) => {
      const [enonce, qs] = lead(s.lines, '?');
      return {
        title: s.head.replace(/^Dossier \d+ — /, '').replace(/ \(\d+(?:,\d+)? points?\)$/, ''), enonce: parseBlocks(enonce),
        questions: sections(qs, '?').map((q) => question(q, true)),
      };
    }),
  };
}

function practice({ head, lines }) {
  const [title, level, minutes, chapters, d] = parts(head);
  const [ch, ...chs] = chapters.split(' ');
  const [top, qs] = lead(lines, '?');
  const [theme, l1] = take(top, 't');
  const [conseil, enonce] = take(l1, 'c');
  return {
    ch, ...(chs.length && { chs }), title, level: Number(level), minutes: Number(minutes), theme: theme.join(' '), ...(d && { d }),
    enonce: parseBlocks(enonce), questions: sections(qs, '?').map((q) => question(q, false)), ...(conseil.length && { conseil: conseil.join(' ') }),
  };
}

export function parseContent(kind, text) {
  const lines = text.split('\n').filter((l) => !l.startsWith('//'));
  if (kind === 'lessons') return sections(lines, '@').map(lesson);
  if (kind === 'qcm') return sections(lines, '@').flatMap(quiz);
  if (kind === 'cards' || kind === 'notes') return sections(lines, '@').flatMap(questionAnswer);
  if (kind === 'exams') return sections(lines, '@@').map(exam);
  if (kind === 'cases') return sections(lines, '@@').map(practice);
  throw new Error('Pas de format texte pour « ' + kind + ' » : utilise un fichier JSON.');
}
