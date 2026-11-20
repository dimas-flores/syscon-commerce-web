import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { ArrowRightIcon, MailIcon } from '../icons';
import { company } from '../layout/Header';
import { isEmail } from '../../lib/validation';
import { api, ApiError } from '../../services/api';

type FieldKey = 'subject' | 'name' | 'phone' | 'email' | 'contact' | 'message';
/** Order of the fields on screen: focus goes to the first one that needs fixing. */
const fieldOrder: FieldKey[] = ['subject', 'name', 'phone', 'email', 'contact', 'message'];

const subjects = [
  'Ventas y cotizaciones',
  'Soporte técnico',
  'Seguimiento de pedido',
  'Facturación y cobranzas',
  'Otro',
];

/** Corporate quote message with the details the sales team needs for that kind of project. */
function projectMessage(project: string) {
  // Three different requests: a home or shop installation, a company project, a volume purchase.
  // Ficon does not publish speeds: ask where (for coverage) and, if no plan was chosen, which one.
  const fields = /fibra|internet/i.test(project)
    ? /\(.+\)/.test(project)
      ? ['Dirección o distrito (para revisar la cobertura):']
      : [
          'Dirección o distrito (para revisar la cobertura):',
          'Es para hogar o empresa:',
          'Plan de interés:',
        ]
    : /instalaci/i.test(project)
      ? ['Distrito o dirección:', 'Cantidad aproximada de cámaras:', 'Interior, exterior o ambos:']
      : /videovigilancia|camara|cámara/i.test(project)
        ? [
            'Rubro de la empresa:',
            'Cantidad aproximada de cámaras:',
            'Locales o vehículos a cubrir:',
          ]
        : ['Empresa y RUC:', 'Productos y cantidades:', 'Fecha en que lo necesitas:'];
  return [`Quisiera una cotización de ${project.slice(0, 200)}.`, ...fields].join('\n');
}

