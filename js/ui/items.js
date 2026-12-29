// Présentation d'une tâche du plan (accueil et calendrier) : icône, titre, précision, lien.
import { frSlot } from '../core/dates.js';
import { hrefs } from './router.js';

// `pick` : cas ou sujet blanc conseillé, quand on le connaît.
export function itemInfo(cat, item, pick = null) {
  const ue = item.ue ? 'UE ' + item.ue + ' · ' + (cat.short[item.ue] || cat.ues[item.ue]) : '';
  switch (item.type) {
    case 'chapter': {
      const c = cat.chapterByKey(item.key);
      return {
        icon: '📖', title: c ? c.title : item.key, href: hrefs.chapter(item.key),
        sub: ue + (item.of > 1 ? ' · séance ' + item.part + ' sur ' + item.of : ''),
      };
    }
    case 'case': return { icon: '📚', title: 'Un cas pratique', sub: ue + (pick ? ' · ' + pick.title : ''), href: hrefs.cases(pick ? { id: pick.id } : { ue: item.ue }) };
    case 'mock': return { icon: '⏱️', title: 'Un sujet blanc', sub: ue + (pick ? ' · ' + pick.title : ''), href: hrefs.mocks(pick ? { id: pick.id } : { ue: item.ue }) };
    case 'weak': return { icon: '🎯', title: 'Points faibles', sub: ue, href: hrefs.programme(item.ue) };
    case 'recap': return { icon: '🧠', title: 'Dernières révisions', sub: ue, href: hrefs.programme(item.ue) };
    case 'exam': return { icon: '🎓', title: 'Épreuve', sub: ue + (item.start ? ' · ' + frSlot(item) : ''), href: hrefs.exams(item.ue) };
    default: return { icon: '•', title: item.type, sub: ue, href: hrefs.home() };
  }
}
