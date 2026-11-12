import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { KeyIcon, ListCheckIcon, LockIcon, MailIcon, ShieldIcon } from '../components/icons';
import { api } from '../services/api';
import { ErrorBox } from '../ui';

/** `/restablecer?email=…&token=…`: the page the e-mailed link opens to choose a new password. */
export function ResetPassword() {
  const [params] = useSearchParams();
  const email = params.get('email') ?? '';
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const validLink = Boolean(email && token);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (password.length < 12) return setError('La contraseña debe tener al menos 12 caracteres.');
    if (password !== confirmation) return setError('Las contraseñas no coinciden.');
    setBusy(true);
    try {
      await api.resetPassword({
        email,
        token,
        newPassword: password,
        newPassword_confirmation: confirmation,
      });
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Elige una contraseña nueva"
      text="Usa al menos 12 caracteres. Al guardarla se cierran tus otras sesiones."
      features={[
        { icon: <LockIcon size={16} />, text: 'Mínimo 12 caracteres.' },
        { icon: <ShieldIcon size={16} />, text: 'El enlace sirve una sola vez.' },
        { icon: <ListCheckIcon size={16} />, text: 'Tus pedidos e historial se conservan.' },
        { icon: <MailIcon size={16} />, text: 'Si venció, pide otro desde “Olvidé mi contraseña”.' },
      ]}
    >
      <div className="auth-step">
        <span className="auth-step-icon">
          <KeyIcon size={18} />
        </span>
        <div>
          <p className="auth-step-label">NUEVA CONTRASEÑA</p>
          <h2>Cambia tu contraseña</h2>
        </div>
      </div>
      {done ? (
        <>
          <p className="auth-lead" role="status">
            Listo, tu contraseña se actualizó. Ya puedes iniciar sesión con la nueva.
          </p>
          <Link className="auth-submit" to="/ingresar">
            Iniciar sesión
          </Link>
        </>
      ) : !validLink ? (
        <>
          <p className="auth-lead">Este enlace está incompleto. Pide uno nuevo.</p>
          <Link className="auth-submit" to="/recuperar">
            Pedir un enlace nuevo
          </Link>
        </>
      ) : (
        <form onSubmit={submit} className="signup-form">
          {error && <ErrorBox message={error} />}
          <input type="text" name="username" value={email} autoComplete="username" readOnly hidden />
          <label className="signup-field">
            <span>Contraseña nueva</span>
            <input
              type="password"
              name="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              autoFocus
              required
            />
          </label>
          <label className="signup-field">
            <span>Repite la contraseña</span>
            <input
              type="password"
              name="confirm-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              required
            />
          </label>
          <button className="auth-submit" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar contraseña'}
          </button>
          <p className="auth-switch">
            ¿El enlace venció? <Link to="/recuperar">Pide otro</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
