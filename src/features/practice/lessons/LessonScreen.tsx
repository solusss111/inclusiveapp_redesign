import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useNavigator } from '../navigation/navigationContext';
import type { Locale } from '../learning/content';
import './lessons.css';

/** Common frame of the small lessons: the way back, a heading that receives focus, the task. */
export function LessonScreen({ title, icon, locale, back = 'curriculumCatalog', className = '', actions, children }: {
  title: string; icon: string; locale: Locale; back?: string; className?: string; actions?: ReactNode; children: ReactNode;
}) {
  const navigator = useNavigator(), heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <div className={`curriculum-panel lesson-panel ${className}`} data-react-owned="true" data-i18n-managed="true">
    <div className="curriculum-toolbar">
      <button type="button" className="btn btn-secondary" onClick={() => navigator.navigate(back)}>{locale === 'ru' ? '⬅ Назад' : '⬅ Артқа'}</button>
      {actions}
    </div>
    <h2 ref={heading} tabIndex={-1}><span aria-hidden="true">{icon} </span>{title}</h2>
    {children}
  </div>;
}
