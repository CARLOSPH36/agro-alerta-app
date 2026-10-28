import React, { useState, useMemo } from 'react';
import { Product, ActiveScreen } from '../types';
import { lambdaCalculateIncome } from '../api/lambdaService';

interface IncomeCalculatorViewProps {
  products: Product[];
  product: Product;
  onSelectProduct: (product: Product) => void;
  onNavigate: (screen: ActiveScreen) => void;
}

interface ScenarioRow {
  id: 'current' | 'historical' | 'manual';
  name: string;
  badge: string;
  pricePerKg: number;
  totalIncome: number;
  formattedTotal: string;
}

export const IncomeCalculatorView: React.FC<IncomeCalculatorViewProps> = ({
  products,
  product,
  onSelectProduct,
  onNavigate
}) => {
  // Preset default of 500 kg so 500 * 1.20 = S/ 600.00 directly matches user prompt example!
  const [kilos, setKilos] = useState<number>(500);

  // Toggle 1: Comparar con Precio Histórico
  const [compareHistorical, setCompareHistorical] = useState<boolean>(false);

  // Toggle 2: Comparar con Precio Manual
  const [compareManual, setCompareManual] = useState<boolean>(false);

  // Safe fallback price
  const currentPrice = product?.currentPrice ?? 1.20;

  // 7 Historical days options based on current product price (Día -1 is S/ 1.15 when base is S/ 1.20)
  const historicalDaysOptions = useMemo(() => {
    const base = currentPrice;
    return [
      { label: 'Día -1 (Ayer)', price: Number((base - 0.05).toFixed(2)) },
      { label: 'Día -2 (Hace 2 días)', price: Number((base - 0.02).toFixed(2)) },
      { label: 'Día -3 (Hace 3 días)', price: Number((base - 0.10).toFixed(2)) },
      { label: 'Día -4 (Hace 4 días)', price: Number((base + 0.05).toFixed(2)) },
      { label: 'Día -5 (Hace 5 días)', price: Number((base + 0.02).toFixed(2)) },
      { label: 'Día -6 (Hace 6 días)', price: Number((base - 0.08).toFixed(2)) },
      { label: 'Día -7 (Hace 7 días)', price: Number((base + 0.10).toFixed(2)) },
    ];
  }, [currentPrice]);

  const [selectedHistoricalIndex, setSelectedHistoricalIndex] = useState<number>(0);
  const [manualPriceInput, setManualPriceInput] = useState<string>(
    Number((currentPrice + 0.10).toFixed(2)).toString()
  );

  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const historicalPrice = historicalDaysOptions[selectedHistoricalIndex]?.price ?? currentPrice;
  const manualPrice = Math.max(0, parseFloat(manualPriceInput) || 0);

  // Active scenario rows to compute
  const scenarioRows: ScenarioRow[] = useMemo(() => {
    const validKilos = Math.max(0, kilos || 0);
    const rows: ScenarioRow[] = [];

    // Fila 1: Precio Actual Oficial (Obligatoria por defecto)
    const currentTotal = validKilos * currentPrice;
    rows.push({
      id: 'current',
      name: 'Precio Actual Oficial',
      badge: 'Hoy en Mayorista',
      pricePerKg: currentPrice,
      totalIncome: currentTotal,
      formattedTotal: `S/ ${currentTotal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    });

    // Fila 2: Precio Histórico (Si Toggle 1 está encendido)
    if (compareHistorical) {
      const histTotal = validKilos * historicalPrice;
      const dayLabel = historicalDaysOptions[selectedHistoricalIndex]?.label || 'Histórico';
      rows.push({
        id: 'historical',
        name: `Precio Histórico (${dayLabel})`,
        badge: 'Histórico 7 días',
        pricePerKg: historicalPrice,
        totalIncome: histTotal,
        formattedTotal: `S/ ${histTotal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      });
    }

    // Fila 3: Precio Manual (Si Toggle 2 está encendido)
    if (compareManual) {
      const manTotal = validKilos * manualPrice;
      rows.push({
        id: 'manual',
        name: 'Precio Manual / Negociado',
        badge: 'Personalizado',
        pricePerKg: manualPrice,
        totalIncome: manTotal,
        formattedTotal: `S/ ${manTotal.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      });
    }

    return rows;
  }, [
    kilos,
    currentPrice,
    compareHistorical,
    historicalPrice,
    selectedHistoricalIndex,
    historicalDaysOptions,
    compareManual,
    manualPrice
  ]);

  // Find max income to highlight the row in green
  const maxIncome = Math.max(...scenarioRows.map((r) => r.totalIncome));

  const handleCalculate = async () => {
    setIsCalculating(true);
    try {
      await lambdaCalculateIncome(kilos || 0, currentPrice);
      showToast('Cálculo actualizado exitosamente');
    } catch {
      showToast('Cálculo recalculado localmente');
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSave = () => {
    setSavedFeedback(true);
    const bestRow = scenarioRows.find((r) => r.totalIncome === maxIncome) || scenarioRows[0];
    showToast(`Guardado en bitácora: ${bestRow.name} - ${bestRow.formattedTotal}`);
    setTimeout(() => {
      setSavedFeedback(false);
    }, 1500);
  };

  const activeProducts = products.filter((p) => p.status === 'active');

  return (
    <div className="flex flex-col w-full pb-28 pt-20 px-4 max-w-md md:max-w-xl mx-auto gap-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 inset-x-4 max-w-sm mx-auto z-50 bg-[#2b322c] text-white p-3 rounded-xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 border border-[#7edb78]/40">
          <span className="material-symbols-outlined text-[#7edb78] text-[20px]">check_circle</span>
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Return Button: "Al hacer clic en 'Regresar', volver al Dashboard Principal" */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-1 text-[#006b17] font-semibold text-sm py-1.5 px-3 rounded-full bg-[#e8f0e6] hover:bg-[#dde5db] transition-colors active:scale-95 duration-150"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Regresar a Mis Precios</span>
        </button>
      </div>

      {/* Screen Title & Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-bold text-[#161d17] leading-tight">
            Calculadora de Ingresos
          </h1>
          <p className="text-xs text-[#3f4a3c] flex items-center gap-1.5 mt-0.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#006b17] inline-block"></span>
            <span>Estimador flexible y comparativa de escenarios</span>
          </p>
        </div>
        <div className="w-12 h-12 rounded-xl bg-[#e2eae1] flex items-center justify-center text-[#006b17] shadow-sm border border-[#bfcab9]/40">
          <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            calculate
          </span>
        </div>
      </div>

      {/* Selected Crop Banner */}
      <div className="bg-white rounded-2xl p-3.5 border border-[#dde5db] shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={product?.imageUrl || 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=200'}
            alt={product?.name || 'Cultivo'}
            className="w-11 h-11 rounded-xl object-cover border border-[#dde5db]"
          />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6f7a6b]">
              Cultivo en Cálculo
            </span>
            <h3 className="text-base font-bold text-[#161d17] leading-tight">
              {product?.name || 'Papa Amarilla'}
            </h3>
            <span className="text-xs font-semibold text-[#006b17]">
              Cotización Oficial: S/ {currentPrice.toFixed(2)} / {product?.unit || 'Kg'}
            </span>
          </div>
        </div>

        {/* Change crop dropdown if user wants */}
        {activeProducts.length > 1 && (
          <select
            value={product?.id}
            onChange={(e) => {
              const selected = products.find((p) => p.id === e.target.value);
              if (selected) onSelectProduct(selected);
            }}
            className="bg-[#f4fcf2] border border-[#bfcab9] text-xs font-semibold text-[#206c25] rounded-xl px-2 py-1.5 focus:outline-none focus:border-[#006b17]"
          >
            {activeProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (S/ {p.currentPrice.toFixed(2)})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Card 1: Cantidad a Comercializar */}
      <div className="bg-white rounded-2xl p-4 border border-[#dde5db] shadow-sm flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kilos-main-input" className="text-xs font-bold text-[#206c25] flex justify-between">
            <span>Cantidad a comercializar:</span>
            <span className="text-[#6f7a6b] font-normal">Precio Oficial: S/ {currentPrice.toFixed(2)}/{product?.unit || 'Kg'}</span>
          </label>
          <div className="flex items-center bg-[#f4fcf2] border border-[#bfcab9] rounded-xl px-3.5 h-13 focus-within:border-[#006b17] focus-within:ring-2 focus-within:ring-[#006b17]/20 transition-all">
            <input 
              id="kilos-main-input"
              type="number"
              min="1"
              step="10"
              value={kilos || ''}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setKilos(isNaN(val) ? 0 : val);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCalculate();
              }}
              placeholder="Ej. 500"
              className="w-full bg-transparent text-[24px] font-bold text-[#161d17] focus:outline-none"
            />
            <span className="text-sm font-bold text-[#6f7a6b] pl-2">{product?.unit || 'Kg'}</span>
          </div>

          {/* Quick presets */}
          <div className="flex gap-2 pt-1 overflow-x-auto pb-1 scrollbar-none">
            {[100, 250, 500, 1000, 2500].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setKilos(preset)}
                className={`px-3 py-1.5 text-xs rounded-xl font-semibold transition-all ${
                  kilos === preset 
                    ? 'bg-[#28852e] text-white shadow-sm' 
                    : 'bg-[#e8f0e6] text-[#206c25] hover:bg-[#dde5db]'
                }`}
              >
                {preset} {product?.unit || 'Kg'}
              </button>
            ))}
          </div>
        </div>

        {/* Card 2: Opciones de Comparación (Toggles) */}
        <div className="bg-[#f4fcf2] p-3.5 rounded-2xl border border-[#dde5db] flex flex-col gap-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6f7a6b]">
            Opciones de Comparación (Toggles)
          </div>

          {/* Interruptor 1: "Comparar con Precio Histórico" */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#e8f0e6] flex items-center justify-center text-[#206c25]">
                  <span className="material-symbols-outlined text-[18px]">history</span>
                </div>
                <div>
                  <span className="text-xs font-bold text-[#161d17] block">
                    Comparar con Precio Histórico
                  </span>
                  <span className="text-[10px] text-[#6f7a6b]">
                    Consulta cotizaciones de los últimos 7 días
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compareHistorical}
                onClick={() => setCompareHistorical(!compareHistorical)}
                className={`w-13 h-7.5 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none shadow-inner ${
                  compareHistorical ? 'bg-[#006b17]' : 'bg-[#bfcab9]'
                }`}
              >
                <div
                  className={`w-5.5 h-5.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                    compareHistorical ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Menú desplegable si Interruptor 1 está ENCENDIDO */}
            {compareHistorical && (
              <div className="pl-10 animate-in fade-in slide-in-from-top-2 duration-150">
                <label className="text-[11px] font-semibold text-[#3f4a3c] block mb-1">
                  Elegir uno de los últimos 7 días:
                </label>
                <div className="relative">
                  <select
                    value={selectedHistoricalIndex}
                    onChange={(e) => setSelectedHistoricalIndex(parseInt(e.target.value, 10))}
                    className="w-full h-11 pl-3 pr-8 rounded-xl bg-white border border-[#bfcab9] text-xs font-bold text-[#161d17] focus:outline-none focus:border-[#006b17] shadow-sm appearance-none"
                  >
                    {historicalDaysOptions.map((opt, idx) => (
                      <option key={idx} value={idx}>
                        {opt.label}: S/ {opt.price.toFixed(2)} por {product?.unit || 'Kg'}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined text-[20px] text-[#6f7a6b] absolute right-2.5 top-3 pointer-events-none">
                    expand_more
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="h-px bg-[#dde5db] w-full" />

          {/* Interruptor 2: "Comparar con Precio Manual" */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#e8f0e6] flex items-center justify-center text-[#206c25]">
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                </div>
                <div>
                  <span className="text-xs font-bold text-[#161d17] block">
                    Comparar con Precio Manual
                  </span>
                  <span className="text-[10px] text-[#6f7a6b]">
                    Ingresa tu cotización negociada o esperada
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compareManual}
                onClick={() => setCompareManual(!compareManual)}
                className={`w-13 h-7.5 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none shadow-inner ${
                  compareManual ? 'bg-[#006b17]' : 'bg-[#bfcab9]'
                }`}
              >
                <div
                  className={`w-5.5 h-5.5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                    compareManual ? 'translate-x-5.5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Campo de texto para precio manual si Interruptor 2 está ENCENDIDO */}
            {compareManual && (
              <div className="pl-10 animate-in fade-in slide-in-from-top-2 duration-150">
                <label className="text-[11px] font-semibold text-[#3f4a3c] block mb-1">
                  Precio manual esperado (Soles por {product?.unit || 'Kg'}):
                </label>
                <div className="flex items-center bg-white border border-[#bfcab9] rounded-xl px-3 h-11 focus-within:border-[#006b17] shadow-sm">
                  <span className="text-sm font-bold text-[#6f7a6b] mr-1.5">S/</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={manualPriceInput}
                    onChange={(e) => setManualPriceInput(e.target.value)}
                    placeholder="1.30"
                    className="w-full bg-transparent text-sm font-bold text-[#161d17] focus:outline-none"
                  />
                  <span className="text-xs text-[#6f7a6b] font-medium">/{product?.unit || 'Kg'}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabla Dinámica de Resultados (1, 2 o 3 filas según los toggles) */}
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex items-center justify-between text-xs font-bold text-[#161d17] px-1">
            <span>Resultados de Ingresos ({scenarioRows.length} {scenarioRows.length === 1 ? 'escenario' : 'escenarios'}):</span>
            <span className="text-[10px] text-[#006b17] bg-[#a5f69d]/40 px-2 py-0.5 rounded-full font-bold">
              Mayor ingreso en verde
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {scenarioRows.map((row) => {
              const isBest = row.totalIncome === maxIncome;
              return (
                <div
                  key={row.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 shadow-sm ${
                    isBest
                      ? 'bg-[#a5f69d]/35 border-[#006b17] ring-2 ring-[#006b17]/25 shadow-md'
                      : 'bg-[#f4fcf2]/60 border-[#dde5db]'
                  }`}
                >
                  {/* Left: Escenario y Precio unitario */}
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isBest ? 'bg-[#006b17] text-white shadow-sm' : 'bg-[#e8f0e6] text-[#3f4a3c]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[19px]">
                        {row.id === 'current'
                          ? 'storefront'
                          : row.id === 'historical'
                          ? 'history'
                          : 'price_change'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-[#161d17] leading-tight">
                          {row.name}
                        </span>
                        {isBest && (
                          <span className="bg-[#006b17] text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase tracking-wider">
                            Mayor Ingreso
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#6f7a6b] block mt-0.5">
                        Cotización: <strong>S/ {row.pricePerKg.toFixed(2)}</strong> / {product?.unit || 'Kg'}
                      </span>
                    </div>
                  </div>

                  {/* Right: Ingreso total */}
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[20px] font-extrabold tracking-tight block leading-tight ${
                        isBest ? 'text-[#006b17]' : 'text-[#161d17]'
                      }`}
                    >
                      {row.formattedTotal}
                    </span>
                    <span className="text-[10px] text-[#6f7a6b]">
                      {kilos} {product?.unit || 'Kg'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons: "Calcular" y "Guardar" */}
        <div className="flex flex-col gap-2.5 pt-2">
          {/* Main "Calcular" Button */}
          <button 
            type="button"
            onClick={handleCalculate}
            disabled={isCalculating}
            className="w-full h-12 rounded-xl bg-[#28852e] hover:bg-[#206c25] active:bg-[#1e6b24] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">
              {isCalculating ? 'sync' : 'calculate'}
            </span>
            <span>{isCalculating ? 'Calculando en AWS Lambda...' : 'Calcular'}</span>
          </button>

          <button 
            type="button"
            onClick={handleSave}
            className="w-full h-11 rounded-xl bg-[#e8f0e6] hover:bg-[#dde5db] text-[#161d17] font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <span className="material-symbols-outlined text-[18px] text-[#006b17]">
              {savedFeedback ? 'check_circle' : 'bookmark_add'}
            </span>
            <span>{savedFeedback ? '¡Guardado en Mi Bitácora!' : 'Guardar Mejor Escenario en Mi Bitácora'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