/** Sends the inquiry to the API, which stores it and notifies the company; mailto is only the fallback. */
export function ContactForm() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    order: params.get('pedido')?.slice(0, 100) ?? '',
    subject:
      params.has('producto') || params.has('proyecto') || params.has('busqueda')
        ? subjects[0]
        : params.has('pedido')
          ? subjects[2]
          : '',
    message: params.has('producto')
      ? `Quisiera consultar sobre ${params.get('producto')?.slice(0, 200)} (SKU: ${params.get('sku')?.slice(0, 100) ?? 'por consultar'}).`
      : params.has('proyecto')
        ? projectMessage(params.get('proyecto') ?? '')
        : params.has('busqueda')
          ? `Busco «${params.get('busqueda')?.slice(0, 120)}» y no lo encontré en el catálogo. ¿Me ayudan a conseguirlo?`
          : params.has('pedido')
            ? 'Quisiera consultar sobre el estado de mi pedido.'
            : '',
  });
  const [error, setError] = useState('');
  // One message under each field that needs fixing; `contact` is "phone or e-mail".
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Links such as "Cotizar para mi empresa" open the page on the prefilled form.
  // Keyed on the location so the header button also works when already on this page.
  const location = useLocation();
  useEffect(() => {
    if (location.hash === '#formulario')
      document.getElementById('formulario')?.scrollIntoView({ block: 'start' });
  }, [location.key, location.hash]);
  const set = (key: keyof typeof form) => (value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      const next = { ...current, [key]: undefined };
      if (key === 'phone' || key === 'email') next.contact = undefined;
      return next;
    });
  };
  const invalid = (key: FieldKey) => ({
    'aria-invalid': fieldErrors[key] ? true : undefined,
    'aria-describedby': fieldErrors[key] ? `contact-${key}-error` : undefined,
  });
  const fieldError = (key: FieldKey) =>
    fieldErrors[key] && (
      <small className="field-error" id={`contact-${key}-error`}>
        {fieldErrors[key]}
      </small>
    );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const email = form.email.trim();
    const phoneDigits = form.phone.replace(/\D/g, '');
    const found: Partial<Record<FieldKey, string>> = {};
    if (!form.subject) found.subject = 'Elige un motivo.';
    if (form.name.trim().length < 3) found.name = 'Escribe tu nombre (al menos 3 letras).';
    // One way to answer is enough: WhatsApp or e-mail, whichever the visitor uses.
    if (!email && !phoneDigits)
      found.contact = 'Déjanos tu celular o tu correo para poder responderte.';
    if (form.phone.trim() && phoneDigits.length < 6)
      found.phone = 'Revisa el celular: parece incompleto.';
    if (email && !isEmail(email)) found.email = 'Revisa el correo: parece incompleto.';
    if (form.message.trim().length < 10)
      found.message = 'Cuéntanos un poco más (al menos 10 caracteres).';
    setFieldErrors(found);
    const first = fieldOrder.find((key) => found[key]);
    if (first) {
      setError('');
      document.getElementById(`contact-${first === 'contact' ? 'phone' : first}`)?.focus();
      return;
    }
    setError('');
    setSending(true);
    try {
      await api.sendContact({
        name: form.name,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        subject: form.subject,
        orderReference: form.order || undefined,
        message: form.message,
      });
      setSent(true);
      return;
    } catch (caught) {
      // A 422 says what to fix (in Spanish); retrying the same data would only fail again.
      setError(
        caught instanceof ApiError && caught.status === 422
          ? caught.message
          : 'No pudimos enviar tu consulta. Reintenta, o escríbenos por WhatsApp o correo.',
      );
    } finally {
      setSending(false);
    }
  };

  const mailFallback = () => {
    const body = [
      `Nombre: ${form.name}`,
      `Correo: ${form.email}`,
      `Teléfono / WhatsApp: ${form.phone}`,
      ...(form.order ? [`N° de pedido o factura: ${form.order}`] : []),
      '',
      form.message,
    ].join('\n');
    window.location.href = `mailto:${company.email}?subject=${encodeURIComponent(
      `[Web] ${form.subject}`,
    )}&body=${encodeURIComponent(body)}`;
  };

  if (sent)
    return (
      <section id="formulario" className="contact-form" aria-labelledby="contact-form-title">
        <h2 id="contact-form-title">Recibimos tu consulta</h2>
        <p className="notice success" role="status">
          Gracias, {form.name.split(' ')[0]}. Te responderemos{' '}
          {[
            form.phone.trim() && `al ${form.phone.trim()}`,
            form.email.trim() && `a ${form.email.trim()}`,
          ]
            .filter(Boolean)
            .join(' o ')}
          . Si es urgente, escríbenos por WhatsApp.
        </p>
        <a className="flow-button" href={company.whatsappHref}>
          Escribir por WhatsApp
        </a>
      </section>
    );

  return (
    <section id="formulario" className="contact-form" aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">Envíanos tu consulta</h2>
      <p className="contact-form-lead">
        Completa tus datos y te responderemos por correo o WhatsApp.
      </p>
      {/* noValidate: every field shows its own message below it instead of the browser bubble. */}
      <form onSubmit={submit} noValidate>
        {/* Reason and name on one row: the form is as wide as the cards above it. */}
        <div className="contact-grid">
          <label>
            <span>
              Motivo <em>*</em>
            </span>
            <select
              id="contact-subject"
              required
              {...invalid('subject')}
              value={form.subject}
              onChange={(event) => set('subject')(event.target.value)}
            >
              <option value="" disabled>
                Elige un motivo
              </option>
              {subjects.map((subject) => (
                <option key={subject}>{subject}</option>
              ))}
            </select>
            {fieldError('subject')}
          </label>
          <label>
            <span>
              Nombre <em>*</em>
            </span>
            <input
              id="contact-name"
              required
              {...invalid('name')}
              minLength={3}
              maxLength={255}
              value={form.name}
              onChange={(event) => set('name')(event.target.value)}
              placeholder="Nombre y apellido"
              autoComplete="name"
            />
            {fieldError('name')}
          </label>
        </div>
        {/* Phone and e-mail side by side: either one is enough, as the note under them says. */}
        <div className="contact-grid">
          <label>
            <span>Celular o WhatsApp</span>
            <input
              id="contact-phone"
              {...invalid(fieldErrors.phone ? 'phone' : 'contact')}
              type="tel"
              inputMode="tel"
              minLength={6}
              maxLength={30}
              value={form.phone}
              onChange={(event) => set('phone')(event.target.value)}
              placeholder="9XX XXX XXX"
              autoComplete="tel"
            />
            {fieldError('phone')}
          </label>
          <label>
            <span>Correo</span>
            <input
              id="contact-email"
              {...invalid(fieldErrors.email ? 'email' : 'contact')}
              type="email"
              maxLength={255}
              value={form.email}
              onChange={(event) => set('email')(event.target.value)}
              placeholder="tucorreo@ejemplo.com"
              autoComplete="email"
            />
            {fieldError('email')}
          </label>
          {(form.order || /pedido|factura/i.test(form.subject)) && (
            <label>
              <span>
                N° de pedido o factura <small>(opcional)</small>
              </span>
              <input
                value={form.order}
                onChange={(event) => set('order')(event.target.value)}
                placeholder="Ej. 15A4E7FF"
              />
            </label>
          )}
        </div>
        {fieldErrors.contact ? (
          <p className="contact-form-hint field-error" id="contact-contact-error">
            {fieldErrors.contact}
          </p>
        ) : (
          <p className="contact-form-hint">
            Deja tu celular, tu correo o los dos: con uno basta para responderte.
          </p>
        )}
        <label>
          <span>
            Mensaje <em>*</em>
          </span>
          <textarea
            id="contact-message"
            {...invalid('message')}
            required
            minLength={10}
            maxLength={3000}
            rows={4}
            value={form.message}
            onChange={(event) => set('message')(event.target.value)}
            placeholder="Ej. Necesito 4 cámaras para mi tienda en Juliaca"
          />
          {fieldError('message')}
        </label>
        <div className="contact-submit">
          <button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar consulta'} <ArrowRightIcon size={16} />
          </button>
        </div>
        {/* Below the button: a message must not push the button the visitor is tapping. */}
        {error && (
          <p className="notice error" role="alert">
            {error}{' '}
            <button type="button" className="link-button" onClick={mailFallback}>
              <MailIcon size={13} /> Enviarlo desde tu correo
            </button>
          </p>
        )}
      </form>
    </section>
  );
}
