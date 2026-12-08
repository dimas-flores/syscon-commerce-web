import type { DestinationStock, Product, StockDestination, StockMovement } from '../types';

/**
 * Product.stock is what can be bought: the sale stock minus what pending orders reserve. Units in
 * internal use, warranty or demonstration are counted apart (DestinationStock) and never sold.
 */
export type StockSummary = {
  name: string;
  products: number;
  units: number;
  outOfStock: number;
  /** Units × current sale price; not a cost valuation. */
  saleValue: number;
};

export function stockTotals(products: Product[]): Omit<StockSummary, 'name'> {
  return products.reduce(
    (total, product) => ({
      products: total.products + 1,
      units: total.units + Math.max(0, product.stock),
      outOfStock: total.outOfStock + (product.stock < 1 ? 1 : 0),
      saleValue: total.saleValue + Math.max(0, product.stock) * Number(product.price),
    }),
    { products: 0, units: 0, outOfStock: 0, saleValue: 0 },
  );
}

export function stockBy(products: Product[], key: 'category' | 'brand'): StockSummary[] {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const name = product[key] ?? 'Sin asignar';
    groups.set(name, [...(groups.get(name) ?? []), product]);
  }
  return [...groups]
    .map(([name, items]) => ({ name, ...stockTotals(items) }))
    .sort((a, b) => b.saleValue - a.saleValue || a.name.localeCompare(b.name, 'es'));
}

export const DESTINATIONS: StockDestination[] = ['SALE', 'INTERNAL_USE', 'WARRANTY', 'DEMO'];

export const destinationLabel: Record<StockDestination, string> = {
  SALE: 'Venta',
  INTERNAL_USE: 'Uso interno',
  WARRANTY: 'Garantía',
  DEMO: 'Demostración',
};

export const movementLabel: Record<StockMovement['kind'], string> = {
  ENTRY: 'Entrada',
  TRANSFER: 'Transferencia',
  SALE: 'Venta',
  ADJUSTMENT: 'Ajuste',
};

/** Units that can leave a destination: from sale only what is not reserved by orders. */
export function movableUnits(row: DestinationStock, from: StockDestination): number {
  return {
    SALE: row.available,
    INTERNAL_USE: row.internalUse,
    WARRANTY: row.warranty,
    DEMO: row.demo,
  }[from];
}

export function transferError(
  row: DestinationStock | undefined,
  from: StockDestination,
  to: StockDestination,
  quantity: string,
  reason: string,
): string | null {
  if (!row) return 'Elige el producto.';
  if (from === to) return 'Elige un destino distinto del origen.';
  if (!/^\d+$/.test(quantity.trim()) || Number(quantity) < 1)
    return 'La cantidad debe ser un número entero mayor que cero.';
  const movable = movableUnits(row, from);
  if (Number(quantity) > movable) {
    const where = destinationLabel[from].toLowerCase();
    if (from === 'SALE' && row.reserved > 0)
      return movable > 0
        ? `Solo puedes mover ${movable} de venta: ${row.reserved} están reservadas por pedidos.`
        : `No hay unidades libres en venta: las ${row.reserved} restantes están reservadas por pedidos.`;
    return movable > 0 ? `Solo hay ${movable} en ${where}.` : `No hay unidades en ${where}.`;
  }
  if (reason.trim().length < 3) return 'Indica el motivo de la transferencia.';
  return null;
}

/** «Venta → Garantía», «Entrada → Venta», «Venta → Salida». */
export function movementRoute(movement: Pick<StockMovement, 'from' | 'to'>): string {
  const from = movement.from ? destinationLabel[movement.from] : 'Entrada';
  const to = movement.to ? destinationLabel[movement.to] : 'Salida';
  return `${from} → ${to}`;
}

export const INVENTORY_NOT_DEPLOYED =
  'El servidor todavía no tiene el stock por destino: falta desplegar el backend con su migración.';

/**
 * The stock and movement lists only 404 when the platform has no such route yet (web deployed
 * before the backend): say that plainly instead of the framework's English message.
 */
export function inventoryListError(error: unknown): unknown {
  return error instanceof Error && (error as Error & { status?: number }).status === 404
    ? Object.assign(new Error(INVENTORY_NOT_DEPLOYED), { status: 404 })
    : error;
}
