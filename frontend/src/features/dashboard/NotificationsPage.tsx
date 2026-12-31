import { useApp } from '../../app/state';
import { Button, Head, Title } from '../../components/ui';
import { date, day } from '../../lib/model';
import { Alerts } from './Alerts';

export function NotificationsPage() {
  const { unread, markRead } = useApp();
  return (
    <>
      <Title name="Notifikasi" hint={unread + ' pemberitahuan belum dibaca · ' + date(day())}>
        <Button icon="settings" to="settings">
          Preferensi
        </Button>
      </Title>
      <section className="panel">
        <Head title="Hari ini">
          {unread > 0 && (
            <button className="link" onClick={markRead}>
              Tandai semua dibaca
            </button>
          )}
        </Head>
        <Alerts />
      </section>
    </>
  );
}
