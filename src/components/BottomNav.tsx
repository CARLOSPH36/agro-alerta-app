import React from 'react';
import { ActiveScreen } from '../types';

interface BottomNavProps {
  activeScreen: ActiveScreen;
  onNavigate: (screen: ActiveScreen) => void;
  unreadAlertsCount?: number;
  userRole: 'Agricultor' | 'Comprador' | null;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  onNavigate,
  unreadAlertsCount = 1,
  userRole
}) => {
  const isDashboardActive = activeScreen === 'dashboard' || activeScreen === 'history' || activeScreen === 'calculator';
  const isCatalogActive = activeScreen === 'catalog';
  const isAlertsActive = activeScreen === 'alerts';
  const isAdminActive = activeScreen === 'admin';
  const isMarketplaceActive = activeScreen === 'marketplace';
  const isPublishActive = activeScreen === 'publish-offer';

  const BotonPublicar = () => (
    <button
      type="button"
      onClick={() => onNavigate('publish-offer')}
      className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-0.5 transition-colors ${
        isPublishActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
      }`}
    >
      <span
        className="material-symbols-outlined text-[24px]"
        style={{ fontVariationSettings: isPublishActive ? "'FILL' 1" : "'FILL' 0" }}
      >
        add_shopping_cart
      </span>
      <span className="text-[10px] leading-tight">Publicar</span>
    </button>
  );

  const BotonOfertas = () => (
    <button
      type="button"
      onClick={() => onNavigate('marketplace')}
      className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] gap-0.5 transition-colors ${
        isMarketplaceActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
      }`}
    >
      <span
        className="material-symbols-outlined text-[24px]"
        style={{ fontVariationSettings: isMarketplaceActive ? "'FILL' 1" : "'FILL' 0" }}
      >
        store
      </span>
      <span className="text-[10px] leading-tight">Ofertas</span>
    </button>
  );

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 pb-safe bg-[#f4fcf2]/95 backdrop-blur-xl border-t border-[#dde5db] shadow-[0_-2px_12px_rgba(0,0,0,0.05)]">
      <div style={{ position: 'fixed', top: 0, background: 'red', color: 'white', zIndex: 9999 }}>
        Rol actual: {String(userRole)}
      </div>
      <div className="max-w-md md:max-w-xl mx-auto flex justify-around items-center h-16 px-4">
        {/* Inicio */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 transition-colors ${
            isDashboardActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <span 
            className="material-symbols-outlined text-[24px]"
            style={{ fontVariationSettings: isDashboardActive ? "'FILL' 1" : "'FILL' 0" }}
          >
            home
          </span>
          <span className="text-[11px] leading-tight">Inicio</span>
        </button>

        {/* Productos (Catálogo) */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 transition-colors ${
            isCatalogActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <span 
            className="material-symbols-outlined text-[24px]"
            style={{ fontVariationSettings: isCatalogActive ? "'FILL' 1" : "'FILL' 0" }}
          >
            potted_plant
          </span>
          <span className="text-[11px] leading-tight">Productos</span>
        </button>

        {userRole === 'Agricultor' && <BotonPublicar />}
        {userRole === 'Comprador' && <BotonOfertas />}

        {/* Alertas */}
        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className={`relative flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 transition-colors ${
            isAlertsActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <div className="relative">
            <span 
              className="material-symbols-outlined text-[24px]"
              style={{ fontVariationSettings: isAlertsActive ? "'FILL' 1" : "'FILL' 0" }}
            >
              warning
            </span>
            {unreadAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#ba1a1a] rounded-full border-2 border-[#f4fcf2]"></span>
            )}
          </div>
          <span className="text-[11px] leading-tight">Alertas</span>
        </button>

        {/* Perfil / Admin */}
        <button
          type="button"
          onClick={() => onNavigate('admin')}
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] gap-0.5 transition-colors ${
            isAdminActive ? 'text-[#006b17] font-bold' : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <span 
            className="material-symbols-outlined text-[24px]"
            style={{ fontVariationSettings: isAdminActive ? "'FILL' 1" : "'FILL' 0" }}
          >
            admin_panel_settings
          </span>
          <span className="text-[11px] leading-tight">Admin</span>
        </button>
      </div>
    </nav>
  );
};
