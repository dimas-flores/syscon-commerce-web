import { useState } from 'react';
import { PageHeader } from '../../components/backoffice/PageHeader';
import { RecordForm } from '../../components/backoffice/RecordForm';
import { RecordList } from '../../components/backoffice/RecordList';
import { api } from '../../services/api';

const day = (date: string) => date.split('-').reverse().join('/');

export function WarrantiesAdmin() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <PageHeader title="Garantías" description="Busca por número de serie o cliente." />
      <RecordForm
        title="Registrar garantía"
        fields={[
          { name: 'serial', label: 'Número de serie' },
          { name: 'productName', label: 'Producto' },
          { name: 'customerName', label: 'Cliente' },
          { name: 'customerPhone', label: 'Celular', optional: true },
          { name: 'soldOn', label: 'Fecha de venta', type: 'date' },
          { name: 'months', label: 'Meses de garantía', type: 'number', initial: '12' },
        ]}
        save={async (v) => {
          await api.createWarranty(v);
          setVersion((n) => n + 1);
        }}
      />
      <RecordList
        title="Registradas"
        version={version}
        load={api.warranties}
        columns={[
          ['Serie', (w) => w.serial],
          ['Producto', (w) => w.productName],
          ['Cliente', (w) => [w.customerName, w.customerPhone].filter(Boolean).join(' · ')],
          ['Vence', (w) => day(w.endsOn)],
          [
            'Estado',
            (w) => (
              <span className={w.active ? 'bo-state' : 'bo-state is-alert'}>
                {w.active ? 'Vigente' : 'Vencida'}
              </span>
            ),
          ],
        ]}
      />
    </>
  );
}
