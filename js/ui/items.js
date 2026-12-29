// Présentation d'une tâche du plan (accueil et calendrier) : icône, titre, précision, lien.
import { hrefs } from './router.js';

export function itemInfo(cat, item) {
  const ue = item.ue ? 'UE ' + item.ue + ' · ' + (cat.short[item.ue] || cat.ues[item.ue]) : '';
  switch (item.type) {
    case 'chapter': {
      const c = cat.chapterByKey(item.key);
      return {
        icon: '📖', title: c ? c.title : item.key, href: hrefs.chapter(item.key),
        sub: ue + (item.of > 1 ? ' · séance ' + item.part + ' sur ' + item.of : ''),
      };
    }
    case 'case': return { icon: '📚', title: 'Un cas pratique', sub: ue, href: hrefs.cases({ ue: item.ue }) };
    case 'mock': return { icon: '⏱️', title: 'Un sujet blanc', sub: ue, href: hrefs.mocks({ ue: item.ue }) };
    case 'weak': return { icon: '🎯', title: 'Points faibles', sub: ue, href: hrefs.programme(item.ue) };
    case 'recap': return { icon: '🧠', title: 'Dernières révisions', sub: ue, href: hrefs.programme(item.ue) };
    case 'exam': return { icon: '🎓', title: 'Épreuve', sub: ue + (item.start ? ' · ' + item.start.replace(':', ' h ') + ' – ' + item.end.replace(':', ' h ') : ''), href: hrefs.exams(item.ue) };
    default: return { icon: '•', title: item.type, sub: ue, href: hrefs.home() };
  }
}
