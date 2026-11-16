import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowRightIcon, MailIcon } from '../icons';
import { company } from '../layout/Header';
import { isEmail } from '../../lib/validation';
import { api, ApiError } from '../../services/api';

const subjects = [
  'Ventas y cotizaciones',
  'Soporte técnico',
  'Seguimiento de pedido',
  'Facturación y cobranzas',
  'Otro',
];

/** Corporate quote message with the details the sales team needs for that kind of project. */
function projectMessage(project: string) {
  const fields = /fibra|internet/i.test(project)
    ? ['Dirección o distrito:', 'Es para hogar o empresa:', 'Velocidad de interés:']
    : /videovigilancia|camara|cámara/i.test(project)
      ? ['Rubro de la empresa:', 'Cantidad aproximada de cámaras:', 'Locales o vehículos a cubrir:']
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
      params.has('producto') || params.has('proyecto')
        ? subjects[0]
        : params.has('pedido')
          ? subjects[2]
          : '',
    message: params.has('producto')
      ? `Quisiera consultar sobre ${params.get('producto')?.slice(0, 200)} (SKU: ${params.get('sku')?.slice(0, 100) ?? 'por consultar'}).`
      : params.has('proyecto')
        ? projectMessage(params.get('proyecto') ?? '')
        : params.has('pedido')
          ? 'Quisiera consultar sobre el estado de mi pedido.'
          : '',
  });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Links such as "Cotizar para mi empresa" open the page on the prefilled form.
  useEffect(() => {
    if (window.location.hash === '#formulario')
      document.getElementById('formulario')?.scrollIntoView({ block: 'start' });
  }, []);
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const email = form.email.trim();
    const phoneDigits = form.phone.replace(/\D/g, '');
    // One way to answer is enough: WhatsApp or e-mail, whichever the visitor uses.
    if (!email && !phoneDigits) {
      setError('Déjanos tu celular o tu correo para poder responderte.');
      return;
    }
    if (email && !isEmail(email)) {
      setError('Revisa el correo: parece incompleto.');
      return;
    }
    if (form.phone.trim() && phoneDigits.length < 6) {
      setError('Revisa el celular: parece incompleto.');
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
      <form onSubmit={submit}>
        <label>
          <span>
            Motivo <em>*</em>
          </span>
          <select
            required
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
        </label>
        <div className="contact-grid">
          <label>
            <span>
              Nombre <em>*</em>
            </span>
            <input
              required
              minLength={3}
              maxLength={255}
              value={form.name}
              onChange={(event) => set('name')(event.target.value)}
              placeholder="Nombre y apellido"
              autoComplete="name"
            />
          </label>
          <label>
            <span>Celular o WhatsApp</span>
            <input
              type="tel"
              inputMode="tel"
              minLength={6}
              maxLength={30}
              value={form.phone}
              onChange={(event) => set('phone')(event.target.value)}
              placeholder="9XX XXX XXX"
              autoComplete="tel"
            />
          </label>
          <label>
            <span>Correo</span>
            <input
              type="email"
              maxLength={255}
              value={form.email}
              onChange={(event) => set('email')(event.target.value)}
              placeholder="tucorreo@ejemplo.com"
              autoComplete="email"
            />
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
        <p className="contact-form-hint">
          Deja tu celular, tu correo o los dos: con uno basta para responderte.
        </p>
        <label>
          <span>
            Mensaje <em>*</em>
          </span>
          <textarea
            required
            minLength={10}
            maxLength={3000}
            rows={4}
            value={form.message}
            onChange={(event) => set('message')(event.target.value)}
            placeholder="Ej. Necesito 4 cámaras para mi tienda en Juliaca"
          />
        </label>
        <div className="contact-submit">
          <button type="submit" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar y recibir respuesta'} <ArrowRightIcon size={16} />
          </button>
          <span>
            <MailIcon size={13} /> También puedes{' '}
            <button type="button" className="link-button" onClick={mailFallback}>
              escribirnos desde tu correo
            </button>
            .
          </span>
        </div>
        {/* Below the button: a message must not push the button the visitor is tapping. */}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
