import { useSyncExternalStore } from 'react';
import { publicProductCode } from './productPresentation';
import type { Product } from '../types';

/**
 * A quote list lets a business ask for volume pricing before paying. It lives only in this
 * browser and is sent as a prepared WhatsApp or email message: the API has no quote inbox yet.
 */
export type QuoteLine = { id: string; sku: string; name: string; price: number; quantity: number };

export const QUOTE_KEY = 'syscon.quote.v1';
/** Volume requests may exceed current stock, so the cap is a sanity limit, not availability. */
export const QUOTE_MAX_QUANTITY = 9999;
const CHANGE_EVENT = 'syscon:quote';

const clamp = (quantity: number) =>
  Math.min(QUOTE_MAX_QUANTITY, Math.max(0, Math.floor(Number.isFinite(quantity) ? quantity : 0)));

export function addToQuote(lines: QuoteLine[], product: Product, quantity = 1): QuoteLine[] {
  const units = clamp(quantity);
  if (!product.active || units < 1) return lines;
  const existing = lines.find((line) => line.id === product.id);
  if (existing)
    return lines.map((line) =>
      line.id === product.id ? { ...line, quantity: clamp(line.quantity + units) } : line,
    );
  return [
    ...lines,
    {
      id: product.id,
      sku: product.sku,
      name: product.name,
      price: Number(product.price),
      quantity: units,
    },
  ];
}

export function setQuoteQuantity(lines: QuoteLine[], id: string, quantity: number): QuoteLine[] {
  const units = clamp(quantity);
  return units < 1
    ? lines.filter((line) => line.id !== id)
    : lines.map((line) => (line.id === id ? { ...line, quantity: units } : line));
}

export const quoteUnits = (lines: QuoteLine[]) =>
  lines.reduce((total, line) => total + line.quantity, 0);

const reference = (amount: number) =>
  new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(amount);

/** Plain text a sales advisor can read in WhatsApp or email without opening the store. */
export function quoteMessage(lines: QuoteLine[], note = ''): string {
  const items = lines.map(
    (line) =>
      `• ${line.quantity} × ${line.name} (código ${publicProductCode(line)}) — ${line.price > 0 ? `referencia ${reference(line.price)} c/u` : 'precio por cotizar'}`,
  );
  return [
    'Hola, quisiera una cotización de estos productos:',
    '',
    ...items,
    '',
    `Total de unidades: ${quoteUnits(lines)}.`,
    'Quisiera confirmar el precio, la disponibilidad y el plazo de entrega de cada producto.',
    ...(note.trim() ? ['', `Comentario: ${note.trim()}`] : []),
  ].join('\n');
}

export const whatsappQuoteUrl = (whatsappHref: string, message: string) =>
  `${whatsappHref}?text=${encodeURIComponent(message)}`;

export const emailQuoteUrl = (email: string, message: string) =>
  `mailto:${email}?subject=${encodeURIComponent('Solicitud de cotización')}&body=${encodeURIComponent(message)}`;

export function readQuote(): QuoteLine[] {
  try {
    const value = JSON.parse(localStorage.getItem(QUOTE_KEY) ?? '[]');
    return Array.isArray(value)
      ? value.filter(
          (line): line is QuoteLine =>
            typeof line?.id === 'string' &&
            typeof line.name === 'string' &&
            typeof line.sku === 'string' &&
            Number.isFinite(line.price) &&
            Number.isInteger(line.quantity) &&
            line.quantity > 0,
        )
      : [];
  } catch {
    return [];
  }
}

let snapshot: QuoteLine[] | null = null;
const current = () => (snapshot ??= readQuote());

export function writeQuote(lines: QuoteLine[]) {
  snapshot = lines;
  try {
    localStorage.setItem(QUOTE_KEY, JSON.stringify(lines));
  } catch {
    // Private mode or blocked storage: the list still works for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key !== QUOTE_KEY) return;
    snapshot = null;
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', fromOtherTab);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', fromOtherTab);
  };
}

/** Shared quote list; every component using it re-renders when it changes in any tab. */
export function useQuote() {
  const lines = useSyncExternalStore(subscribe, current, () => []);
  return {
    lines,
    units: quoteUnits(lines),
    add: (product: Product, quantity = 1) => writeQuote(addToQuote(current(), product, quantity)),
    setQuantity: (id: string, quantity: number) =>
      writeQuote(setQuoteQuantity(current(), id, quantity)),
    clear: () => writeQuote([]),
  };
}
