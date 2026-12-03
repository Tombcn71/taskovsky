import { Icon, Wordmark } from './icons';
import type { HomeStrings } from '../home-i18n';
import { HOME_ICONS } from './home-icons';

const PROGRESS = [
  { name: 'Website', value: 78 },
  { name: 'CRM', value: 56 },
  { name: 'Mobile app', value: 34 },
];

/** Voorbeeld van de app (licht thema) uit het brandbook. */
export default function HomeMock({ m }: { m: HomeStrings['mock'] }) {
  return (
    <div className="hm-mock" aria-hidden="true">
      <aside className="hm-mock-side">
        <Wordmark size="sm" />
        <ul>
          {m.nav.map((n, i) => (
            <li key={n} className={i === 0 ? 'active' : i === m.nav.length - 1 ? 'ai' : ''}>
              <Icon d={HOME_ICONS.nav[i]} size={16} />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </aside>
      <div className="hm-mock-main">
        <h3>{m.title}</h3>
        <div className="hm-mock-tabs">
          <span className="active">Kurek</span>
          <span>Podatnik</span>
          <span>Kropka</span>
        </div>
        <div className="hm-mock-stats">
          <div>
            <small>{m.tasks}</small>
            <strong>24</strong>
          </div>
          <div>
            <small>{m.tickets}</small>
            <strong>8</strong>
          </div>
          <div>
            <small>{m.projects}</small>
            <strong>3</strong>
          </div>
        </div>
        <div className="hm-mock-progress">
          <h4>{m.progress}</h4>
          {PROGRESS.map((p) => (
            <div key={p.name} className="hm-bar">
              <span>{p.name}</span>
              <progress max={100} value={p.value} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
