import { useEffect, useState } from 'react';

interface Tab {
  id: string;
  label: string;
}

interface Props {
  label: string;
  tabs: Tab[];
  /** id of the element whose [data-filter] children are shown or hidden. */
  target: string;
  /** Optional live count, e.g. "{count} items". */
  countTarget?: string;
  countOne?: string;
  countOther?: string;
}

/** Topic and type filters on the Writing and AI pages. The list itself stays static HTML. */
export default function FilterTabs({ label, tabs, target, countTarget, countOne, countOther }: Props) {
  const [active, setActive] = useState('all');

  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>(`#${target} [data-filter]`);
    let visible = 0;
    items.forEach((item) => {
      const show = active === 'all' || item.dataset.filter === active;
      item.hidden = !show;
      if (show) visible += 1;
    });
    const counter = countTarget ? document.getElementById(countTarget) : null;
    if (counter && countOne && countOther) {
      counter.textContent = (visible === 1 ? countOne : countOther).replace('{count}', String(visible));
    }
  }, [active, target, countTarget, countOne, countOther]);

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={active === tab.id}
          onClick={() => {
            setActive(tab.id);
          }}
          className="h-11 rounded-pill border border-rule px-[18px] text-sm font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
