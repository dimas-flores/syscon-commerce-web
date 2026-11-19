import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

const faqs: { q: string; a: ReactNode }[] = [
  // Most asked first: delivery, payment and order status; invoices and support after.
  {
    q: '¿Cómo y en cuánto tiempo recibo mi producto?',
    a: 'El retiro en nuestra tienda de Juliaca es gratis y con cita previa. Preparamos tu pedido en cuanto se confirma el pago y un asesor te escribe por WhatsApp o correo para coordinar el día y la hora. Si prefieres envío a domicilio, consúltanos el costo y el plazo antes de pagar: un asesor te los confirma según tu dirección.',
  },
  {
    q: '¿Qué métodos de pago aceptan en la tienda virtual?',
    a: 'En línea con Mercado Pago (tarjeta y otros medios de la pasarela), o por transferencia: registras el pedido y un asesor te envía los datos de pago.',
  },
  {
    q: '¿Cómo consulto el estado de mi pedido?',
    a: (
      <>
        <strong>Con cuenta:</strong> inicia sesión y entra a «Mis pedidos». Verás el estado, el
        detalle y el pago de cada compra. <strong>Si compraste como invitado:</strong> desde el
        mismo equipo entra a «Mis pedidos», o usa el botón «Ver mi pedido» del correo de
        confirmación. Desde otro equipo, crea una contraseña con tu mismo correo en{' '}
        <Link to="/recuperar">¿Olvidaste tu contraseña?</Link> y luego entra a «Mis pedidos».
      </>
    ),
  },
  {
    q: '¿Los productos cuentan con garantía oficial de fábrica?',
    a: (
      <>
        Sí, según el fabricante de cada producto. Revisa las condiciones en{' '}
        <Link to="/informacion-de-compra">Información de compra</Link>.
      </>
    ),
  },
  {
    q: '¿Cómo puedo comprar y solicitar una factura con mi RUC?',
    a: 'Agrega los productos al carrito y continúa con tu compra; no necesitas cuenta. Al finalizar la compra elige boleta o factura, registra los datos y confirma el pedido. Luego podrás consultar el estado del pedido y del comprobante con el enlace que te enviamos por correo.',
  },
  {
    q: '¿Cómo solicito soporte técnico para la activación o instalación de mi producto?',
    a: 'Escríbenos por WhatsApp o con el formulario de esta página, indicando tu número de pedido.',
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
        <h2 id="contact-faq-title">Preguntas frecuentes</h2>
        <p>Respuestas rápidas a las consultas más comunes de nuestros clientes.</p>
      </div>
      <ul>
        {faqs.map((faq, index) => (
          <li key={faq.q} className={open === index ? 'is-open' : undefined}>
            <button
              type="button"
              aria-expanded={open === index}
              aria-controls={`faq-answer-${index}`}
              onClick={() => setOpen(open === index ? null : index)}
            >
              {faq.q}
            </button>
            {/* Always in the page so it can slide open; inert while closed, out of reach and unread. */}
            <div id={`faq-answer-${index}`} className="contact-faq-answer" inert={open !== index}>
              <div>
                <p>{faq.a}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
