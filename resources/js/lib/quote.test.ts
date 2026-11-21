import { describe, expect, it } from 'vitest';
import type { Product } from '../types';
import {
  QUOTE_MAX_QUANTITY,
  addToQuote,
  emailQuoteUrl,
  quoteMessage,
  quoteUnits,
  setQuoteQuantity,
  whatsappQuoteUrl,
} from './quote';

const product = (id: string, patch: Partial<Product> = {}): Product => ({
  id,
  sku: `DEMO-${id}`,
  name: `Producto ${id}`,
  price: 100,
  stock: 2,
  imageUrl: null,
  category: 'Redes',
  brand: null,
  active: true,
  ...patch,
});

describe('quote list', () => {
  it('adds a product once and sums repeated additions', () => {
    const once = addToQuote([], product('a'), 3);
    expect(once).toEqual([{ id: 'a', sku: 'DEMO-a', name: 'Producto a', price: 100, quantity: 3 }]);
    expect(addToQuote(once, product('a'), 2)[0].quantity).toBe(5);
    expect(quoteUnits(addToQuote(once, product('b')))).toBe(4);
  });
  it('accepts volume above current stock but keeps a sanity cap', () => {
    expect(addToQuote([], product('a', { stock: 2 }), 50)[0].quantity).toBe(50);
    expect(addToQuote([], product('a'), 99999)[0].quantity).toBe(QUOTE_MAX_QUANTITY);
  });
  it('ignores unpublished products and non-positive quantities', () => {
    expect(addToQuote([], product('a', { active: false }))).toEqual([]);
    expect(addToQuote([], product('a'), 0)).toEqual([]);
    expect(addToQuote([], product('a'), Number.NaN)).toEqual([]);
  });
  it('asks for a price when a supplier product has no published price', () => {
    const lines = addToQuote([], product('a', { price: 0, stock: 0, onOrder: true }));
    expect(quoteMessage(lines)).toContain('precio por cotizar');
    expect(quoteMessage(lines)).not.toContain('S/ 0.00');
  });
  it('removes a line when its quantity reaches zero', () => {
    const lines = addToQuote(addToQuote([], product('a')), product('b'));
    expect(setQuoteQuantity(lines, 'a', 0).map((line) => line.id)).toEqual(['b']);
    expect(setQuoteQuantity(lines, 'b', 7).find((line) => line.id === 'b')?.quantity).toBe(7);
  });
});

describe('quote message', () => {
  const lines = addToQuote(
    addToQuote([], product('SW-024', { name: 'Switch 24 puertos', price: 1290 }), 10),
    product('CB-305', { name: 'Cable UTP Cat6', price: 389 }),
    4,
  );

  it('lists quantity, public code and reference price for each product', () => {
    const text = quoteMessage(lines);
    expect(text).toContain('10 × Switch 24 puertos (código SW-024)');
    expect(text).toContain('4 × Cable UTP Cat6 (código CB-305)');
    expect(text).not.toContain('DEMO-');
    expect(text).toContain('Total de unidades: 14.');
  });
  it('adds the comment only when there is one', () => {
    expect(quoteMessage(lines, '   ')).not.toContain('Comentario');
    expect(quoteMessage(lines, 'Entrega en Juliaca')).toContain('Comentario: Entrega en Juliaca');
  });
  it('encodes the message for WhatsApp and email links', () => {
    expect(whatsappQuoteUrl('https://wa.me/51987654321', 'a & b')).toBe(
      'https://wa.me/51987654321?text=a%20%26%20b',
    );
    expect(emailQuoteUrl('ventas@example.com', 'línea 1\nlínea 2')).toBe(
      'mailto:ventas@example.com?subject=Solicitud%20de%20cotizaci%C3%B3n&body=l%C3%ADnea%201%0Al%C3%ADnea%202',
    );
  });
});
