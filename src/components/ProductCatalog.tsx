import React, { useState } from 'react';
import { Product, ActiveScreen } from '../types';

interface ProductCatalogProps {
  products: Product[];
  onToggleProductSelection: (productId: string) => void;
  onNavigate: (screen: ActiveScreen) => void;
}

export const ProductCatalog: React.FC<ProductCatalogProps> = ({
  products,
  onToggleProductSelection,
  onNavigate
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  // Filter crops by search query
  const filteredProducts = products.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.variety.toLowerCase().includes(q)
    );
  });

  const selectedCount = products.filter((p) => p.isSelected).length;

  const handleSave = () => {
    setToastVisible(true);
    // Requirement: "En la pantalla de productos, el botón 'Guardar' debe llevar al Dashboard Principal."
    setTimeout(() => {
      setToastVisible(false);
      onNavigate('dashboard');
    }, 700);
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-20 px-4 max-w-md md:max-w-xl mx-auto gap-4">
      {/* Toast Notification */}
      {toastVisible && (
        <div className="fixed top-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#2b322c] text-white p-3.5 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 border border-[#7edb78]/30">
          <span className="material-symbols-outlined text-[#7edb78] text-[22px]">check_circle</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold leading-tight">Preferencias guardadas</p>
            <p className="text-[11px] text-[#dde5db] mt-0.5">Recibirás alertas de precios para tus cultivos.</p>
          </div>
        </div>
      )}

      {/* Header Contextual & Encouraging Banner (Image 4) */}
      <div className="relative overflow-hidden rounded-2xl bg-[#e8f0e6] p-4 shadow-sm border border-[#dde5db]">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#a5f69d] text-[#206c25] flex items-center justify-center shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[24px]">psychiatry</span>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-[20px] font-bold text-[#006b17] tracking-tight leading-tight">
              Selecciona tus productos
            </h1>
            <p className="text-xs text-[#3f4a3c] mt-1 leading-relaxed">
              Elige los cultivos que produces o monitoreas habitualmente para recibir precios actualizados y alertas.
            </p>
          </div>
        </div>

        {/* Visual Progress & Counter Chip */}
        <div className="mt-3 pt-2.5 flex items-center justify-between border-t border-[#dde5db]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#006b17] animate-pulse"></span>
            <span className="text-[11px] font-semibold text-[#3f4a3c]">Catálogo Nacional MINAGRI</span>
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#dde5db] text-[#161d17]">
            <span className="material-symbols-outlined text-[16px] text-[#006b17]" style={{ fontVariationSettings: "'FILL' 1" }}>
              eco
            </span>
            <span className="text-[11px] font-bold">
              {selectedCount === 1 ? '1 seleccionado' : `${selectedCount} seleccionados`}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Fast Search Mini Bar */}
      <div className="relative">
        <div className="flex items-center bg-white rounded-xl px-3.5 py-2.5 shadow-sm border border-[#dde5db] focus-within:border-[#006b17] focus-within:ring-2 focus-within:ring-[#006b17]/20 transition-all">
          <span className="material-symbols-outlined text-[#6f7a6b] text-[20px] mr-2">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por variedad o tipo..."
            className="w-full bg-transparent text-sm text-[#161d17] placeholder:text-[#6f7a6b] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#6f7a6b] hover:text-[#161d17]"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>
      </div>

      {/* Crops Interactive Selection List */}
      <div className="flex flex-col gap-2.5">
        {filteredProducts.map((crop) => {
          const isChecked = !!crop.isSelected;
          return (
            <label
              key={crop.id}
              className="crop-card flex items-center justify-between p-3.5 rounded-2xl bg-white shadow-sm border border-[#dde5db] cursor-pointer select-none transition-all hover:border-[#28852e] active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#e8f0e6] flex items-center justify-center border border-[#dde5db]">
                  <img
                    src={crop.imageUrl}
                    alt={crop.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/alerta-agro-logo.svg';
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#161d17] truncate leading-tight">
                    {crop.name}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#3f4a3c] mt-0.5 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#206c25]"></span>
                    <span>{crop.category}</span>
                  </span>
                  <div className="text-[10px] text-[#006b17] font-semibold mt-0.5">
                    Cotización: S/ {crop.currentPrice.toFixed(2)} / {crop.unit}
                  </div>
                </div>
              </div>

              {/* Checkbox box styled exactly like Image 4 */}
              <div className="relative flex items-center justify-center ml-2 shrink-0">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleProductSelection(crop.id)}
                  className="peer sr-only"
                />
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors shadow-sm ${isChecked ? 'bg-[#006b17]' : 'bg-[#e8f0e6] border border-[#bfcab9]'
                    }`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${isChecked ? 'text-white' : 'text-transparent'
                      }`}
                  >
                    check
                  </span>
                </div>
              </div>
            </label>
          );
        })}

        {filteredProducts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center bg-white rounded-2xl border border-[#dde5db]">
            <div className="w-12 h-12 rounded-full bg-[#e8f0e6] flex items-center justify-center mb-2">
              <span className="material-symbols-outlined text-[#6f7a6b] text-[26px]">search_off</span>
            </div>
            <p className="text-sm font-bold text-[#161d17]">No encontramos ese cultivo</p>
            <p className="text-xs text-[#6f7a6b] mt-1 max-w-[240px]">
              Revisa la ortografía o intenta buscar otro término agrícola (ej. Papa, Maíz, Espárrago).
            </p>
          </div>
        )}
      </div>

      {/* Persistent Action Container: Guardar button */}
      <div className="mt-2 flex flex-col items-center gap-3 w-full">
        {/* Big Prominent Green Button */}
        <button
          type="button"
          onClick={handleSave}
          className="w-full h-[52px] rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all"
        >
          <span className="material-symbols-outlined text-[20px]">save</span>
          <span>Guardar</span>
        </button>

        {/* Secondary link to return to Dashboard */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="text-xs font-semibold text-[#3f4a3c] hover:text-[#006b17] transition-colors py-1 flex items-center gap-1"
        >
          <span>Editar selección más tarde</span>
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
        </button>
      </div>
    </div>
  );
};
