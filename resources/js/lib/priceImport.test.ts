import { describe, expect, it } from 'vitest';
import { toCostRows } from './priceImport';

describe('cost list', () => {
  it('accepts accented headers, comma decimals and optional columns', () => {
    expect(
      toCostRows([
        ['Código', 'Costo', 'Descripción'],
        ['A1', 'S/ 140,5', 'Cámara'],
        ['', ''],
        ['SIN-COSTO', ''],
        ['B2', '1,234.50', ''],
      ]),
    ).toEqual([
      { sku: 'A1', cost: '140.50', description: 'Cámara' },
      { sku: 'B2', cost: '1234.50' },
    ]);
  });
  it('points at the wrong row', () => {
    expect(() =>
      toCostRows([
        ['sku', 'costo'],
        ['A1', 'gratis'],
      ]),
    ).toThrow('Fila 2');
    expect(() =>
      toCostRows([
        ['sku', 'costo'],
        ['A1', '1'],
        ['a1', '2'],
      ]),
    ).toThrow('repetido');
    expect(() => toCostRows([['nombre'], ['x']])).toThrow('sku y costo');
  });
});
