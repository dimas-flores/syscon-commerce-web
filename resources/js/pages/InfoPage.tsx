import { company } from '../components/layout/Header';
import { PageHero, PageSection } from '../components/layout/PageHero';
import '../../css/storefront.css';

type Block = { title: string; paragraphs: string[] };
type Info = { eyebrow: string; title: string; text: string; blocks: Block[] };

/** Footer pages. Legal texts. */
export const infoPages: Record<string, Info> = {
  'trabaja-con-nosotros': {
    eyebrow: 'Empresa',
    title: 'Trabaja con nosotros',
    text: 'Buscamos personas que disfruten la tecnología y la atención al cliente.',
    blocks: [
      {
        title: 'Áreas en las que trabajamos',
        paragraphs: [
          'Ventas y atención al cliente, soporte técnico, instalación de redes y cámaras de seguridad, almacén y despacho, y administración.',
        ],
      },
      {
        title: 'Cómo postular',
        paragraphs: [
          `Envía tu CV a ${company.email} con el asunto "Postulación" e indica el área que te interesa. Si tu perfil coincide con una vacante, te contactaremos.`,
        ],
      },
    ],
  },
  'terminos-y-condiciones': {
    eyebrow: 'Legal',
    title: 'Términos y condiciones',
    text: 'Condiciones para comprar en la tienda en línea de SYSCON.',
    blocks: [
      {
        title: 'Precios y disponibilidad',
        paragraphs: [
          'Los precios están en soles e incluyen IGV, salvo que se indique otra cosa. El precio y la disponibilidad se confirman al crear el pedido; un pedido sin pagar reserva los productos por el plazo que se indica en tu carrito y en tu pedido.',
        ],
      },
      {
        title: 'Pagos',
        paragraphs: [
          'Pagas en línea con Mercado Pago, o por transferencia coordinada con un asesor. Preparamos tu pedido cuando el pago se confirma.',
        ],
      },
      {
        title: 'Entregas',
        paragraphs: [
          'Retiro gratis en nuestra tienda de Juliaca, con cita previa: coordina el día y la hora con un asesor. El envío a domicilio se coordina aparte: consúltanos el costo y el plazo antes de pagar; un asesor te los confirma según tu dirección.',
        ],
      },
      {
        title: 'Comprobantes',
        paragraphs: [
          'Emitimos boleta o factura electrónica según los datos que indiques al comprar.',
        ],
      },
      {
        title: 'Garantías, cambios y reclamos',
        paragraphs: [
          'La garantía depende de cada producto y de su fabricante. Un asesor te confirma el plazo y la cobertura antes de comprar. Para reclamos o quejas puedes usar nuestro Libro de Reclamaciones.',
        ],
      },
    ],
  },
  privacidad: {
    eyebrow: 'Legal',
    title: 'Cómo cuidamos tu privacidad',
    text: 'Qué datos usamos, para qué y cómo puedes ejercer tus derechos.',
    blocks: [
      {
        title: 'Datos que usamos',
        paragraphs: [
          'Tu nombre, documento, correo, teléfono y dirección, y los datos de tus pedidos y comprobantes.',
        ],
      },
      {
        title: 'Para qué los usamos',
        paragraphs: [
          'Para atender tus compras, emitir comprobantes, coordinar entregas, darte soporte y responder tus reclamos. No vendemos tus datos.',
        ],
      },
      {
        title: 'Con quién los compartimos',
        paragraphs: [
          'Solo con quienes hacen posible tu compra: Mercado Pago para el pago en línea, SUNAT para los comprobantes electrónicos y el servicio de entrega.',
        ],
      },
      {
        title: 'Tus derechos',
        paragraphs: [
          `Puedes pedir acceder, corregir o eliminar tus datos, u oponerte a su uso, escribiendo a ${company.email}.`,
        ],
      },
    ],
  },
  accesibilidad: {
    eyebrow: 'Ayuda',
    title: 'Accesibilidad',
    text: 'Queremos que todas las personas puedan comprar en nuestra tienda.',
    blocks: [
      {
        title: 'Lo que hacemos',
        paragraphs: [
          'La tienda se puede usar con el teclado, funciona con lectores de pantalla, respeta la opción de reducir el movimiento de tu equipo y se adapta a celulares.',
        ],
      },
      {
        title: '¿Encontraste una barrera?',
        paragraphs: [
          `Escríbenos a ${company.email} contándonos qué página y qué problema encontraste. Lo revisaremos y te ayudaremos a completar tu compra.`,
        ],
      },
    ],
  },
};

export function InfoPage({ slug }: { slug: keyof typeof infoPages }) {
  const page = infoPages[slug];
  return (
    <>
      <PageHero title={page.title} text={page.text} />
      <PageSection>
        <div className="info-page">
          {page.blocks.map((block) => (
            <section key={block.title}>
              <h2>{block.title}</h2>
              {block.paragraphs.map((text) => (
                <p key={text}>{text}</p>
              ))}
            </section>
          ))}
        </div>
      </PageSection>
    </>
  );
}
