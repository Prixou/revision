// Téléchargement et partage de fichiers générés dans le navigateur.
import { h } from './dom.js';

export function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Partage natif (Fichiers, mail, messagerie…) quand le téléphone le permet. Renvoie false si ce n'est pas possible.
export async function share(name, text, type) {
  const file = typeof File === 'function' ? new File([text], name, { type }) : null;
  if (!file || !navigator.canShare || !navigator.canShare({ files: [file] })) return false;
  try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { return e.name === 'AbortError' ? null : false; }
}
