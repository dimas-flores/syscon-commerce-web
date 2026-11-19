import { describe, expect, it } from 'vitest';
import type { Product } from '../types';
import { toCsv } from './csv';
import {
  INVENTORY_NOT_DEPLOYED,
  inventoryListError,
  movableUnits,
  movementRoute,
  stockBy,
  stockTotals,
  transferError,
} from './inventory';

const product = (id: string, patch: Partial<Product>): Product => ({
  id,
  sku: id,
  name: id,
  price: 10,
  stock: 1,
  imageUrl: null,
  category: null,
  brand: null,
  active: true,
  ...patch,
});
const products = [
  product('a', { stock: 3, price: 20, category: 'Redes' }),
  product('b', { stock: 0, price: 99, category: 'Redes' }),
  product('c', { stock: 2, price: 5 }),
];

describe('inventory figures', () => {
  it('totals units, sold out products and value at sale price', () => {
    expect(stockTotals(products)).toEqual({ products: 3, units: 5, outOfStock: 1, saleValue: 70 });
  });
  it('groups by category with a bucket for unassigned products', () => {
    expect(stockBy(products, 'category')).toEqual([
      { name: 'Redes', products: 2, units: 3, outOfStock: 1, saleValue: 60 },
      { name: 'Sin asignar', products: 1, units: 2, outOfStock: 0, saleValue: 10 },
    ]);
  });
  it('quotes CSV cells that contain separators or quotes', () => {
    expect(toCsv(['a', 'b'], [['x;y', 'di "hola"']])).toBe('a;b\r\n"x;y";"di ""hola"""');
  });
});

describe('stock by destination', () => {
  const row = {
    productId: 'p1',
    sku: 'CAM-1',
    name: 'Cámara IP',
    sale: 5,
    reserved: 2,
    available: 3,
    internalUse: 1,
    warranty: 0,
    demo: 2,
    total: 8,
  };

  it('moves out of sale only what orders have not reserved', () => {
    expect(movableUnits(row, 'SALE')).toBe(3);
    expect(movableUnits(row, 'DEMO')).toBe(2);
    expect(transferError(row, 'SALE', 'WARRANTY', '3', 'Cambio por garantía')).toBeNull();
    expect(transferError(row, 'SALE', 'WARRANTY', '4', 'Cambio por garantía')).toBe(
      'Solo puedes mover 3 de venta: 2 están reservadas por pedidos.',
    );
    expect(transferError({ ...row, available: 0, sale: 2 }, 'SALE', 'DEMO', '1', 'Muestra')).toBe(
      'No hay unidades libres en venta: las 2 restantes están reservadas por pedidos.',
    );
  });

  it('checks the destination, the quantity and the reason', () => {
    expect(transferError(undefined, 'SALE', 'DEMO', '1', 'Muestra')).toBe('Elige el producto.');
    expect(transferError(row, 'DEMO', 'DEMO', '1', 'Muestra')).toBe(
      'Elige un destino distinto del origen.',
    );
    expect(transferError(row, 'WARRANTY', 'SALE', '1', 'Reparada')).toBe(
      'No hay unidades en garantía.',
    );
    expect(transferError(row, 'DEMO', 'SALE', '1.5', 'Fin de la demo')).toBe(
      'La cantidad debe ser un número entero mayor que cero.',
    );
    expect(transferError(row, 'DEMO', 'SALE', '3', 'Fin de la demo')).toBe(
      'Solo hay 2 en demostración.',
    );
    expect(transferError(row, 'DEMO', 'SALE', '2', 'x')).toBe(
      'Indica el motivo de la transferencia.',
    );
  });

  it('describes where each movement went', () => {
    expect(movementRoute({ from: 'SALE', to: 'WARRANTY' })).toBe('Venta → Garantía');
    expect(movementRoute({ from: null, to: 'SALE' })).toBe('Entrada → Venta');
    expect(movementRoute({ from: 'SALE', to: null })).toBe('Venta → Salida');
  });
});

describe('inventory lists before the backend is deployed', () => {
  it('explains a missing route instead of showing the framework message', () => {
    const missing = Object.assign(
      new Error('The route api/admin/inventory/stock could not be found.'),
      {
        status: 404,
      },
    );
    expect((inventoryListError(missing) as Error).message).toBe(INVENTORY_NOT_DEPLOYED);
    const forbidden = Object.assign(new Error('Acceso restringido.'), { status: 403 });
    expect(inventoryListError(forbidden)).toBe(forbidden);
  });
});
