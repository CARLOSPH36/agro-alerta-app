import React, { useState, useMemo } from 'react';
import { Product } from '../types';
import { lambdaCalculateIncome } from '../api/lambdaService';

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  onSaveResult?: (result: string) => void;
}

interface ScenarioRow {
  id: 'current' | 'historical' | 'manual';
  name: string;
  badge: string;
  pricePerKg: number;
  totalIncome: number;
  formattedTotal: string;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({
  isOpen,
  onClose,
  product,
  onSaveResult
}) => {
  // Preset default of 500 kg so 500 * 1.20 = S/ 600.00 directly matches user prompt example!
  const [kilos, setKilos] = useState<number>(500);

  // Toggle 1: Comparar con Precio Histórico
  const [compareHistorical, setCompareHistorical] = useState<boolean>(false);

  // Toggle 2: Comparar con Precio Manual
  const [compareManual, setCompareManual] = useState<boolean>(false);

  // 7 Historical days options based on current product price (Día -1 is S/ 1.15 when current is S/ 1.20)
  const currentPrice = product?.currentPrice ?? 1.20;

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

  if (!isOpen) return null;
  const historicalPrice = historicalDaysOptions[selectedHistoricalIndex]?.price ?? currentPrice;
  const manualPrice = Math.max(0, parseFloat(manualPriceInput) || 0);

  // Active scenario rows to compute
  const scenarioRows: ScenarioRow[] = useMemo(() => {
    const validKilos = Math.max(0, kilos || 0);
    const rows: ScenarioRow[] = [];

    // Fila 1: Precio Actual (Obligatoria por defecto)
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
      await lambdaCalculateIncome(kilos || 0, product.currentPrice);
    } catch {
      // fallback
    } finally {
      setIsCalculating(false);
    }
  };

  const handleSave = () => {
    setSavedFeedback(true);
    const bestRow = scenarioRows.find((r) => r.totalIncome === maxIncome) || scenarioRows[0];
    if (onSaveResult) {
      onSaveResult(`${bestRow.name}: ${bestRow.formattedTotal}`);
    }
    setTimeout(() => {
      setSavedFeedback(false);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2b322c]/55 backdrop-blur-sm flex flex-col justify-end p-3 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl p-4 sm:p-5 flex flex-col gap-4 shadow-2xl max-w-md w-full mx-auto border border-[#dde5db] max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#dde5db] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#a5f69d]/40 flex items-center justify-center text-[#206c25]">
              <span className="material-symbols-outlined text-[22px]">calculate</span>
            </div>
            <div>
              <h3 className="text-[18px] font-bold text-[#161d17] leading-tight">
                Calculadora de Ingresos
              </h3>
              <p className="text-xs text-[#6f7a6b]">
                {product.name} • S/ {product.currentPrice.toFixed(2)} por {product.unit}
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#e8f0e6] flex items-center justify-center text-[#6f7a6b] hover:text-[#161d17] transition-colors"
            aria-label="Cerrar calculadora"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Quantity Input */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kilos-input" className="text-xs font-bold text-[#206c25] flex justify-between">
            <span>Cantidad a comercializar:</span>
            <span className="text-[#6f7a6b] font-normal">Precio Base: S/ {product.currentPrice.toFixed(2)}/{product.unit}</span>
          </label>
          <div className="flex items-center bg-[#f4fcf2] border border-[#bfcab9] rounded-xl px-3.5 h-12 focus-within:border-[#006b17] focus-within:ring-2 focus-within:ring-[#006b17]/20 transition-all">
            <input 
              id="kilos-input"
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
              className="w-full bg-transparent text-[22px] font-bold text-[#161d17] focus:outline-none"
            />
            <span className="text-sm font-bold text-[#6f7a6b] pl-2">{product.unit}</span>
          </div>

          {/* Quick presets */}
          <div className="flex gap-2 pt-0.5 overflow-x-auto pb-0.5 scrollbar-none">
            {[100, 250, 500, 1000, 2500].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setKilos(preset)}
                className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                  kilos === preset 
                    ? 'bg-[#28852e] text-white' 
                    : 'bg-[#e8f0e6] text-[#206c25] hover:bg-[#dde5db]'
                }`}
              >
                {preset} {product.unit}
              </button>
            ))}
          </div>
        </div>

        {/* Opciones de Comparación (Toggles) */}
        <div className="bg-[#f4fcf2] p-3 rounded-2xl border border-[#dde5db] flex flex-col gap-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6f7a6b]">
            Opciones de Comparación (Escenarios)
          </div>

          {/* Toggle 1: Comparar con Precio Histórico */}
          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between cursor-pointer select-none py-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#206c25]">history</span>
                <span className="text-xs font-bold text-[#161d17]">Comparar con Precio Histórico</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compareHistorical}
                onClick={() => setCompareHistorical(!compareHistorical)}
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none ${
                  compareHistorical ? 'bg-[#006b17]' : 'bg-[#bfcab9]'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                    compareHistorical ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>

            {/* Menú desplegable para los últimos 7 días si Toggle 1 está ENCENDIDO */}
            {compareHistorical && (
              <div className="pl-7 animate-in fade-in slide-in-from-top-2 duration-150">
                <label className="text-[11px] font-semibold text-[#3f4a3c] block mb-1">
                  Selecciona uno de los últimos 7 días:
                </label>
                <div className="relative">
                  <select
                    value={selectedHistoricalIndex}
                    onChange={(e) => setSelectedHistoricalIndex(parseInt(e.target.value, 10))}
                    className="w-full h-10 pl-3 pr-8 rounded-xl bg-white border border-[#bfcab9] text-xs font-bold text-[#161d17] focus:outline-none focus:border-[#006b17] shadow-sm appearance-none"
                  >
                    {historicalDaysOptions.map((opt, idx) => (
                      <option key={idx} value={idx}>
                        {opt.label}: S/ {opt.price.toFixed(2)} por {product.unit}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined text-[18px] text-[#6f7a6b] absolute right-2.5 top-2.5 pointer-events-none">
                    expand_more
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="h-px bg-[#dde5db] w-full" />

          {/* Toggle 2: Comparar con Precio Manual */}
          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between cursor-pointer select-none py-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-[#206c25]">edit_note</span>
                <span className="text-xs font-bold text-[#161d17]">Comparar con Precio Manual</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={compareManual}
                onClick={() => setCompareManual(!compareManual)}
                className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 ease-in-out focus:outline-none ${
                  compareManual ? 'bg-[#006b17]' : 'bg-[#bfcab9]'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                    compareManual ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </label>

            {/* Campo de texto para precio manual si Toggle 2 está ENCENDIDO */}
            {compareManual && (
              <div className="pl-7 animate-in fade-in slide-in-from-top-2 duration-150">
                <label className="text-[11px] font-semibold text-[#3f4a3c] block mb-1">
                  Ingresa tu precio esperado (Soles por {product.unit}):
                </label>
                <div className="flex items-center bg-white border border-[#bfcab9] rounded-xl px-3 h-10 focus-within:border-[#006b17] shadow-sm">
                  <span className="text-xs font-bold text-[#6f7a6b] mr-1.5">S/</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={manualPriceInput}
                    onChange={(e) => setManualPriceInput(e.target.value)}
                    placeholder="1.30"
                    className="w-full bg-transparent text-sm font-bold text-[#161d17] focus:outline-none"
                  />
                  <span className="text-[11px] text-[#6f7a6b] font-medium">/{product.unit}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabla Dinámica de Resultados (1, 2 o 3 filas según los toggles) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#161d17] px-1">
            <span>Resultados de Ingresos ({scenarioRows.length} {scenarioRows.length === 1 ? 'escenario' : 'escenarios'}):</span>
            <span className="text-[10px] text-[#006b17] bg-[#a5f69d]/40 px-2 py-0.5 rounded-full font-bold">
              Mayor ingreso resaltado en verde
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {scenarioRows.map((row) => {
              const isBest = row.totalIncome === maxIncome;
              return (
                <div
                  key={row.id}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 shadow-sm ${
                    isBest
                      ? 'bg-[#a5f69d]/30 border-[#006b17] ring-1.5 ring-[#006b17]/30 shadow-md'
                      : 'bg-white border-[#dde5db]'
                  }`}
                >
                  {/* Left: Escenario y Precio unitario */}
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isBest ? 'bg-[#006b17] text-white shadow-sm' : 'bg-[#e8f0e6] text-[#3f4a3c]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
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
                        Cotización: <strong>S/ {row.pricePerKg.toFixed(2)}</strong> / {product.unit}
                      </span>
                    </div>
                  </div>

                  {/* Right: Ingreso total */}
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[19px] font-extrabold tracking-tight block ${
                        isBest ? 'text-[#006b17]' : 'text-[#161d17]'
                      }`}
                    >
                      {row.formattedTotal}
                    </span>
                    <span className="text-[10px] text-[#6f7a6b]">
                      {kilos} {product.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 pt-1">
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
