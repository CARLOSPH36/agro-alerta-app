import React from 'react';
import { ActiveScreen } from '../types';

interface HeaderProps {
  activeScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  onToggleAdmin: () => void;
  onSignOut: () => void;
  isAdmin: boolean;
  isAuthenticated: boolean;
  userRole: 'Agricultor' | 'Comprador' | 'Administrador' | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeScreen,
  onNavigate,
  onToggleAdmin,
  onSignOut,
  isAdmin,
  isAuthenticated,
  userRole
}) => {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#f4fcf2]/90 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#dde5db]/60">
      <div className="max-w-md md:max-w-xl lg:max-w-3xl mx-auto h-16 px-4 flex items-center justify-between">
        {/* Brand / Logo */}
        <div 
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => onNavigate(userRole === 'Administrador' ? 'adminDashboard' : 'dashboard')}
        >
          {(activeScreen === 'history' || activeScreen === 'calculator') && (
            <button 
              type="button" 
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('dashboard');
              }}
              className="w-9 h-9 -ml-1 flex items-center justify-center text-[#3f4a3c] hover:text-[#161d17] rounded-full active:bg-[#e8f0e6]"
              aria-label="Volver a Mis Precios"
            >
              <span className="material-symbols-outlined text-[22px]">arrow_back</span>
            </button>
          )}

          {/* Leaf / Sprout Logo */}
          <div className="w-8 h-8 rounded-lg bg-[#28852e]/10 flex items-center justify-center text-[#006b17]">
            <svg 
              className="w-5 h-5 text-[#006b17]" 
              viewBox="0 0 24 24" 
              fill="currentColor"
            >
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z"/>
            </svg>
          </div>

          <div className="flex flex-col">
            <span className="font-bold text-[18px] leading-tight text-[#006b17] tracking-tight">
              Alerta Agro
            </span>
            <span className="text-[10px] text-[#6f7a6b] font-medium leading-none">
              MINAGRI • SISAP Oficial
            </span>
          </div>
        </div>

        {/* Right Controls: Mode Badge & User Profile (Admin Toggle) */}
        <div className="flex items-center gap-2">
          {/* Admin Switcher indicator pill */}
          <button
            type="button"
            onClick={onToggleAdmin}
            title={userRole === 'Administrador'
              ? 'Panel de Administración'
              : isAdmin
                ? `Cambiar a vista ${userRole ?? 'Cargando...'}`
                : 'Acceso Administrador (CU-13 y CU-14)'}
            disabled={userRole === null}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all shadow-sm ${
              isAdmin 
                ? 'bg-[#ba1a1a] text-white hover:bg-[#93000a]' 
                : 'bg-[#e8f0e6] text-[#206c25] hover:bg-[#a5f69d]/50'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {isAdmin ? 'admin_panel_settings' : 'badge'}
            </span>
            <span>
              {userRole === 'Administrador'
                ? userRole
                : isAdmin
                  ? 'Admin MINAGRI'
                  : userRole ?? 'Cargando...'}
            </span>
          </button>

          {/* User Profile Avatar (Discrete Access to Admin or User) */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            title="Perfil de Usuario"
            className="w-8 h-8 rounded-full bg-[#006b17] text-white flex items-center justify-center hover:opacity-90 active:scale-95 transition-all shadow-sm relative"
          >
            <span className="material-symbols-outlined text-[18px]">person</span>
            {(isAdmin || isAuthenticated) && (
              <span
                className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-2 border-white rounded-full ${
                  isAdmin ? 'bg-yellow-400' : 'bg-[#a5f69d]'
                }`}
              ></span>
            )}
          </button>

          {isAuthenticated && (
            <button
              type="button"
              onClick={onSignOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="w-8 h-8 rounded-full bg-[#e8f0e6] text-[#206c25] flex items-center justify-center hover:bg-[#d9e8d6] active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
