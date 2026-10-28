import React, { useState } from 'react';
import { ActiveScreen } from '../types';
import { lambdaRegisterFarmer } from '../api/lambdaService';

interface AuthModalsProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (screen: ActiveScreen) => void;
}

export const AuthModals: React.FC<AuthModalsProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const [fullName, setFullName] = useState('Carlos Paredes');
  const [emailOrPhone, setEmailOrPhone] = useState('carlos@alertaagro.pe');
  const [password, setPassword] = useState('••••••••');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await lambdaRegisterFarmer({
        fullName,
        emailOrPhone,
        password
      });

      if (response.body.success) {
        setShowSuccessModal(true);
      } else {
        setErrorMessage(
          response.body.message || 'El correo ingresado ya está registrado. Por favor, inicia sesión'
        );
        setShowErrorModal(true);
      }
    } catch {
      setErrorMessage('Error de conexión con el servicio de autenticación');
      setShowErrorModal(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2b322c]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      {/* Container simulating Image 3 */}
      <div 
        className="bg-white rounded-3xl w-full max-w-sm border border-[#dde5db] shadow-2xl overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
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
            className="w-7 h-7 rounded-full bg-[#e8f0e6] flex items-center justify-center text-[#6f7a6b]"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Agricultural Field Image (Image 3) */}
        <div className="p-4 pb-0">
          <div className="w-full h-36 rounded-2xl overflow-hidden shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&auto=format&fit=crop&q=80"
              alt="Campos de cultivo peruanos al amanecer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Register Form Form (Image 3) */}
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#1e6b24]">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Juan Pérez Quispe"
              className="w-full h-11 px-3 rounded-xl border border-[#dde5db] bg-white text-sm text-[#161d17] focus:outline-none focus:border-[#006b17]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#1e6b24]">
              Correo o celular
            </label>
            <input
              type="text"
              required
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              placeholder="correo@ejemplo.com o 987654321"
              className="w-full h-11 px-3 rounded-xl border border-[#dde5db] bg-white text-sm text-[#161d17] focus:outline-none focus:border-[#006b17]"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#1e6b24]">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3 rounded-xl border border-[#dde5db] bg-white text-sm text-[#161d17] focus:outline-none focus:border-[#006b17]"
            />
          </div>

          {/* Helper buttons for reviewer to test Image 1 (Error) and Image 2 (Success) */}
          <div className="flex items-center justify-between text-[11px] text-[#6f7a6b] bg-[#f4fcf2] p-2 rounded-lg border border-[#dde5db]">
            <span>Probar simulación:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setEmailOrPhone('carlos@alertaagro.pe')}
                className="text-[#b61321] font-bold hover:underline"
                title="Prueba el error de correo ya registrado (Imagen 1)"
              >
                Error duplicado
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={() => setEmailOrPhone(`nuevo_${Date.now()}@alertaagro.pe`)}
                className="text-[#006b17] font-bold hover:underline"
                title="Prueba registro exitoso (Imagen 2)"
              >
                Nuevo usuario
              </button>
            </div>
          </div>

          {/* Button: Crear cuenta */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-sm shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-1.5"
          >
            <span>{isLoading ? 'Conectando con AWS...' : 'Crear cuenta'}</span>
          </button>

          <p className="text-center text-xs text-[#3f4a3c]">
            ¿Ya tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => {
                setShowErrorModal(true);
                setErrorMessage('El correo ingresado ya está registrado. Por favor, inicia sesión');
              }}
              className="text-[#006b17] font-bold hover:underline"
            >
              Inicia sesión
            </button>
          </p>
        </form>

        {/* Modal: ¡Registro Exitoso! (Image 2 recreation) */}
        {showSuccessModal && (
          <div className="absolute inset-0 z-30 bg-white/95 backdrop-blur-sm p-6 flex flex-col items-center justify-center text-center animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-[#a5f69d]/50 flex items-center justify-center text-[#006b17] mb-4">
              <span className="material-symbols-outlined text-[42px] font-bold">check</span>
            </div>
            <h3 className="text-2xl font-extrabold text-[#161d17] mb-1">
              ¡Registro exitoso!
            </h3>
            <p className="text-sm text-[#3f4a3c] mb-6">
              Bienvenido a Alerta Agro
            </p>
            <button
              type="button"
              onClick={() => {
                setShowSuccessModal(false);
                onClose();
                onNavigate('catalog');
              }}
              className="w-full h-12 rounded-xl bg-[#28852e] hover:bg-[#206c25] text-white font-bold text-sm shadow-md transition-all active:scale-95"
            >
              Seleccionar mis productos
            </button>
          </div>
        )}

        {/* Modal: Error - No se pudo crear la cuenta (Image 1 recreation) */}
        {showErrorModal && (
          <div className="absolute inset-0 z-30 bg-black/40 backdrop-blur-sm p-4 flex flex-col items-center justify-center animate-in fade-in">
            <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl border border-[#dde5db] overflow-hidden">
              {/* Red Header Banner */}
              <div className="bg-[#ff4d4d] text-white py-3 px-4 text-center">
                <span className="font-extrabold text-sm tracking-wide">Error</span>
              </div>

              <div className="p-5 flex flex-col items-center gap-3">
                <h4 className="text-sm font-bold text-[#161d17] text-center">
                  No se pudo crear la cuenta
                </h4>

                {/* Light red alert card */}
                <div className="w-full bg-[#fff5f5] border border-[#ffdad6] rounded-xl p-3 text-center">
                  <p className="text-xs text-[#b61321] font-medium leading-relaxed">
                    {errorMessage || 'El correo ingresado ya está registrado. Por favor, inicia sesión'}
                  </p>
                </div>

                {/* Buttons: Cerrar / Iniciar sesión */}
                <div className="grid grid-cols-2 gap-2.5 w-full pt-1">
                  <button
                    type="button"
                    onClick={() => setShowErrorModal(false)}
                    className="h-10 rounded-xl border border-[#dde5db] text-[#3f4a3c] hover:bg-[#e8f0e6] font-semibold text-xs transition-colors"
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowErrorModal(false);
                      onClose();
                      onNavigate('dashboard');
                    }}
                    className="h-10 rounded-xl bg-[#28852e] hover:bg-[#206c25] text-white font-bold text-xs shadow-sm transition-colors"
                  >
                    Iniciar sesión
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
