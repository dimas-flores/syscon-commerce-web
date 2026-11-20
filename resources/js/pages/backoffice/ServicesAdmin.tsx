import { useState } from 'react';
import { PageHeader } from '../../components/backoffice/PageHeader';
import { RecordForm } from '../../components/backoffice/RecordForm';
import { RecordList } from '../../components/backoffice/RecordList';
import { api } from '../../services/api';

const day = (date: string) => date.split('-').reverse().join('/');
const types: [string, string][] = [
  ['INSTALLATION', 'Instalación'],
  ['MAINTENANCE', 'Mantenimiento'],
  ['REPAIR', 'Reparación'],
];
const statuses: [string, string][] = [
  ['PENDING', 'Pendiente'],
  ['DONE', 'Hecho'],
  ['CANCELLED', 'Cancelado'],
];

export function ServicesAdmin() {
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  return (
    <>
      <PageHeader title="Instalaciones y servicio" description="Qué hacer, dónde y quién va." />
      <RecordForm
        title="Nueva orden"
        fields={[
          { name: 'type', label: 'Tipo', options: types, initial: 'INSTALLATION' },
          { name: 'customerName', label: 'Cliente' },
          { name: 'customerPhone', label: 'Celular', optional: true },
          { name: 'address', label: 'Dirección' },
          { name: 'technician', label: 'Técnico', optional: true },
          { name: 'scheduledOn', label: 'Fecha', type: 'date' },
          { name: 'notes', label: 'Detalle', optional: true },
        ]}
        save={async (v) => {
          await api.createService(v);
          setVersion((n) => n + 1);
        }}
      />
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <RecordList
        title="Órdenes"
        version={version}
        load={api.services}
        columns={[
          ['Fecha', (s) => day(s.scheduledOn)],
          ['Tipo', (s) => types.find(([value]) => value === s.type)?.[1]],
          ['Cliente', (s) => [s.customerName, s.customerPhone].filter(Boolean).join(' · ')],
          ['Dirección', (s) => [s.address, s.notes].filter(Boolean).join(' · ')],
          ['Técnico', (s) => s.technician ?? '—'],
          [
            'Estado',
            (s, reload) => (
              <select
                aria-label={`Estado de la orden de ${s.customerName}`}
                value={s.status}
                onChange={async (e) => {
                  setError('');
                  try {
                    await api.serviceStatus(s.id, e.target.value);
                    reload();
                  } catch (failure) {
                    setError((failure as Error).message);
                  }
                }}
              >
                {statuses.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ),
          ],
        ]}
      />
    </>
  );
}
