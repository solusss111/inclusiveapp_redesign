import { useLayoutEffect, useRef } from 'react';
import type { CurriculumSnapshot, CurriculumStore } from '../../curriculum/store';
import { openTopic, showsItems, topicTree } from '../../menus/catalog';
import { CurriculumOrbit, type OrbitItem } from './CurriculumOrbit';

/** One module of a class: topics first, then the tasks of the open topic. */
export function CurriculumCatalog({ store, snapshot, active }: { store: CurriculumStore; snapshot: CurriculumSnapshot; active: boolean }) {
  const { module, path, items: available, lastItem } = snapshot.catalog;
  const root = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null);
  const language = snapshot.locale === 'ru' ? 1 : 0;
  const tree = topicTree(module, available), topic = openTopic(tree, path);
  const view = [module, ...path].join('/');
  useLayoutEffect(() => {
    if (!active) return;
    // Coming back from a task or a topic keeps the learner's place.
    const previous = lastItem ? root.current?.querySelector<HTMLElement>(`[data-catalog-key="${CSS.escape(lastItem)}"]`) : null;
    (previous ?? heading.current)?.focus({ preventScroll: true });
  // `lastItem` is set just before leaving; it must not move focus by itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, view]);

  const items: OrbitItem[] = showsItems(topic)
    ? topic.items.map(item => {
      const saved = item.progressKey ? snapshot.progress[item.progressKey] : undefined, done = Boolean(saved?.completed || saved?.everCompleted);
      const label = item.labels[language];
      return { key: item.id, label: done ? `${label} ${language ? '✓ Выполнено' : '✓ Орындалды'}` : label, icon: item.icon, className: 'curriculum-card',
        lang: item.action.kind === 'lesson' ? 'kk' : undefined,
        attributes: { 'data-catalog-key': item.id, [item.source ? 'data-activity' : 'data-lesson']: item.id }, onClick: () => store.openItem(item),
        caption: <>{label}{done && <span className="curriculum-completed" aria-hidden="true"> ✓</span>}</> };
    })
    : topic.children.map(child => ({ key: child.key, label: child.labels[language], caption: child.labels[language], icon: child.icon,
      className: 'curriculum-card', attributes: { 'data-catalog-key': child.key, 'data-topic-group': child.key }, onClick: () => store.openTopic(child.key) }));
  return <div ref={root} className="curriculum-panel" data-react-owned="true" data-i18n-managed="true">
    <div className="curriculum-toolbar">
      <button type="button" className="btn btn-secondary" onClick={store.catalogBack}>{language ? '⬅ Назад' : '⬅ Артқа'}</button>
    </div>
    <h2 ref={heading} tabIndex={-1}><span aria-hidden="true">{tree.icon} </span>{tree.labels[language]}</h2>
    <CurriculumOrbit key={view} id="curriculum-lessons" className="curriculum-cards curriculum-topic-orbit"
      title={topic.labels[language]} active={active} items={items} />
  </div>;
}
