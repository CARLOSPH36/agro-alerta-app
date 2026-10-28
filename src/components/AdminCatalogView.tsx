import React, { useState } from 'react';
import { Product, ActiveScreen } from '../types';
import {
  lambdaUpdateProductPrice,
  lambdaToggleProductStatus,
  lambdaExecutionLogs
} from '../api/lambdaService';

interface AdminCatalogViewProps {
  products: Product[];
  onProductsUpdated: (updatedList: Product[]) => void;
  onNavigate: (screen: ActiveScreen) => void;
}

export const AdminCatalogView: React.FC<AdminCatalogViewProps> = ({
  products,
  onProductsUpdated,
  onNavigate
}) => {
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [newPriceInput, setNewPriceInput] = useState<string>('');
  const [priceNotes, setPriceNotes] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [showLogs, setShowLogs] = useState<boolean>(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setNewPriceInput(product.currentPrice.toString());
    setPriceNotes(product.notes || '');
  };

  const handleSavePrice = async () => {
    if (!editingProduct) return;
    const priceNum = parseFloat(newPriceInput);
    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Por favor ingrese un precio válido mayor a 0');
      return;
    }

    setIsLoading(true);
    try {
      const response = await lambdaUpdateProductPrice(editingProduct.id, priceNum, priceNotes);
      const updatedList = products.map((p) =>
        p.id === editingProduct.id ? response.body : p
      );
      onProductsUpdated(updatedList);
      showToast(`CU-14: Precio de ${editingProduct.name} actualizado a S/ ${priceNum.toFixed(2)} vía AWS Lambda`);
      setEditingProduct(null);
    } catch (err: any) {
      alert(err.message || 'Error al actualizar precio');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (product: Product) => {
    setIsLoading(true);
    try {
      const response = await lambdaToggleProductStatus(product.id);
      const updatedList = products.map((p) =>
        p.id === product.id ? response.body : p
      );
      onProductsUpdated(updatedList);
      const newStatusLabel = response.body.status === 'active' ? 'Activado' : 'Desactivado';
      showToast(`CU-13: Producto ${product.name} ${newStatusLabel} en el catálogo MINAGRI`);
    } catch (err: any) {
      alert(err.message || 'Error al cambiar estado');
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.category.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="flex flex-col w-full pb-28 pt-20 px-4 max-w-4xl mx-auto gap-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 inset-x-4 max-w-md mx-auto z-50 bg-[#2b322c] text-white p-3.5 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 border border-[#7edb78]/40">
          <span className="material-symbols-outlined text-[#7edb78] text-[22px]">verified</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold leading-tight">{toastMessage}</p>
          </div>
        </div>
      )}

      {/* Header Admin Ribbon */}
      <div className="bg-[#2b322c] text-white p-4 rounded-2xl shadow-md border border-[#3f4a3c] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#006b17] flex items-center justify-center text-white shrink-0">
            <span className="material-symbols-outlined text-[26px]">admin_panel_settings</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold">Panel de Administración MINAGRI</h1>
              <span className="px-2 py-0.5 rounded-full bg-[#ba1a1a] text-white text-[10px] font-bold tracking-wide uppercase">
                Modo Gestor
              </span>
            </div>
            <p className="text-xs text-[#dde5db] mt-0.5">
              Gestión de Catálogo (CU-13) y Actualización de Precios Oficiales (CU-14) • AWS Lambda Backend
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLogs(!showLogs)}
            className="px-3 py-1.5 rounded-xl bg-[#3f4a3c] hover:bg-[#6f7a6b] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">terminal</span>
            <span>{showLogs ? 'Ocultar Logs' : 'Ver Logs Lambda'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-3 py-1.5 rounded-xl bg-[#28852e] hover:bg-[#206c25] text-white text-xs font-bold flex items-center gap-1 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">visibility</span>
            <span>Vista Agricultor</span>
          </button>
        </div>
      </div>

      {/* Live AWS Lambda Execution Console (if toggled) */}
      {showLogs && (
        <div className="bg-[#161d17] text-[#7edb78] p-3.5 rounded-2xl font-mono text-xs border border-[#3f4a3c] shadow-inner flex flex-col gap-2">
          <div className="flex items-center justify-between border-b border-[#2b322c] pb-2 text-[#dde5db]">
            <span className="flex items-center gap-1.5 font-bold">
              <span className="w-2 h-2 rounded-full bg-[#7edb78] animate-ping"></span>
              Amazon CloudWatch / AWS Lambda Logs
            </span>
            <span className="text-[10px] text-[#6f7a6b]">Runtime: Node.js 20.x on AWS Graviton</span>
          </div>
          <div className="max-h-40 overflow-y-auto flex flex-col gap-1.5">
            {lambdaExecutionLogs.length === 0 ? (
              <span className="text-gray-500 italic">No hay invocaciones recientes. Ejecuta una acción arriba.</span>
            ) : (
              lambdaExecutionLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-[11px] hover:bg-white/5 p-1 rounded">
                  <span className="text-[#a5f69d]">
                    [{log.timestamp}] {log.method} {log.route}
                  </span>
                  <span className="text-gray-400">
                    fn: {log.functionName} | {log.durationMs}ms | 200 OK
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Filter and stats row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <span className="material-symbols-outlined text-[#6f7a6b] text-[18px] absolute left-3 top-2.5">search</span>
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filtrar por nombre o tipo..."
            className="w-full bg-white border border-[#dde5db] rounded-xl pl-9 pr-3 py-2 text-xs text-[#161d17] focus:outline-none focus:border-[#006b17]"
          />
        </div>

        {/* Catalog summary count */}
        <div className="flex items-center gap-2 text-xs font-semibold text-[#3f4a3c] self-end sm:self-center">
          <span className="px-2.5 py-1 bg-white rounded-lg border border-[#dde5db]">
            Total: <strong>{products.length}</strong>
          </span>
          <span className="px-2.5 py-1 bg-[#a5f69d]/40 rounded-lg text-[#002203]">
            Activos: <strong>{products.filter((p) => p.status === 'active').length}</strong>
          </span>
          <span className="px-2.5 py-1 bg-[#ffdad7] rounded-lg text-[#ba1a1a]">
            Inactivos: <strong>{products.filter((p) => p.status === 'inactive').length}</strong>
          </span>
        </div>
      </div>

      {/* Main Admin Products Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-[#dde5db] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#e8f0e6] text-[#206c25] border-b border-[#dde5db] font-bold">
                <th className="py-3 px-4">Cultivo Registrado</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3 text-right">Precio Actual</th>
                <th className="py-3 px-3 text-center">Estado (CU-13)</th>
                <th className="py-3 px-3">Última Modif.</th>
                <th className="py-3 px-4 text-center">Acciones (CU-14)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dde5db]">
              {filtered.map((prod) => {
                const isActive = prod.status === 'active';
                return (
                  <tr
                    key={prod.id}
                    className={`hover:bg-[#f4fcf2] transition-colors ${
                      !isActive ? 'opacity-65 bg-gray-50' : ''
                    }`}
                  >
                    {/* Cultivo */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          className="w-8 h-8 rounded-lg object-cover border border-[#dde5db]"
                        />
                        <div>
                          <span className="font-bold text-[#161d17] block text-xs">
                            {prod.name}
                          </span>
                          <span className="text-[10px] text-[#6f7a6b]">
                            {prod.variety}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Categoría */}
                    <td className="py-3 px-3 text-[#3f4a3c] font-medium">
                      {prod.category}
                    </td>

                    {/* Precio Actual */}
                    <td className="py-3 px-3 text-right">
                      <span className="font-bold text-sm text-[#006b17]">
                        S/ {prod.currentPrice.toFixed(2)}
                      </span>
                      <span className="text-[10px] text-[#6f7a6b] block">
                        por {prod.unit}
                      </span>
                    </td>

                    {/* Estado Toggle (CU-13) */}
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(prod)}
                        disabled={isLoading}
                        title={`Haga clic para ${isActive ? 'Desactivar' : 'Activar'}`}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all shadow-sm ${
                          isActive
                            ? 'bg-[#a5f69d] text-[#002203] hover:bg-[#8ad984]'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-[#006b17]' : 'bg-gray-500'
                          }`}
                        ></span>
                        <span>{isActive ? 'Activo' : 'Inactivo'}</span>
                      </button>
                    </td>

                    {/* Última modificación */}
                    <td className="py-3 px-3 text-[11px] text-[#6f7a6b]">
                      {prod.lastUpdated}
                    </td>

                    {/* Acciones */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Editar Precio (CU-14) */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(prod)}
                          className="px-2.5 py-1 bg-[#28852e] hover:bg-[#206c25] text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm active:scale-95 transition-all"
                          title="Actualizar cotización oficial del cultivo"
                        >
                          <span className="material-symbols-outlined text-[15px]">edit</span>
                          <span>Editar</span>
                        </button>

                        {/* Activar/Desactivar button alternative */}
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(prod)}
                          className={`p-1 rounded-lg border text-xs ${
                            isActive
                              ? 'border-[#ffdad6] text-[#ba1a1a] hover:bg-[#ffdad6]/40'
                              : 'border-[#a5f69d] text-[#006b17] hover:bg-[#a5f69d]/40'
                          }`}
                          title={isActive ? 'Desactivar de catálogo' : 'Activar en catálogo'}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {isActive ? 'block' : 'check_circle'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Instructions / Use Case Context Notes */}
      <div className="bg-[#e8f0e6] p-4 rounded-2xl border border-[#dde5db] text-xs text-[#3f4a3c] flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 font-bold text-[#006b17]">
          <span className="material-symbols-outlined text-[18px]">verified_user</span>
          <span>Cumplimiento de Casos de Uso (CU-13 y CU-14):</span>
        </div>
        <p>
          <strong>CU-13 (Mantenimiento del Catálogo de Productos):</strong> Permite al administrador activar o desactivar cultivos (Papa Amarilla, Maíz Amarillo Duro, Espárrago Verde, etc.) para controlar la visualización de la canasta oficial en el aplicativo del agricultor.
        </p>
        <p>
          <strong>CU-14 (Actualización de Precios Oficiales):</strong> Permite ingresar la cotización fijada en el Mercado Mayorista N°1 Santa Anita, recalculando automáticamente las variaciones porcentuales y refrescando la alerta de mercado.
        </p>
      </div>

      {/* Modal Editar Precio (CU-14) */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#2b322c]/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full border border-[#dde5db] shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#dde5db] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#a5f69d] flex items-center justify-center text-[#006b17]">
                  <span className="material-symbols-outlined text-[20px]">price_change</span>
                </div>
                <div>
                  <h3 className="font-bold text-sm text-[#161d17]">Actualizar Cotización (CU-14)</h3>
                  <span className="text-[11px] text-[#6f7a6b]">{editingProduct.name}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-7 h-7 rounded-full bg-[#e8f0e6] flex items-center justify-center text-[#6f7a6b]"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-[#206c25] block mb-1">
                  Nuevo Precio Oficial Mayorista (Soles por {editingProduct.unit}):
                </label>
                <div className="flex items-center bg-[#f4fcf2] border border-[#bfcab9] rounded-xl px-3 h-11 focus-within:border-[#006b17]">
                  <span className="text-sm font-bold text-[#6f7a6b] mr-2">S/</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.10"
                    value={newPriceInput}
                    onChange={(e) => setNewPriceInput(e.target.value)}
                    className="w-full bg-transparent font-bold text-base text-[#161d17] focus:outline-none"
                    autoFocus
                  />
                  <span className="text-xs text-[#6f7a6b]">/{editingProduct.unit}</span>
                </div>
                <div className="text-[11px] text-[#6f7a6b] mt-1 flex justify-between">
                  <span>Precio anterior: S/ {editingProduct.currentPrice.toFixed(2)}</span>
                  {parseFloat(newPriceInput) > 0 && (
                    <span className={parseFloat(newPriceInput) >= editingProduct.currentPrice ? 'text-[#006b17] font-bold' : 'text-[#ba1a1a] font-bold'}>
                      Variación: {(((parseFloat(newPriceInput) - editingProduct.currentPrice) / editingProduct.currentPrice) * 100).toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#206c25] block mb-1">
                  Observaciones de Mercado (Patio de Descarga):
                </label>
                <textarea
                  value={priceNotes}
                  onChange={(e) => setPriceNotes(e.target.value)}
                  rows={2}
                  className="w-full bg-[#f4fcf2] border border-[#bfcab9] rounded-xl p-2 text-xs text-[#161d17] focus:outline-none focus:border-[#006b17]"
                  placeholder="Ej. Oferta abundante y constante en patio de descarga..."
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="flex-1 h-10 rounded-xl bg-[#e8f0e6] text-[#3f4a3c] font-semibold text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSavePrice}
                disabled={isLoading}
                className="flex-1 h-10 rounded-xl bg-[#28852e] hover:bg-[#206c25] text-white font-bold text-xs flex items-center justify-center gap-1 shadow-md"
              >
                <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
                <span>{isLoading ? 'Guardando...' : 'Publicar Precio'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
