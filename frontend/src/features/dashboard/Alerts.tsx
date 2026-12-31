import { useApp } from '../../app/state';
import { Icon } from '../../components/ui';

export function Alerts() {
  const { alerts, markRead } = useApp();
  return (
    <div className="alerts">
      {alerts.map((a) => (
        <a key={a.page} href={'#' + a.page} onClick={markRead}>
          <span className={a.tone}>
            <Icon name={a.icon} />
          </span>
          <div>
            <strong>{a.title}</strong>
            <small>{a.hint}</small>
          </div>
          <Icon name="chevron_right" size={16} />
        </a>
      ))}
      {!alerts.length && <p className="empty">Tidak ada stok yang perlu ditinjau</p>}
    </div>
  );
}
