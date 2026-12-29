// Génère data/manifest.json (fichiers à charger et à mettre en cache, empreinte de version) et reporte la version dans sw.js.
//   node tools/build.js          écrit les deux fichiers
//   node tools/build.js --check  échoue s'ils ne sont pas à jour
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { COLLECTIONS, DATA, GLOBAL, ROOT, ueDirs } from './lib/io.js';

function walk(dir, ext) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) return walk(rel, ext);
    return ext.some((x) => e.name.endsWith(x)) ? [rel] : [];
  }).sort();
}

export function buildManifest() {
  const files = [];
  GLOBAL.forEach((g) => { if (fs.existsSync(path.join(DATA, g))) files.push('data/' + g); });
  ueDirs().forEach((d) => COLLECTIONS.forEach((k) => {
    if (fs.existsSync(path.join(DATA, d, k + '.json'))) files.push('data/' + d + '/' + k + '.json');
  }));
  const shell = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png']
    .concat(walk('css', ['.css']), walk('js', ['.js']));
  const hash = crypto.createHash('sha1');
  files.concat(shell.filter((f) => f !== './')).forEach((f) => hash.update(f).update(fs.readFileSync(path.join(ROOT, f))));
  return { version: hash.digest('hex').slice(0, 10), shell, files };
}

// Fichiers générés, avec leur contenu attendu : { chemin: texte }.
export function generated(m = buildManifest()) {
  const sw = path.join(ROOT, 'sw.js');
  return {
    [path.join(DATA, 'manifest.json')]: JSON.stringify(m, null, 1) + '\n',
    [sw]: fs.readFileSync(sw, 'utf8').replace(/^const VERSION = '.*';$/m, "const VERSION = '" + m.version + "';"),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const m = buildManifest(), out = generated(m);
  if (process.argv.includes('--check')) {
    const stale = Object.keys(out).filter((f) => !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== out[f]);
    if (stale.length) { console.error(stale.map((f) => path.relative(ROOT, f)).join(', ') + ' : pas à jour, lance « node tools/build.js ».'); process.exit(1); }
    console.log('manifeste à jour (version ' + m.version + ')');
  } else {
    Object.entries(out).forEach(([f, s]) => fs.writeFileSync(f, s));
    console.log('manifeste écrit : ' + m.files.length + ' fichiers de données, ' + m.shell.length + ' fichiers d\'application (version ' + m.version + ')');
  }
}
