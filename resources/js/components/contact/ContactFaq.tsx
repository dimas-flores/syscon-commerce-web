import { useEffect, useState } from 'react';

const faqs = [
  {
    q: '¿Cómo puedo comprar y solicitar una factura con mi RUC?',
    a: 'Agrega los productos al carrito y continúa con tu compra; no necesitas cuenta. Al finalizar la compra elige boleta o factura, registra los datos y confirma el pedido. Luego podrás consultar el estado del pedido y del comprobante con el enlace que te enviamos por correo.',
  },
  {
    q: '¿Qué métodos de pago aceptan en la tienda virtual?',
    a: 'En línea con Mercado Pago (tarjeta y otros medios de la pasarela), o por transferencia: registras el pedido y un asesor te envía los datos de pago.',
  },
  {
    q: '¿Cómo y en cuánto tiempo recibo mi producto?',
    a: 'Preparamos tu pedido en cuanto se confirma el pago y un asesor te escribe para coordinar el retiro en tienda, con cita previa, o el envío. El plazo de entrega te lo confirma en ese momento.',
  },
  {
    q: '¿Cómo solicito soporte técnico para la activación o instalación de mi producto?',
    a: 'Escríbenos por WhatsApp o con el formulario de esta página, indicando tu número de pedido.',
  },
  {
    q: '¿Cómo consulto el estado de mi pedido?',
    a: 'Ingresa a Mi cuenta > Mis pedidos: verás el estado, el detalle y el pago de cada compra.',
  },
  {
    q: '¿Los productos cuentan con garantía oficial de fábrica?',
    a: 'Sí, según el fabricante de cada producto. Revisa las condiciones en Información de compra.',
  },
];

export function ContactFaq() {
  const [open, setOpen] = useState<number | null>(null);
  // "Preguntas" in the account menu opens the contact page right on this section.
  useEffect(() => {
    if (window.location.hash === '#preguntas')
      document.getElementById('preguntas')?.scrollIntoView({ block: 'start' });
  }, []);
  return (
    <section id="preguntas" className="contact-faq" aria-labelledby="contact-faq-title">
      <div className="contact-center">
        <h2 id="contact-faq-title">Preguntas Frecuentes</h2>
        <p>Respuestas rápidas a las consultas más comunes de nuestros clientes.</p>
      </div>
      <ul>
        {faqs.map((faq, index) => (
          <li key={faq.q} className={open === index ? 'is-open' : undefined}>
            <button
              type="button"
              aria-expanded={open === index}
              onClick={() => setOpen(open === index ? null : index)}
            >
              {index + 1}. {faq.q}
            </button>
            {open === index && <p>{faq.a}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
