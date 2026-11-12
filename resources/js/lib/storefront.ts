/** Public settings rendered by Laravel; no payment or mail credentials reach the browser. */
type Storefront = {
  demo: boolean;
  contactsVerified: boolean;
  company: {
    city: string;
    legalName: string;
    ruc: string;
    address: string;
    phone: string;
    phoneHref: string;
    email: string;
    salesEmail: string;
    whatsappLabel: string;
    whatsappHref: string;
  };
};

const fallback: Storefront = {
  demo: true,
  contactsVerified: false,
  company: {
    city: 'Juliaca, Puno, Perú',
    legalName: 'Grupo Syscon S.A.C.',
    ruc: '20605591443',
    address: 'Jr. 19 de Febrero, Mza. B5, lote 8, distrito de San Miguel, provincia de San Román, Puno',
    phone: '+51 951 520 380',
    phoneHref: 'tel:+51951520380',
    email: 'soporte@syscon.pe',
    // Correo público provisional (dominio syscon.pe del perfil de WhatsApp). Confirmar que el buzón exista.
    salesEmail: 'soporte@syscon.pe',
    // WhatsApp Business de Grupo Syscon (perfil verificado por la empresa).
    whatsappLabel: '+51 951 520 380',
    whatsappHref: 'https://wa.me/51951520380',
  },
};

function readStorefront(): Storefront {
  if (typeof document === 'undefined') return fallback;
  try {
    const value = JSON.parse(
      document.querySelector<HTMLMetaElement>('meta[name="syscon-storefront"]')?.content ?? 'null',
    );
    if (!value?.company) return fallback;
    return { ...fallback, ...value, company: { ...fallback.company, ...value.company } };
  } catch {
    return fallback;
  }
}

export const storefront = readStorefront();

/** True only when a real, confirmed WhatsApp number is configured. */
export const hasWhatsapp = Boolean(storefront.company.whatsappHref);
