import React, { useState } from 'react';
import { ActiveScreen } from '../types';
import { MOCK_ALERT } from '../data/mockData';

interface AlertNotificationViewProps {
  onNavigate: (screen: ActiveScreen) => void;
}

export const AlertNotificationView: React.FC<AlertNotificationViewProps> = ({
  onNavigate
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [isFlashlightOn, setIsFlashlightOn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    showToast('Notificación pospuesta por 3 horas');
    setTimeout(() => {
      // Allows resetting so user can view it again
    }, 4000);
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-18 px-3 max-w-md md:max-w-xl mx-auto gap-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#2b322c] text-white p-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in">
          <span className="material-symbols-outlined text-[#7edb78] text-[20px]">info</span>
          <span className="text-xs font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Header explanation */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-lg font-bold text-[#161d17]">Simulador de Alertas Push</h2>
          <p className="text-xs text-[#6f7a6b]">Visualización en pantalla de bloqueo del agricultor (Android/iOS)</p>
        </div>
        {isDismissed && (
          <button
            type="button"
            onClick={() => setIsDismissed(false)}
            className="text-xs font-bold text-[#006b17] bg-[#e8f0e6] px-2.5 py-1 rounded-full hover:bg-[#dde5db]"
          >
            Restaurar Alerta
          </button>
        )}
      </div>

      {/* Lockscreen Simulation Container (Image 10) */}
      <div className="relative w-full overflow-hidden rounded-3xl shadow-2xl bg-[#d4dcd3] border-4 border-[#2b322c]">
        {/* Peruvian Highland Corn & Dawn Field Wallpaper */}
        <div
          className="w-full min-h-[580px] bg-cover bg-center relative flex flex-col justify-between p-5"
          style={{
            backgroundImage:
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAS2sKZQCzHLILZ2Au32mrSx4hbLrMWbeO2A2GxVLEd-kqyBFqddRt8O0hrsbpu3sn4ad9B7nRQDWoGIZeZAZztV48nr8iHX7ikl_FEEmx0RVf2sbwev3j72VqH6X732sRr2Mw-18yfkPmVsAdHkHiOB8nGkObXsHwlDzKcViF3orkZrj4D-qv6v5K1LUpVSSU2eOUpURenPaRkN0_wjZJN29Lk_LH3rA2an0uCHNHj5a1iV44yVNE')"
          }}
        >
          {/* Ambient Frosted Darkening Gradient Layer */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/75 backdrop-blur-[1.5px]"></div>

          {/* Top Device Status & Lockscreen Clock Context */}
          <div className="relative z-10 flex flex-col items-center pt-2 text-center text-white">
            <div className="flex items-center gap-1 text-white/80 mb-1 text-xs font-semibold tracking-wider uppercase">
              <span className="material-symbols-outlined text-[15px]">lock</span>
              <span>Bloqueado</span>
            </div>

            {/* Big Display Clock */}
            <h1 className="text-[56px] leading-none font-bold text-white tracking-tight drop-shadow-md">
              07:24
            </h1>
            <p className="text-xs text-white/90 mt-1 font-medium drop-shadow">
              Martes, 24 de Octubre • {MOCK_ALERT.location}
            </p>

            {/* Micro Climate Pill */}
            <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-white shadow-sm border border-white/10">
              <span className="material-symbols-outlined text-[18px] text-[#9af892]">partly_cloudy_day</span>
              <span className="text-[11px] font-semibold">{MOCK_ALERT.weather}</span>
            </div>
          </div>

          {/* Center Hero: Interactive Floating Push Notification Card (Image 10) */}
          <div className="relative z-20 my-auto transition-all duration-300">
            {!isDismissed ? (
              <div className="w-full bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl p-4 flex flex-col gap-2.5 border border-white/60">
                {/* Notification Top Header Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-[#e8f0e6] flex items-center justify-center p-0.5 shadow-sm text-[#006b17]">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        spa
                      </span>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3f4a3c] font-extrabold">
                      ALERTA AGRO • AHORA
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#b61321] animate-ping"></span>
                    <span className="w-2 h-2 rounded-full bg-[#b61321]"></span>
                  </div>
                </div>

                {/* Alert Title & Warning Icon */}
                <div className="flex items-start gap-1.5 mt-0.5">
                  <span
                    className="material-symbols-outlined text-[#b61321] text-[22px] flex-shrink-0 mt-0.5"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    warning
                  </span>
                  <h3 className="text-[16px] font-bold text-[#161d17] leading-tight">
                    {MOCK_ALERT.title}
                  </h3>
                </div>

                {/* Notification Body Message */}
                <p className="text-xs text-[#3f4a3c] leading-relaxed">
                  {MOCK_ALERT.message}
                </p>

                {/* Interactive Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1 mt-0.5">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="w-full h-10 px-2 rounded-xl bg-[#e2eae1] text-[#3f4a3c] text-xs font-semibold active:bg-[#dde5db] flex items-center justify-center gap-1 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                    <span>Descartar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDetail(!showDetail)}
                    className="w-full h-10 px-2 rounded-xl bg-[#28852e] hover:bg-[#206c25] text-white text-xs font-bold active:bg-[#1e6b24] flex items-center justify-center gap-1 shadow-md transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">insights</span>
                    <span>{showDetail ? 'Ocultar' : 'Ver detalle'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full bg-white/80 backdrop-blur-md rounded-2xl p-3 text-center shadow-lg border border-white/40">
                <span className="text-xs text-[#3f4a3c] font-medium">
                  Notificación pospuesta por 3 horas
                </span>
              </div>
            )}
          </div>

          {/* Lockscreen Bottom Operational Controls */}
          <div className="relative z-10 flex items-center justify-between pb-1 px-1 text-white">
            <button
              type="button"
              aria-label="Linterna"
              onClick={() => {
                setIsFlashlightOn(!isFlashlightOn);
                showToast(isFlashlightOn ? 'Linterna apagada' : 'Linterna encendida');
              }}
              className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all active:scale-95 ${
                isFlashlightOn ? 'bg-yellow-400 text-black' : 'bg-black/40 backdrop-blur-md text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">
                {isFlashlightOn ? 'flashlight_off' : 'flashlight_on'}
              </span>
            </button>

            {/* Unlock Swipe prompt */}
            <div
              className="flex flex-col items-center gap-0.5 opacity-90 animate-pulse cursor-pointer"
              onClick={() => onNavigate('dashboard')}
            >
              <span className="material-symbols-outlined text-[18px]">keyboard_arrow_up</span>
              <span className="text-[10px] tracking-wide font-medium">Desliza para abrir</span>
            </div>

            <button
              type="button"
              aria-label="Cámara"
              onClick={() => showToast('Cámara de diagnóstico de cultivos lista')}
              className="w-11 h-11 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white active:bg-black/60 shadow-md transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-[20px]">photo_camera</span>
            </button>
          </div>
        </div>
      </div>

      {/* Detailed Market Breakdown Drawer (revealed upon "Ver detalle") */}
      {showDetail && (
        <div className="flex flex-col gap-3.5 bg-white rounded-2xl p-4 shadow-sm border border-[#dde5db] animate-in slide-in-from-top-4 duration-200">
          <div className="flex items-center justify-between border-b border-[#dde5db] pb-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#b61321] text-[22px]">trending_down</span>
              <h3 className="text-sm font-bold text-[#161d17]">Tendencia Mayorista Maíz</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ffdad6] text-[#93000a] text-xs font-bold">
              -15% hoy
            </span>
          </div>

          {/* Quick Stats Bento Strip */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#e8f0e6] p-3 rounded-xl flex flex-col justify-between border border-[#dde5db]">
              <span className="text-[11px] text-[#6f7a6b] font-medium">Precio Promedio Lima</span>
              <div className="mt-1">
                <span className="text-[20px] font-bold text-[#161d17]">S/ 1.35</span>
                <span className="text-[10px] text-[#6f7a6b] block">por kilogramo</span>
              </div>
              <span className="text-[11px] text-[#b61321] mt-1 font-semibold">Ayer: S/ 1.58/kg</span>
            </div>

            <div className="bg-[#e8f0e6] p-3 rounded-xl flex flex-col justify-between border border-[#dde5db]">
              <span className="text-[11px] text-[#6f7a6b] font-medium">Recomendación Agro</span>
              <div className="mt-1 flex items-center gap-1 text-[#006b17]">
                <span className="material-symbols-outlined text-[18px]">warehouse</span>
                <span className="text-sm font-bold">Almacenar</span>
              </div>
              <span className="text-[11px] text-[#3f4a3c] mt-1">Recuperación estimada en 4 días</span>
            </div>
          </div>

          {/* Mini Trend SVG Chart */}
          <div className="bg-[#eef6ec] p-3 rounded-xl border border-[#dde5db]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#161d17]">Histórico últimos 7 días</span>
              <span className="text-[10px] text-[#6f7a6b]">Mercado Mayorista N°2</span>
            </div>
            <div className="w-full h-20">
              <svg className="w-full h-full text-[#006b17]" fill="none" viewBox="0 0 320 80">
                <path
                  d="M 0 30 Q 50 15, 100 20 T 200 10 T 260 25 L 320 65"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
                <path
                  d="M 0 30 Q 50 15, 100 20 T 200 10 T 260 25 L 320 65 L 320 80 L 0 80 Z"
                  fill="currentColor"
                  fillOpacity="0.12"
                />
                <circle cx="260" cy="25" fill="currentColor" r="4" />
                <circle className="fill-[#b61321]" cx="320" cy="65" r="5" />
              </svg>
            </div>
            <div className="flex justify-between text-[#6f7a6b] text-[10px] pt-1 font-medium">
              <span>18 Oct</span>
              <span>20 Oct</span>
              <span>22 Oct</span>
              <span className="font-bold text-[#b61321]">Hoy (-15%)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="w-full h-11 rounded-xl bg-[#006b17] hover:bg-[#206c25] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Ir a Monitoreo Completo</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      )}
    </div>
  );
};
