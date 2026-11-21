import React, { useState } from 'react';
import { confirmSignUp, signIn, signUp } from 'aws-amplify/auth';
import { ActiveScreen } from '../types';

interface AuthModalsProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (initialScreen?: ActiveScreen) => void;
}

type AuthMode = 'signIn' | 'signUp';

const getFriendlyErrorMessage = (error: unknown): string => {
  const errorName = error instanceof Error ? error.name : '';

  switch (errorName) {
    case 'UsernameExistsException':
      return 'Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.';
    case 'NotAuthorizedException':
      return 'El correo o la contraseña no son correctos. Revisa tus datos e inténtalo de nuevo.';
    case 'UserNotFoundException':
      return 'No encontramos una cuenta con este correo. Revisa el dato o crea una cuenta.';
    case 'CodeMismatchException':
    case 'ExpiredCodeException':
      return 'El código ingresado no es válido o ya venció. Revisa el correo e inténtalo otra vez.';
    case 'InvalidPasswordException':
      return 'La contraseña no cumple los requisitos de seguridad. Prueba con una más segura.';
    case 'LimitExceededException':
      return 'Se hicieron demasiados intentos. Espera un momento antes de volver a intentarlo.';
    default:
      return 'No pudimos completar la solicitud. Verifica tu conexión e inténtalo de nuevo.';
  }
};

export const AuthModals: React.FC<AuthModalsProps> = ({
  isOpen,
  onClose,
  onAuthenticated
}) => {
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('Agricultor');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [isNewRegistration, setIsNewRegistration] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState('');
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setNoticeMessage('');
    if (!needsConfirmation && mode === 'signUp' && !/^9\d{8}$/.test(phoneNumber)) {
      setErrorMessage('Ingresa un número de celular válido de 9 dígitos que empiece con 9.');
      return;
    }
    setIsLoading(true);

    try {
      if (needsConfirmation) {
        await confirmSignUp({
          username: email.trim(),
          confirmationCode: confirmationCode.trim()
        });
        setNeedsConfirmation(false);
        setConfirmationCode('');
        setMode('signIn');
        setNoticeMessage('Correo confirmado. Ya puedes ingresar a tu cuenta.');
        return;
      }

      if (mode === 'signUp') {
        const result = await signUp({
          username: email.trim(),
          password,
          options: {
            userAttributes: {
              email: email.trim(),
              name: fullName.trim(),
              phone_number: '+51' + phoneNumber,
              'custom:role': role
            }
          }
        });
        setIsNewRegistration(true);

        if (result.nextStep.signUpStep === 'CONFIRM_SIGN_UP') {
          setNeedsConfirmation(true);
          setNoticeMessage('Te enviamos un código de confirmación a tu correo.');
        } else {
          setMode('signIn');
          setNoticeMessage('Tu cuenta fue creada. Ya puedes ingresar.');
        }
        return;
      }

      const result = await signIn({
        username: email.trim(),
        password
      });

      if (result.isSignedIn) {
        onAuthenticated(isNewRegistration ? 'catalog' : undefined);
        onClose();
        return;
      }

      if (result.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        setNeedsConfirmation(true);
        setNoticeMessage('Confirma tu correo con el código que te enviamos.');
      } else {
        setErrorMessage(
          'Tu cuenta necesita una verificación adicional. Sigue las instrucciones enviadas por Cognito.'
        );
      }
    } catch (error: unknown) {
      setErrorMessage(getFriendlyErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setNeedsConfirmation(false);
    setConfirmationCode('');
    setErrorMessage('');
    setNoticeMessage('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2b322c]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-sm border border-[#dde5db] shadow-2xl overflow-hidden relative">
        <div className="p-4 border-b border-[#dde5db] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#28852e]/10 flex items-center justify-center text-[#006b17]">
              <span className="material-symbols-outlined text-[18px]">spa</span>
            </div>
            <span className="font-bold text-base text-[#006b17]">Alerta Agro</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-[#e8f0e6] flex items-center justify-center text-[#6f7a6b]"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="p-4 pb-0">
          <div className="w-full h-36 rounded-2xl overflow-hidden shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&auto=format&fit=crop&q=80"
              alt="Campos de cultivo peruanos al amanecer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5">
          <div>
            <h2 className="text-xl font-extrabold text-[#161d17]">
              {needsConfirmation
                ? 'Confirma tu correo'
                : mode === 'signUp'
                  ? 'Crea tu cuenta'
                  : 'Ingresa a tu cuenta'}
            </h2>
            <p className="text-sm text-[#6f7a6b] mt-1">
              {needsConfirmation
                ? `Escribe el código que enviamos a ${email}.`
                : mode === 'signUp'
                  ? 'Recibe alertas y consulta los precios agrícolas.'
                  : 'Consulta tus productos y alertas guardadas.'}
            </p>
          </div>

          {!needsConfirmation && mode === 'signUp' && (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-full-name" className="text-sm font-semibold text-[#1e6b24]">
                  Nombre completo
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Ej. Juan Pérez Quispe"
                  className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-role" className="text-sm font-semibold text-[#1e6b24]">
                  Soy...
                </label>
                <select
                  id="auth-role"
                  required
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
                >
                  <option value="Agricultor">Agricultor</option>
                  <option value="Comprador">Comprador</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-phone" className="text-sm font-semibold text-[#1e6b24]">
                  Número de celular (9 dígitos)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={9}
                  required
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="987654321"
                  className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
                />
              </div>
            </>
          )}

          {!needsConfirmation && (
            <>
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-email" className="text-sm font-semibold text-[#1e6b24]">
                  Correo electrónico
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-password" className="text-sm font-semibold text-[#1e6b24]">
                  Contraseña
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
                />
              </div>
            </>
          )}

          {needsConfirmation && (
            <div className="flex flex-col gap-1">
              <label htmlFor="auth-confirmation-code" className="text-sm font-semibold text-[#1e6b24]">
                Código de confirmación
              </label>
              <input
                id="auth-confirmation-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={confirmationCode}
                onChange={(event) => setConfirmationCode(event.target.value)}
                placeholder="Escribe el código recibido"
                className="w-full h-12 px-3 rounded-xl border border-[#dde5db] bg-white text-base text-[#161d17] focus:outline-none focus:border-[#006b17]"
              />
            </div>
          )}

          {noticeMessage && (
            <p role="status" className="text-sm text-[#1e6b24] bg-[#f4fcf2] border border-[#dde5db] rounded-xl p-3">
              {noticeMessage}
            </p>
          )}

          {errorMessage && (
            <p role="alert" className="text-sm text-[#b61321] bg-[#fff5f5] border border-[#ffdad6] rounded-xl p-3">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-base shadow-md active:scale-[0.98] transition-all disabled:opacity-60"
          >
            {isLoading
              ? 'Conectando con AWS...'
              : needsConfirmation
                ? 'Confirmar correo'
                : mode === 'signUp'
                  ? 'Crear cuenta'
                  : 'Ingresar'}
          </button>

          {!needsConfirmation && (
            <p className="text-center text-sm text-[#3f4a3c]">
              {mode === 'signUp' ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'}{' '}
              <button
                type="button"
                onClick={() => handleModeChange(mode === 'signUp' ? 'signIn' : 'signUp')}
                className="text-[#006b17] font-bold hover:underline"
              >
                {mode === 'signUp' ? 'Ingresar' : 'Crear cuenta'}
              </button>
            </p>
          )}

          {needsConfirmation && (
            <button
              type="button"
              onClick={() => handleModeChange('signIn')}
              className="text-sm text-[#006b17] font-bold hover:underline"
            >
              Volver a ingresar
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
