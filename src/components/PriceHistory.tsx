import React, { useState, useMemo } from 'react';
import { Product, ActiveScreen, HistoricalDataSet } from '../types';
import { HISTORICAL_PAPA_AMARILLA } from '../data/mockData';
import { lambdaExportPdfReport } from '../api/lambdaService';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';

interface PriceHistoryProps {
  product: Product;
  onNavigate: (screen: ActiveScreen) => void;
}

export const PriceHistory: React.FC<PriceHistoryProps> = ({
  product,
  onNavigate
}) => {
  // Chart view mode: '30days' (Recharts comparison) or 'monthly' (3M, 6M, 1A)
  const [viewMode, setViewMode] = useState<'30days' | 'monthly'>('30days');
  const [selectedRange, setSelectedRange] = useState<'3M' | '6M' | '1A'>('6M');
  const [activeTooltip, setActiveTooltip] = useState<{ month: string; price: number } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const dataset: HistoricalDataSet = HISTORICAL_PAPA_AMARILLA[selectedRange] || HISTORICAL_PAPA_AMARILLA['6M'];

  // Generate 30-day comparison dataset comparing daily price with 30-day average using recharts
  const comparison30d = useMemo(() => {
    const points = [];
    const basePrice = product.currentPrice;
    let sum = 0;
    const count = 30;

    // Simulate authentic 30-day trajectory concluding at product.currentPrice today
    const rawValues: number[] = [];
    for (let i = count - 1; i >= 0; i--) {
      // Deterministic smooth variation based on index & product id
      const variance = Math.sin((count - i) * 0.4) * 0.07 + Math.cos(i * 0.6) * 0.03;
      const dayPrice = i === 0 ? basePrice : Number((basePrice * (1 + variance * 0.75)).toFixed(2));
      rawValues.push(dayPrice);
      sum += dayPrice;
    }

    const avg = Number((sum / count).toFixed(2));

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }).replace('.', '');
      const idx = count - 1 - i;
      points.push({
        fecha: dayStr,
        precio: rawValues[idx],
        promedio30d: avg
      });
    }

    const diff = Number((basePrice - avg).toFixed(2));
    const diffPct = Number((((basePrice - avg) / avg) * 100).toFixed(1));

    return {
      points,
      avg30d: avg,
      currentPrice: basePrice,
      diff,
      diffPct,
      isHigher: diff >= 0
    };
  }, [product.currentPrice, product.id]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await lambdaExportPdfReport(product.name);
      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
      }, 3000);
    } catch {
      // ignore
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-20 px-4 max-w-md md:max-w-xl mx-auto gap-4">
      {/* Return Button (Required: "Al hacer clic en 'Regresar', volver al Dashboard Principal") */}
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

      {/* Screen Title & Header Info */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[24px] font-bold text-[#161d17] leading-tight">
            Historial de Precios
          </h2>
          <p className="text-xs text-[#3f4a3c] flex items-center gap-1.5 mt-1 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#206c25] inline-block"></span>
            <span>Evolución y Análisis • {product.name}</span>
          </p>
        </div>
        <div className="w-12 h-12 rounded-xl bg-[#e2eae1] flex items-center justify-center text-[#006b17] shadow-sm border border-[#bfcab9]/40">
          <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            analytics
          </span>
        </div>
      </div>

      {/* View Mode Toggle: Recharts 30 Días vs Evolución Mensual */}
      <div className="p-1 rounded-xl bg-[#e8f0e6] flex items-center gap-1 shadow-inner border border-[#dde5db]">
        <button
          type="button"
          onClick={() => setViewMode('30days')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 ${
            viewMode === '30days'
              ? 'bg-[#006b17] text-white shadow-md'
              : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">show_chart</span>
          <span>Comparativa 30 Días</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('monthly')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all text-center flex items-center justify-center gap-1.5 ${
            viewMode === 'monthly'
              ? 'bg-[#006b17] text-white shadow-md'
              : 'text-[#6f7a6b] hover:text-[#161d17]'
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">calendar_view_month</span>
          <span>Evolución Mensual</span>
        </button>
      </div>

      {/* VIEW 1: RECHARTS LINE CHART (30 DÍAS: PRECIO ACTUAL VS PROMEDIO HISTÓRICO) */}
      {viewMode === '30days' && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#dde5db] flex flex-col gap-4 animate-in fade-in duration-150">
          {/* Header of Recharts card */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#006b17] flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">insights</span>
                Comparativa con Promedio Histórico
              </span>
              <span className="text-xs font-semibold text-[#161d17]">
                Últimos 30 días • {product.market}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#6f7a6b] bg-[#e8f0e6] px-2.5 py-0.5 rounded-full">
              Soles / {product.unit}
            </span>
          </div>

          {/* Recharts LineChart Component */}
          <div className="w-full h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={comparison30d.points}
                margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e8f0e6" vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tickLine={false}
                  axisLine={{ stroke: '#bfcab9' }}
                  tick={{ fill: '#6f7a6b', fontSize: 10, fontFamily: 'Plus Jakarta Sans' }}
                  interval={5}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tickLine={false}
                  axisLine={{ stroke: '#bfcab9' }}
                  tick={{ fill: '#6f7a6b', fontSize: 10, fontFamily: 'Plus Jakarta Sans' }}
                  tickFormatter={(val) => `S/${val.toFixed(2)}`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const currentVal = payload[0]?.value as number;
                      const avgVal = payload[1]?.value as number;
                      const diff = Number((currentVal - avgVal).toFixed(2));
                      return (
                        <div className="bg-[#161d17] text-white p-3 rounded-xl shadow-xl text-xs border border-[#3f4a3c] font-['Plus_Jakarta_Sans',sans-serif]">
                          <p className="font-bold text-[#dde5db] border-b border-white/10 pb-1 mb-1.5">
                            {label}
                          </p>
                          <div className="flex items-center justify-between gap-3 text-[#9af892]">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#006b17]"></span>
                              Precio Diario:
                            </span>
                            <span className="font-bold">S/ {currentVal?.toFixed(2)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-3 text-[#ffb3ae] mt-1">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#d99b26]"></span>
                              Promedio 30d:
                            </span>
                            <span className="font-bold">S/ {avgVal?.toFixed(2)}</span>
                          </div>
                          <div className="mt-1.5 pt-1 border-t border-white/10 text-[10px] text-gray-300">
                            Diferencia: {diff >= 0 ? `+S/ ${diff.toFixed(2)}` : `-S/ ${Math.abs(diff).toFixed(2)}`}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  height={28}
                  iconType="plainline"
                  formatter={(value) => (
                    <span className="text-[11px] font-semibold text-[#3f4a3c] ml-1">
                      {value}
                    </span>
                  )}
                />
                <ReferenceLine
                  y={comparison30d.avg30d}
                  stroke="#d99b26"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                {/* Line 1: Precio Actual / Diario */}
                <Line
                  type="monotone"
                  dataKey="precio"
                  name="Precio Diario"
                  stroke="#006b17"
                  strokeWidth={2.5}
                  dot={{ r: 2, fill: '#006b17' }}
                  activeDot={{ r: 6, fill: '#006b17', stroke: '#ffffff', strokeWidth: 2 }}
                />
                {/* Line 2: Promedio Histórico 30 Días */}
                <Line
                  type="monotone"
                  dataKey="promedio30d"
                  name="Promedio 30 Días"
                  stroke="#d99b26"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Comparison KPI Bento Cards */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="bg-[#f4fcf2] rounded-xl p-3 border border-[#dde5db] flex flex-col justify-between">
              <span className="text-[11px] text-[#6f7a6b] font-medium">Cotización Actual</span>
              <div className="mt-1">
                <span className="text-[22px] font-extrabold text-[#006b17] leading-none">
                  S/ {comparison30d.currentPrice.toFixed(2)}
                </span>
                <span className="text-[10px] text-[#6f7a6b] block mt-0.5">por {product.unit}</span>
              </div>
            </div>

            <div className="bg-[#eef6ec] rounded-xl p-3 border border-[#dde5db] flex flex-col justify-between">
              <span className="text-[11px] text-[#6f7a6b] font-medium">Promedio Últimos 30 Días</span>
              <div className="mt-1">
                <span className="text-[22px] font-extrabold text-[#206c25] leading-none">
                  S/ {comparison30d.avg30d.toFixed(2)}
                </span>
                <span className="text-[10px] text-[#6f7a6b] block mt-0.5">referencia mensual</span>
              </div>
            </div>
          </div>

          {/* Comparative Insight Banner */}
          <div className="bg-[#a5f69d]/30 rounded-xl p-3.5 flex items-start gap-3 border border-[#a5f69d]/60">
            <span
              className={`material-symbols-outlined text-[22px] shrink-0 mt-0.5 ${
                comparison30d.isHigher ? 'text-[#006b17]' : 'text-[#b61321]'
              }`}
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              {comparison30d.isHigher ? 'trending_up' : 'trending_down'}
            </span>
            <div className="text-xs text-[#161d17] leading-relaxed">
              El precio actual (<strong>S/ {comparison30d.currentPrice.toFixed(2)}</strong>) se sitúa un{' '}
              <strong className={comparison30d.isHigher ? 'text-[#006b17]' : 'text-[#b61321]'}>
                {comparison30d.isHigher ? `+${comparison30d.diffPct}%` : `${comparison30d.diffPct}%`}
              </strong>{' '}
              {comparison30d.isHigher ? 'por encima' : 'por debajo'} del promedio de los últimos 30 días (S/ {comparison30d.avg30d.toFixed(2)}).
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: EVOLUCIÓN MENSUAL (3M, 6M, 1A) */}
      {viewMode === 'monthly' && (
        <div className="flex flex-col gap-4 animate-in fade-in duration-150">
          {/* Range Selector Pill Buttons (3 Meses, 6 Meses, 1 Año) */}
          <div className="p-1 rounded-xl bg-[#e8f0e6] flex items-center gap-1 shadow-inner border border-[#dde5db]">
            {(['3M', '6M', '1A'] as const).map((r) => {
              const labels = { '3M': '3 Meses', '6M': '6 Meses', '1A': '1 Año' };
              const isSelected = selectedRange === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setSelectedRange(r);
                    setActiveTooltip(null);
                  }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all text-center ${
                    isSelected
                      ? 'bg-white text-[#006b17] shadow-sm'
                      : 'text-[#6f7a6b] hover:text-[#161d17]'
                  }`}
                >
                  {labels[r]}
                </button>
              );
            })}
          </div>

          {/* Interactive Chart Container */}
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#dde5db] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#006b17]"></div>
                <span className="text-xs font-bold text-[#161d17]">
                  {product.market}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#6f7a6b] bg-[#e8f0e6] px-2 py-0.5 rounded-full">
                Soles / {product.unit}
              </span>
            </div>

            {/* SVG Curve Chart */}
            <div className="w-full relative overflow-visible pt-2">
              {/* Tooltip Popup */}
              {activeTooltip && (
                <div className="absolute top-0 right-2 z-20 bg-[#2b322c] text-white px-2.5 py-1 rounded-lg text-xs font-bold shadow-lg animate-in fade-in">
                  {activeTooltip.month}: S/ {activeTooltip.price.toFixed(2)}
                </div>
              )}

              <svg className="w-full h-auto overflow-visible select-none" viewBox="0 0 340 180">
                <defs>
                  <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#28852e" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#28852e" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Dashed Horizontal Grid Lines */}
                <g className="text-[#dde5db]" stroke="currentColor" strokeDasharray="3 3" strokeWidth="1">
                  <line x1="38" x2="330" y1="20" y2="20" />
                  <line x1="38" x2="330" y1="63" y2="63" />
                  <line x1="38" x2="330" y1="106" y2="106" />
                  <line x1="38" x2="330" y1="150" y2="150" />
                </g>

                {/* Y-Axis Price Labels */}
                <g className="fill-[#6f7a6b]" fontFamily="Plus Jakarta Sans" fontSize="10">
                  <text textAnchor="end" x="32" y="24">S/ 1.50</text>
                  <text textAnchor="end" x="32" y="67">S/ 1.30</text>
                  <text textAnchor="end" x="32" y="110">S/ 1.10</text>
                  <text textAnchor="end" x="32" y="154">S/ 0.90</text>
                </g>

                {selectedRange === '6M' ? (
                  <>
                    <path
                      d="M 50 139 L 102 124 L 154 53 L 206 72 L 258 139 L 310 85 L 310 150 L 50 150 Z"
                      fill="url(#chartGradient)"
                    />
                    <path
                      d="M 50 139 L 102 124 L 154 53 L 206 72 L 258 139 L 310 85"
                      fill="none"
                      stroke="#28852e"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="3"
                    />

                    {/* Points with MAX/MIN badges */}
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'Ene', price: 0.95 })}>
                      <circle cx="50" cy="139" fill="#ffffff" r="5" stroke="#28852e" strokeWidth="2.5" />
                    </g>
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'Feb', price: 1.02 })}>
                      <circle cx="102" cy="124" fill="#ffffff" r="5" stroke="#28852e" strokeWidth="2.5" />
                    </g>
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'Mar', price: 1.35 })}>
                      <circle cx="154" cy="53" fill="#ffffff" r="6" stroke="#b61321" strokeWidth="2.5" />
                      <rect fill="#b61321" height="17" rx="4" width="38" x="135" y="30" />
                      <text fill="#ffffff" fontFamily="Plus Jakarta Sans" fontSize="9" fontWeight="700" textAnchor="middle" x="154" y="42">
                        MAX
                      </text>
                    </g>
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'Abr', price: 1.26 })}>
                      <circle cx="206" cy="72" fill="#ffffff" r="5" stroke="#28852e" strokeWidth="2.5" />
                    </g>
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'May', price: 0.95 })}>
                      <circle cx="258" cy="139" fill="#ffffff" r="6" stroke="#206c25" strokeWidth="2.5" />
                      <rect fill="#206c25" height="17" rx="4" width="38" x="239" y="148" />
                      <text fill="#ffffff" fontFamily="Plus Jakarta Sans" fontSize="9" fontWeight="700" textAnchor="middle" x="258" y="160">
                        MIN
                      </text>
                    </g>
                    <g className="cursor-pointer group" onClick={() => setActiveTooltip({ month: 'Jun', price: 1.20 })}>
                      <circle cx="310" cy="85" fill="#28852e" r="5.5" stroke="#ffffff" strokeWidth="2" />
                      <circle cx="310" cy="85" fill="none" r="9" stroke="#28852e" strokeOpacity="0.35" strokeWidth="2" />
                    </g>

                    <g className="fill-[#3f4a3c]" fontFamily="Plus Jakarta Sans" fontSize="10">
                      <text textAnchor="middle" x="50" y="174">Ene</text>
                      <text textAnchor="middle" x="102" y="174">Feb</text>
                      <text textAnchor="middle" x="154" y="174">Mar</text>
                      <text textAnchor="middle" x="206" y="174">Abr</text>
                      <text textAnchor="middle" x="258" y="174">May</text>
                      <text fill="#006b17" fontWeight="700" textAnchor="middle" x="310" y="174">Jun</text>
                    </g>
                  </>
                ) : selectedRange === '3M' ? (
                  <>
                    <path d="M 60 72 L 180 139 L 300 85 L 300 150 L 60 150 Z" fill="url(#chartGradient)" />
                    <path d="M 60 72 L 180 139 L 300 85" fill="none" stroke="#28852e" strokeWidth="3" />
                    <circle cx="60" cy="72" fill="#ffffff" r="6" stroke="#b61321" strokeWidth="2.5" />
                    <circle cx="180" cy="139" fill="#ffffff" r="6" stroke="#206c25" strokeWidth="2.5" />
                    <circle cx="300" cy="85" fill="#28852e" r="6" stroke="#ffffff" strokeWidth="2" />
                    <g className="fill-[#3f4a3c]" fontFamily="Plus Jakarta Sans" fontSize="10">
                      <text textAnchor="middle" x="60" y="174">Abr (S/ 1.26)</text>
                      <text textAnchor="middle" x="180" y="174">May (S/ 0.95)</text>
                      <text fill="#006b17" fontWeight="700" textAnchor="middle" x="300" y="174">Jun (S/ 1.20)</text>
                    </g>
                  </>
                ) : (
                  <>
                    <path d="M 40 100 Q 100 40, 180 90 T 310 85 L 310 150 L 40 150 Z" fill="url(#chartGradient)" />
                    <path d="M 40 100 Q 100 40, 180 90 T 310 85" fill="none" stroke="#28852e" strokeWidth="3" />
                    <circle cx="120" cy="40" fill="#ffffff" r="5" stroke="#b61321" strokeWidth="2" />
                    <circle cx="260" cy="140" fill="#ffffff" r="5" stroke="#206c25" strokeWidth="2" />
                    <circle cx="310" cy="85" fill="#28852e" r="5" stroke="#ffffff" strokeWidth="2" />
                    <g className="fill-[#3f4a3c]" fontFamily="Plus Jakarta Sans" fontSize="9">
                      <text textAnchor="middle" x="50" y="174">Jul</text>
                      <text textAnchor="middle" x="110" y="174">Set (Max)</text>
                      <text textAnchor="middle" x="170" y="174">Dic</text>
                      <text textAnchor="middle" x="230" y="174">Mar</text>
                      <text fill="#006b17" fontWeight="700" textAnchor="middle" x="310" y="174">Jun</text>
                    </g>
                  </>
                )}
              </svg>
            </div>

            {/* Stats Summary Bento Box */}
            <div className="bg-[#eef6ec] rounded-xl p-3.5 flex flex-col gap-2.5 border border-[#dde5db]">
              <div className="flex items-center justify-between pb-2 border-b border-[#dde5db]/70">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#206c25] text-[20px]">equalizer</span>
                  <span className="text-xs font-semibold text-[#161d17]">
                    Promedio {selectedRange === '1A' ? 'Anual' : '2023-2024'}
                  </span>
                </div>
                <span className="text-sm font-bold text-[#206c25]">
                  S/ {dataset.averagePrice.toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div className="bg-white rounded-lg p-2.5 flex items-center gap-2 shadow-sm border border-[#dde5db]">
                  <div className="w-7 h-7 rounded-full bg-[#ffdad7] flex items-center justify-center text-[#b61321] shrink-0">
                    <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-[#6f7a6b]">Precio Máximo</span>
                    <span className="block text-xs font-bold text-[#161d17]">
                      S/ {dataset.maxPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="bg-white rounded-lg p-2.5 flex items-center gap-2 shadow-sm border border-[#dde5db]">
                  <div className="w-7 h-7 rounded-full bg-[#a5f69d] flex items-center justify-center text-[#206c25] shrink-0">
                    <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[11px] text-[#6f7a6b]">Precio Mínimo</span>
                    <span className="block text-xs font-bold text-[#161d17]">
                      S/ {dataset.minPrice.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Insight Banner */}
            <div className="bg-[#a5f69d]/30 rounded-xl p-3.5 flex items-start gap-3 border border-[#a5f69d]/50">
              <span className="material-symbols-outlined text-[#206c25] text-[22px] shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                trending_up
              </span>
              <p className="text-xs text-[#161d17] leading-relaxed">
                {dataset.comparisonText}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bento Grid: Tendencia Estacional & Variabilidad */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-xl p-3 shadow-sm border border-[#dde5db] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#6f7a6b] mb-1.5">
            <span className="text-[11px] font-semibold">Tendencia Estacional</span>
            <span className="material-symbols-outlined text-[18px] text-[#006b17]">eco</span>
          </div>
          <p className="text-xs font-bold text-[#161d17]">
            {dataset.seasonalTrendTitle}
          </p>
          <span className="text-[11px] text-[#6f7a6b] mt-1">
            {dataset.seasonalTrendSub}
          </span>
        </div>

        <div className="bg-white rounded-xl p-3 shadow-sm border border-[#dde5db] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#6f7a6b] mb-1.5">
            <span className="text-[11px] font-semibold">Variabilidad</span>
            <span className="material-symbols-outlined text-[18px] text-[#206c25]">query_stats</span>
          </div>
          <p className="text-xs font-bold text-[#161d17]">
            {dataset.variabilityTitle}
          </p>
          <span className="text-[11px] text-[#6f7a6b] mt-1">
            {dataset.variabilitySub}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-2.5 pt-2">
        {/* Exportar Reporte Mensual (PDF) */}
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className="w-full h-[50px] bg-[#dde5db] hover:bg-[#d4dcd3] active:bg-[#bfcab9] text-[#161d17] font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-sm"
        >
          <span className="material-symbols-outlined text-[20px] text-[#006b17]">
            {exportSuccess ? 'check_circle' : 'download'}
          </span>
          <span>
            {isExporting 
              ? 'Generando archivo en AWS S3...' 
              : exportSuccess 
              ? '¡Reporte Descargado Exitosamente!' 
              : 'Exportar Reporte Mensual (PDF)'}
          </span>
        </button>

        {/* Aceptar y Volver -> Takes back to Dashboard Principal */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="w-full h-[50px] bg-[#006b17] hover:bg-[#206c25] active:bg-[#005310] text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md shadow-[#006b17]/20"
        >
          <span className="material-symbols-outlined text-[20px]">check_circle</span>
          <span>Aceptar y Volver</span>
        </button>
      </div>
    </div>
  );
};
