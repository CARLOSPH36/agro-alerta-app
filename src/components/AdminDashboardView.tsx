import React, { useEffect, useState } from 'react';
import {
  AdminUser,
  ActiveScreen,
  MarketplaceOffer,
  Product
} from '../types';
import {
  lambdaDeleteOffer,
  lambdaGetAllOffers,
  lambdaGetAllUsers,
  lambdaGetHarvestTip,
  lambdaUpdateProductPrice,
  lambdaUpdateHarvestTip,
  lambdaUpdateUserStatus
} from '../api/lambdaService';

interface AdminDashboardViewProps {
  activeScreen: ActiveScreen;
  products: Product[];
  onProductsUpdated: (updatedProducts: Product[]) => void;
  onNavigate: (screen: ActiveScreen) => void;
}

const tabs: { screen: ActiveScreen; label: string }[] = [
  { screen: 'adminUsers', label: 'Usuarios' },
  { screen: 'adminProducts', label: 'Productos y Precios' },
  { screen: 'adminOffers', label: 'Moderación de Ofertas' },
  { screen: 'adminTip', label: 'Consejo del Día' }
];

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  activeScreen,
  products,
  onProductsUpdated,
  onNavigate
}) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [deletingOfferId, setDeletingOfferId] = useState<string | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [priceInput, setPriceInput] = useState('');
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(null);
  const [harvestTip, setHarvestTip] = useState('');
  const [isUpdatingTip, setIsUpdatingTip] = useState(false);
  const selectedTab = activeScreen === 'adminDashboard' ? 'adminUsers' : activeScreen;

  useEffect(() => {
    let isMounted = true;

    const loadAdminData = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const [usersResponse, offersResponse, harvestTipResponse] = await Promise.all([
          lambdaGetAllUsers(),
          lambdaGetAllOffers(),
          lambdaGetHarvestTip()
        ]);
        if (isMounted) {
          setUsers(usersResponse.body);
          setOffers(offersResponse.body);
          setHarvestTip(harvestTipResponse.body);
        }
      } catch (error: unknown) {
        console.error('Error loading administrator data:', error);
        if (isMounted) setErrorMessage('No se pudieron cargar los datos de administración.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadAdminData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleUserStatusChange = async (user: AdminUser) => {
    setUpdatingUserId(user.id);
    setErrorMessage(null);
    try {
      const response = await lambdaUpdateUserStatus(user.id, !user.isActive);
      setUsers((current) =>
        current.map((item) => item.id === user.id ? response.body : item)
      );
    } catch (error: unknown) {
      console.error('Error updating user status:', error);
      setErrorMessage('No se pudo actualizar el estado del usuario.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleSavePrice = async (product: Product) => {
    const price = Number(priceInput);
    if (!Number.isFinite(price) || price <= 0) {
      setErrorMessage('Ingresa un precio válido mayor que cero.');
      return;
    }

    setUpdatingProductId(product.id);
    setErrorMessage(null);
    try {
      const response = await lambdaUpdateProductPrice(product.id, price);
      onProductsUpdated(products.map((item) => item.id === product.id ? response.body : item));
      setEditingProductId(null);
    } catch (error: unknown) {
      console.error('Error updating official product price:', error);
      setErrorMessage('No se pudo actualizar el precio oficial.');
    } finally {
      setUpdatingProductId(null);
    }
  };

  const handleDeleteOffer = async (offer: MarketplaceOffer) => {
    if (!window.confirm(`¿Eliminar la oferta de ${offer.cropName} publicada por ${offer.farmerName}?`)) {
      return;
    }

    setDeletingOfferId(offer.id);
    setErrorMessage(null);
    try {
      await lambdaDeleteOffer(offer.id);
      setOffers((current) => current.filter((item) => item.id !== offer.id));
    } catch (error: unknown) {
      console.error('Error deleting marketplace offer:', error);
      setErrorMessage('No se pudo eliminar la oferta.');
    } finally {
      setDeletingOfferId(null);
    }
  };

  const handleSaveHarvestTip = async () => {
    setIsUpdatingTip(true);
    setErrorMessage(null);
    try {
      const response = await lambdaUpdateHarvestTip(harvestTip);
      setHarvestTip(response.body);
      window.alert('Consejo actualizado correctamente');
    } catch (error: unknown) {
      console.error('Error updating harvest tip:', error);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo actualizar el consejo.');
    } finally {
      setIsUpdatingTip(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-28 pt-20">
      <header className="rounded-2xl bg-[#2b322c] p-5 text-white shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-[#a5f69d]">MINAGRI</p>
        <h1 className="mt-1 text-2xl font-extrabold">Panel de Administración</h1>
        <p className="mt-1 text-sm text-[#dde5db]">Gestión de usuarios, precios oficiales y ofertas publicadas.</p>
      </header>

      <div role="tablist" aria-label="Secciones de administración" className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.screen}
            id={`tab-${tab.screen}`}
            type="button"
            role="tab"
            aria-selected={selectedTab === tab.screen}
            onClick={() => onNavigate(tab.screen)}
            className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-bold transition-colors ${
              selectedTab === tab.screen
                ? 'bg-[#206c25] text-white'
                : 'border border-[#cbd6c8] bg-white text-[#3f4a3c] hover:bg-[#e8f0e6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-800">
          {errorMessage}
        </p>
      )}

      {isLoading ? (
        <p role="status" className="rounded-2xl bg-white p-5 text-sm font-semibold text-[#596557]">
          Cargando datos...
        </p>
      ) : (
        <div role="tabpanel" aria-labelledby={`tab-${selectedTab}`} className="overflow-hidden rounded-2xl border border-[#dde5db] bg-white shadow-sm">
          {selectedTab === 'adminUsers' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-[#e8f0e6] text-[#3f4a3c]">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold">Nombre</th>
                    <th scope="col" className="px-4 py-3 font-bold">Correo</th>
                    <th scope="col" className="px-4 py-3 font-bold">Rol</th>
                    <th scope="col" className="px-4 py-3 font-bold">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde5db]">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4 py-3 font-semibold">{user.name}</td>
                      <td className="px-4 py-3">{user.email}</td>
                      <td className="px-4 py-3">{user.role}</td>
                      <td className="px-4 py-3">
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            role="switch"
                            checked={user.isActive}
                            disabled={updatingUserId !== null}
                            onChange={() => void handleUserStatusChange(user)}
                            aria-label={`${user.isActive ? 'Desactivar' : 'Activar'} a ${user.name}`}
                            className="h-5 w-5 accent-[#28852e] disabled:opacity-60"
                          />
                          <span>{user.isActive ? 'Activo' : 'Inactivo'}</span>
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedTab === 'adminProducts' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#e8f0e6] text-[#3f4a3c]">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-bold">Producto</th>
                    <th scope="col" className="px-4 py-3 font-bold">Precio Oficial</th>
                    <th scope="col" className="px-4 py-3 font-bold">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde5db]">
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td className="px-4 py-3 font-semibold">{product.name}</td>
                      <td className="px-4 py-3">
                        {editingProductId === product.id ? (
                          <label className="flex items-center gap-2">
                            <span>S/</span>
                            <input
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={priceInput}
                              onChange={(event) => setPriceInput(event.target.value)}
                              aria-label={`Nuevo precio para ${product.name}`}
                              className="w-28 rounded-lg border border-[#cbd6c8] px-2 py-1"
                            />
                          </label>
                        ) : (
                          `S/ ${product.currentPrice.toFixed(2)} / ${product.unit}`
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {editingProductId === product.id ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSavePrice(product)}
                              disabled={updatingProductId !== null}
                              className="rounded-lg bg-[#28852e] px-3 py-2 font-bold text-white disabled:opacity-60"
                            >
                              {updatingProductId === product.id ? 'Guardando...' : 'Guardar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProductId(null)}
                              className="rounded-lg border border-[#cbd6c8] px-3 py-2 font-bold"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(product.id);
                              setPriceInput(product.currentPrice.toString());
                            }}
                            className="rounded-lg border border-[#28852e] px-3 py-2 font-bold text-[#206c25] hover:bg-[#28852e]/5"
                          >
                            Editar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedTab === 'adminOffers' && (
            <div className="divide-y divide-[#dde5db]">
              {offers.length === 0 ? (
                <p className="p-5 text-sm text-[#596557]">No hay ofertas publicadas.</p>
              ) : offers.map((offer) => (
                <article key={offer.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-bold">{offer.cropName}</h2>
                    <p className="text-sm text-[#596557]">
                      {offer.farmerName} · {offer.location} · {offer.quantity.toLocaleString('es-PE')} {offer.unit}
                    </p>
                    <p className="text-sm text-[#596557]">
                      S/ {offer.expectedPriceKg.toFixed(2)} / Kg · {offer.status} · Publicada {offer.createdAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteOffer(offer)}
                    disabled={deletingOfferId !== null}
                    className="min-h-11 shrink-0 rounded-xl bg-red-700 px-4 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60"
                  >
                    {deletingOfferId === offer.id ? 'Eliminando...' : 'Eliminar oferta'}
                  </button>
                </article>
              ))}
            </div>
          )}

          {selectedTab === 'adminTip' && (
            <div className="space-y-4 p-5">
              <div>
                <h2 className="text-lg font-bold">Consejo de Cosecha</h2>
                <p className="mt-1 text-sm text-[#596557]">
                  Este texto se mostrará en la pantalla de Inicio de los agricultores.
                </p>
              </div>
              <label className="block space-y-2">
                <span className="text-sm font-bold text-[#3f4a3c]">Consejo del Día</span>
                <textarea
                  value={harvestTip}
                  onChange={(event) => {
                    setHarvestTip(event.target.value);
                  }}
                  rows={5}
                  maxLength={500}
                  aria-label="Consejo del Día"
                  className="w-full resize-y rounded-xl border border-[#cbd6c8] bg-white p-3 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
                  placeholder="Escribe un consejo útil para los agricultores"
                />
                <span className="block text-right text-xs text-[#6f7a6b]">{harvestTip.length}/500</span>
              </label>
              <button
                type="button"
                onClick={() => void handleSaveHarvestTip()}
                disabled={isUpdatingTip || !harvestTip.trim() || harvestTip.length > 500}
                className="min-h-11 rounded-xl bg-[#28852e] px-5 text-sm font-bold text-white hover:bg-[#206c25] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUpdatingTip ? 'Actualizando...' : 'Actualizar Consejo'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
