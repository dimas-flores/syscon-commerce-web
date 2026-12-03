import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { api } from '../services/api';
import { ErrorBox } from '../ui';
import { company } from '../components/layout/Header';
import {
  KeyIcon,
  ListCheckIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  ShieldIcon,
} from '../components/icons';

const recoveryMail = `mailto:${company.email}?subject=${encodeURIComponent(
  'Recuperar acceso a mi cuenta SYSCON',
)}`;

/** `/recuperar`: asks for the e-mail and sends a single-use link to choose a new password. */
export function Recover() {
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.forgotPassword(email.trim());
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Recupera tu acceso"
      text="Te enviamos un enlace a tu correo para elegir una contraseña nueva."
      features={[
        { icon: <MailIcon size={16} />, text: 'El enlace llega a tu correo y vale 60 minutos.' },
        { icon: <ShieldIcon size={16} />, text: 'Sirve una sola vez; al usarlo se cierran tus otras sesiones.' },
        { icon: <ListCheckIcon size={16} />, text: 'Tus pedidos e historial se conservan intactos.' },
        { icon: <LockIcon size={16} />, text: 'No compartas tu contraseña con otras personas.' },
      ]}
      footnote="Si no recibes el correo, revisa spam o escríbenos."
    >
      <div className="auth-step">
        <span className="auth-step-icon">
          <KeyIcon size={18} />
        </span>
        <div>
          <p className="auth-step-label">PASO 01 / CORREO</p>
          <h2>¿Olvidaste tu contraseña?</h2>
        </div>
      </div>
      {sent ? (
        <>
          <p className="auth-lead" role="status">
            Si <strong>{email}</strong> tiene una cuenta, te enviamos un enlace para elegir una
            contraseña nueva. Revisa tu bandeja y la carpeta de spam; el enlace vale 60 minutos.
          </p>
          <div className="auth-fields">
            <a className="auth-secondary" href={recoveryMail}>
              <MailIcon size={16} /> No me llegó: escribir a soporte
            </a>
            <a className="auth-secondary" href={company.phoneHref}>
              <PhoneIcon size={16} /> Llamar al {company.phone}
            </a>
          </div>
        </>
      ) : (
        <form onSubmit={submit} className="signup-form">
          <p className="auth-lead">
            Escribe el correo de tu cuenta y te enviaremos un enlace para cambiar tu contraseña.
          </p>
          {error && <ErrorBox message={error} />}
          <label className="signup-field">
            <span>Correo electrónico</span>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              autoFocus
              required
            />
          </label>
          <button className="auth-submit" disabled={busy}>
            {busy ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        ¿Recordaste tu contraseña?{' '}
        <Link to="/ingresar" state={location.state}>
          Iniciar sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
