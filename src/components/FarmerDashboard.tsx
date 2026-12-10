import React, { useEffect, useState } from 'react';
import { Product, ActiveScreen } from '../types';
import { CalculatorModal } from './CalculatorModal';
import { lambdaGetHarvestTip } from '../api/lambdaService';

interface FarmerDashboardProps {
  products: Product[];
  activeProduct: Product;
  onSelectProduct: (product: Product) => void;
  onNavigate: (screen: ActiveScreen) => void;
}

export const FarmerDashboard: React.FC<FarmerDashboardProps> = ({
  products,
  activeProduct,
  onSelectProduct,
  onNavigate
}) => {
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [selectedMarket, setSelectedMarket] = useState('Mercado Mayorista N° 1 (Santa Anita, Lima)');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [harvestTip, setHarvestTip] = useState('');
  const [isHarvestTipLoading, setIsHarvestTipLoading] = useState(true);
  const [harvestTipError, setHarvestTipError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    lambdaGetHarvestTip()
      .then((response) => {
        if (isMounted) setHarvestTip(response.body);
      })
      .catch((error: unknown) => {
        console.error('Error loading harvest tip:', error);
        if (isMounted) setHarvestTipError(true);
      })
      .finally(() => {
        if (isMounted) setIsHarvestTipLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!activeProduct) {
    return <div className="p-8 text-center">Cargando datos del MIDAGRI...</div>;
  }

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };


  if (!activeProduct) {
    return <div className="p-8 text-center">Cargando datos del MIDAGRI...</div>;
  }

  // Only active products in catalog
  const activeProducts = products.filter((p) => p.status === 'active');

  // Real-time filter by product name
  const filteredProducts = activeProducts.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <div className="flex flex-col w-full px-4 pb-28 pt-20 max-w-md md:max-w-xl mx-auto gap-4">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed top-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#2b322c] text-white p-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-[#7edb78] text-[20px]">check_circle</span>
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Screen Header */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 text-[#006b17] font-semibold text-sm">
            <span className="material-symbols-outlined text-[18px]">storefront</span>
            <span>Santa Anita, Lima</span>
          </div>
          <h1 className="text-[28px] font-bold text-[#161d17] tracking-tight leading-tight">
            Mis Precios
          </h1>
          <p className="text-xs text-[#3f4a3c] flex items-center gap-1.5 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-[#006b17] inline-block animate-pulse"></span>
            <span>{selectedMarket.split('(')[0]} • {activeProduct.lastUpdated}</span>
          </p>
        </div>

        {/* Quick Filter / Market Switcher */}
        <button
          type="button"
          aria-label="Cambiar mercado mayorista"
          onClick={() => {
            const next = selectedMarket.includes('Santa Anita')
              ? 'Mercado Mayorista N° 2 (Frutas, La Victoria)'
              : 'Mercado Mayorista N° 1 (Santa Anita, Lima)';
            setSelectedMarket(next);
            showToast(`Mercado cambiado a: ${next}`);
          }}
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#e2eae1] text-[#161d17] hover:bg-[#dde5db] active:scale-95 transition-all shadow-sm"
          title="Cambiar mercado de referencia"
        >
          <span className="material-symbols-outlined text-[22px]">tune</span>
        </button>
      </div>

      {/* Real-time Product Search Bar */}
      <div className="relative">
        <div className="flex items-center bg-white border border-[#dde5db] rounded-2xl px-3.5 py-2.5 shadow-sm focus-within:border-[#006b17] focus-within:ring-2 focus-within:ring-[#006b17]/20 transition-all">
          <span className="material-symbols-outlined text-[#6f7a6b] text-[20px] mr-2">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar producto por nombre (ej. Papa, Camote, Yuca)..."
            className="w-full bg-transparent text-xs text-[#161d17] placeholder:text-[#6f7a6b] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#6f7a6b] hover:text-[#161d17] p-0.5"
              title="Borrar búsqueda"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Monitored Products Chips / Filter Results */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs text-[#6f7a6b] font-medium px-1">
          <span className="flex items-center gap-1">
            <span>Cultivos disponibles:</span>
            {searchQuery && (
              <span className="bg-[#e8f0e6] text-[#006b17] px-1.5 py-0.2 rounded-md font-bold text-[10px]">
                {filteredProducts.length} encontrados
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="text-[#006b17] font-semibold hover:underline flex items-center gap-0.5"
          >
            <span>Catálogo Completo ({activeProducts.length})</span>
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </button>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {filteredProducts.map((p) => {
              const isCurrent = p.id === activeProduct.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all shadow-sm ${isCurrent
                    ? 'bg-[#006b17] text-white shadow-md scale-[1.02]'
                    : 'bg-white text-[#3f4a3c] border border-[#dde5db] hover:bg-[#e8f0e6]'
                    }`}
                >
                  <span>{p.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isCurrent ? 'bg-white/20 text-white' : 'bg-[#e8f0e6] text-[#206c25]'
                    }`}>
                    S/ {(p.currentPrice || 0).toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-white p-3 rounded-xl border border-[#dde5db] text-xs text-[#6f7a6b] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-[#ba1a1a]">search_off</span>
              No hay cultivos con el término «<strong>{searchQuery}</strong>».
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#006b17] font-bold underline"
            >
              Restablecer
            </button>
          </div>
        )}
      </div>

      {/* Hero Card: Featured Monitored Commodity (Image 8 recreation) */}
      <div className="relative bg-white rounded-2xl p-5 shadow-[0_8px_24px_rgba(30,107,36,0.06)] border border-[#dde5db] flex flex-col gap-4 overflow-hidden">
        {/* Subtle agricultural accent pattern on card corner */}
        <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-[#a5f69d]/20 pointer-events-none blur-xl"></div>

        {/* Top Row: Icon + Label + Variety */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-xl bg-[#eef6ec] flex items-center justify-center text-[#d99b26] border border-[#dde5db]/60">
              <span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                spa
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6f7a6b]">
                Producto Monitoreado
              </span>
              <h2 className="text-[20px] font-bold text-[#161d17] leading-tight">
                {activeProduct.name}
              </h2>
            </div>
          </div>
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e8f0e6] text-[#3f4a3c] text-xs font-medium border border-[#dde5db]">
            <span className="material-symbols-outlined text-[13px] text-[#206c25]">nutrition</span>
            <span>{activeProduct.variety}</span>
          </span>
        </div>

        {/* Price Section */}
        <div className="flex flex-col pt-1">
          <span className="text-xs font-medium text-[#6f7a6b]">
            Cotización Mayorista Oficial
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-[38px] leading-[44px] text-[#006b17] font-extrabold tracking-tight">
              S/ {(activeProduct.currentPrice || 0).toFixed(2)}
            </span>
            <span className="text-[16px] text-[#3f4a3c] font-semibold">
              / {activeProduct.unit}
            </span>
          </div>
        </div>

        {/* Status Badge & Trend Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#a5f69d] text-[#002203] text-xs font-bold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-[#206c25]"></span>
            <span>
              {activeProduct.change24h === 0
                ? 'Precio Estable'
                : activeProduct.change24h > 0
                  ? 'Tendencia Alza'
                  : 'Bajada de Precio'}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[#3f4a3c] text-xs font-medium bg-[#eef6ec] px-2.5 py-1 rounded-lg border border-[#dde5db]">
            <span className="material-symbols-outlined text-[16px] text-[#6f7a6b]">
              {activeProduct.change24h === 0
                ? 'horizontal_rule'
                : activeProduct.change24h > 0
                  ? 'arrow_upward'
                  : 'arrow_downward'}
            </span>
            <span>
              Variación 24h: <strong>{activeProduct.change24h > 0 ? `+${activeProduct.change24h}%` : `${activeProduct.change24h}%`}</strong>
            </span>
          </div>
        </div>

        {/* Mini Field Sparkline / Weekly Range */}
        <div className="pt-2 mt-1 bg-[#eef6ec]/80 rounded-xl p-3 flex items-center justify-between border border-[#dde5db]/50">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-[#6f7a6b]">
              Rango de la semana
            </span>
            <span className="text-sm font-bold text-[#161d17]">
              S/ {(activeProduct.minPriceWeek || 0).toFixed(2)} - S/ {(activeProduct.maxPriceWeek || 0).toFixed(2)}
            </span>
          </div>
          {/* Decorative Sparkline */}
          <svg className="w-24 h-7 text-[#006b17]" fill="none" preserveAspectRatio="none" viewBox="0 0 100 28">
            <path
              d="M0,18 Q20,10 40,15 T80,12 L100,14"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2.5"
            />
            <circle className="fill-[#006b17]" cx="100" cy="14" r="3.5" />
          </svg>
        </div>
      </div>

      {/* Real Field Preview Card with Photo (Image 8) */}
      <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#eef6ec] border border-[#dde5db] shadow-sm">
        <img
          src={activeProduct.imageUrl}
          alt={activeProduct.name}
          className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-white shadow-sm"
        />
        <div className="flex flex-col min-w-0 pr-1">
          <span className="text-sm font-bold text-[#161d17] truncate">
            {activeProduct.seasonTrend}
          </span>
          <p className="text-xs text-[#3f4a3c] line-clamp-2 leading-relaxed">
            {activeProduct.notes}
          </p>
        </div>
      </div>

      {/* Primary Action Buttons Block (Image 8 buttons) */}
      <div className="flex flex-col gap-2.5 pt-1">
        {/* Action 1: Ver Historial (Navigates to Historial Screen) */}
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="w-full h-[52px] px-4 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-[16px] flex items-center justify-between shadow-md active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px]">trending_up</span>
            <span>Ver Historial</span>
          </div>
          <span className="material-symbols-outlined text-[20px] opacity-80">chevron_right</span>
        </button>

        {/* Action 2: Comparar año pasado */}
        <button
          type="button"
          onClick={() => setIsCompareOpen(true)}
          className="w-full h-[52px] px-4 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-[16px] flex items-center justify-between shadow-md active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px]">calendar_month</span>
            <span>Comparar año pasado</span>
          </div>
          <span className="material-symbols-outlined text-[20px] opacity-80">chevron_right</span>
        </button>

        {/* Action 3: Calcular Ingresos (Opens calculator view) */}
        <button
          type="button"
          onClick={() => onNavigate('calculator')}
          className="w-full h-[52px] px-4 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-[16px] flex items-center justify-between shadow-md active:scale-[0.99] transition-all"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px]">calculate</span>
            <span>Calcular Ingresos</span>
          </div>
          <span className="material-symbols-outlined text-[20px] opacity-80">chevron_right</span>
        </button>
      </div>

      {/* Helpful Farmer Tip (Consejo de Cosecha) */}
      <div className="p-4 rounded-2xl bg-[#e8f0e6] border border-[#dde5db] flex items-start gap-3 shadow-sm">
        <div className="w-8 h-8 rounded-full bg-[#a5f69d] flex items-center justify-center text-[#006b17] shrink-0 mt-0.5">
          <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            lightbulb
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-[#161d17]">Consejo de Cosecha</span>
          <p className="text-xs text-[#3f4a3c] mt-0.5 leading-relaxed">
            {isHarvestTipLoading
              ? 'Cargando consejo...'
              : harvestTipError
                ? 'No se pudo cargar el consejo. Inténtalo de nuevo más tarde.'
                : harvestTip}
          </p>
        </div>
      </div>

      {/* Calculator Modal */}
      <CalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
        product={activeProduct}
        onSaveResult={(res) => showToast(`Ingreso guardado: ${res}`)}
      />

      {/* Comparar Año Pasado Modal Sheet */}
      {isCompareOpen && (
        <div className="fixed inset-0 z-50 bg-[#2b322c]/50 backdrop-blur-sm flex flex-col justify-end p-4 animate-in fade-in duration-200">
          <div
            className="bg-white rounded-2xl p-5 flex flex-col gap-4 shadow-2xl max-w-md w-full mx-auto border border-[#dde5db]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#dde5db] pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#006b17] text-[24px]">calendar_month</span>
                <h3 className="text-lg font-bold text-[#161d17]">Comparación Interanual</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCompareOpen(false)}
                className="w-8 h-8 rounded-full bg-[#e8f0e6] flex items-center justify-center text-[#6f7a6b]"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <p className="text-xs text-[#3f4a3c]">
                Comparativa de cotización oficial en el mismo periodo para <strong>{activeProduct.name}</strong>:
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#f4fcf2] p-3 rounded-xl border border-[#dde5db]">
                  <span className="text-[11px] text-[#6f7a6b] font-medium">Este Año (2024)</span>
                  <span className="block text-[22px] font-bold text-[#006b17]">S/ {(activeProduct.currentPrice || 0).toFixed(2)}</span>
                  <span className="text-[10px] text-[#206c25]">Soles por {activeProduct.unit}</span>
                </div>
                <div className="bg-[#eef6ec] p-3 rounded-xl border border-[#dde5db]">
                  <span className="text-[11px] text-[#6f7a6b] font-medium">Mismo mes (2023)</span>
                  <span className="block text-[22px] font-bold text-[#3f4a3c]">S/ 1.10</span>
                  <span className="text-[10px] text-[#6f7a6b]">Soles por {activeProduct.unit}</span>
                </div>
              </div>

              <div className="p-3 bg-[#a5f69d]/30 rounded-xl flex items-center gap-2 text-xs text-[#002203]">
                <span className="material-symbols-outlined text-[#006b17] text-[18px]">trending_up</span>
                <span>El precio actual es un <strong>+9.1% superior</strong> al mismo mes del año 2023.</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCompareOpen(false)}
              className="w-full h-11 rounded-xl bg-[#28852e] text-white font-bold text-sm shadow-md"
            >
              Cerrar Comparativa
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
