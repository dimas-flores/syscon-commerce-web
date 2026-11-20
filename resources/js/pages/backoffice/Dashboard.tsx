import { ExitControl } from '../../components/backoffice/ExitControl';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { PendingTask } from '../../components/backoffice/PendingTask';
import { ArrowRightIcon, BoltIcon, CardIcon, CartIcon, ReceiptIcon } from '../../components/icons';
import { can, displayName, permissions } from '../../lib/auth';
import { api } from '../../services/api';
import { useShop } from '../../state';

const today = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Greeting by the hour of the day in the browser's time zone. */
const greeting = (hour: number) =>
  hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

type Shortcut = { to: string; title: string; text: string; icon: ReactElement };

export function Dashboard() {
  const { user } = useShop();
  const now = new Date();
  const date = today.format(now);

  const shortcuts = [
    can(user, permissions.salesCreate) && {
      to: '/admin/venta-directa',
      title: 'Venta directa',
      text: 'Registra una venta en mostrador, revisa el cobro y su comprobante.',
      icon: <BoltIcon />,
    },
    can(user, permissions.invoicesSubmit) && {
      to: '/admin/facturacion',
      title: 'Comprobantes',
      text: 'Selecciona un pedido o consulta su documento. Revisa el resultado de emisión.',
      icon: <ReceiptIcon />,
    },
  ].filter((item): item is Shortcut => Boolean(item));

  return (
    <>
      <section className="bo-welcome" aria-labelledby="bo-welcome-title">
        <div>
          <p className="bo-welcome-date">{date.charAt(0).toUpperCase() + date.slice(1)}</p>
          <h1 id="bo-welcome-title">
            {greeting(now.getHours())}, {user ? displayName(user) : 'equipo'}
          </h1>
        </div>
      </section>

      {(shortcuts.length > 0 ||
        can(user, permissions.ordersManage) ||
        can(user, permissions.paymentsConfirm)) && (
        <section className="bo-daily-tasks" aria-labelledby="daily-tasks-title">
          <h2 className="bo-section-title" id="daily-tasks-title">
            Atención diaria
          </h2>
          <div className="bo-shortcuts">
            {can(user, permissions.ordersManage) && (
              <PendingTask
                title="Pedidos por preparar"
                to="/admin/pedidos?estado=PAID"
                description="Pedidos pagados que esperan pasar a preparación."
                icon={<CartIcon />}
                tone="blue"
                load={() => api.adminOrders({ status: 'PAID', page: 1 })}
              />
            )}
            {can(user, permissions.paymentsConfirm) && (
              <PendingTask
                title="Pagos pendientes"
                to="/admin/pagos?estado=PENDING"
                description="Consulta el estado de los pagos y verifica los abonos manuales."
                icon={<CardIcon />}
                tone="amber"
                load={() => api.adminPayments({ status: 'PENDING', page: 1 })}
              />
            )}
            {shortcuts.map((item) => (
              <Link key={item.to} to={item.to} className="bo-shortcut tone-violet">
                <span className="bo-shortcut-head">
                  <span className="bo-stat-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <strong>{item.title}</strong>
                </span>
                <span>{item.text}</span>
                <span className="bo-shortcut-go" aria-hidden="true">
                  Abrir <ArrowRightIcon size={14} />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {can(user, permissions.inventoryManage) && <ExitControl />}
    </>
  );
}
