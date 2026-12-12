import React, { useEffect, useState } from 'react';
import { fetchUserAttributes } from 'aws-amplify/auth';
import { MarketplaceOffer, UserRole, Product } from '../types';
import { lambdaGetAllOffers, lambdaGetFarmerOffers, lambdaGetOffers, updateOffer } from '../api/lambdaService';

interface OfertasMarketplaceViewProps {
  userRole: UserRole;
  onEditOffer: (offer: MarketplaceOffer) => void;
  selectedProducts?: Product[]; // <-- Agrega esta línea
}

const today = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const formatDate = (date: string) => {
  const parsedDate = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString('es-PE', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
};

const toProductId = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const getProductImage = (offer: MarketplaceOffer) => {
  if (offer.productImageUrl) return offer.productImageUrl;
  return `/productos/${toProductId(offer.cropName)}.jpg`;
};

const getWhatsAppPhone = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('51') ? digits : `51${digits}`;
};

const formatContactPhone = (phone: string) => {
  const trimmedPhone = phone.trim();
  if (trimmedPhone.startsWith('+')) return trimmedPhone;
  const digits = trimmedPhone.replace(/\D/g, '');
  return digits.startsWith('51') ? `+${digits}` : `+51 ${trimmedPhone}`;
};

export const OfertasMarketplaceView: React.FC<OfertasMarketplaceViewProps> = ({
  userRole,
  onEditOffer,
  selectedProducts = []
}) => {
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingOfferId, setUpdatingOfferId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'activas' | 'historial'>('activas');

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    if (userRole === null) {
      setOffers([]);
      setIsLoading(false);
      return () => {
        isMounted = false;
      };
    }

    const loadOffers = async () => {
      try {
        // 1. Siempre traemos todas las ofertas reales de AWS (esto ya funciona)
        const response = await lambdaGetOffers();
        let allOffers = response.body || [];

        // 2. Si es Agricultor, filtramos solo las ofertas que coincidan con su teléfono
        if (userRole === 'Agricultor') {
          const attributes = await fetchUserAttributes();
          const farmerPhone = attributes.phone_number ?? '';

          allOffers = allOffers.filter((offer: any) =>
            offer.farmerPhone === farmerPhone
          );
        }

        if (isMounted) setOffers(allOffers);
      } catch (error: unknown) {
        console.error('Error loading marketplace offers:', error);
        if (isMounted) {
          setErrorMessage('No se pudieron cargar las ofertas. Inténtalo de nuevo.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadOffers();

    return () => {
      isMounted = false;
    };
  }, [userRole]);

  const handleMarkAsSold = async (offerId: string) => {
    setUpdatingOfferId(offerId);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const response = await updateOffer(offerId, { status: 'Vendido' });
      setOffers((current) =>
        current.map((offer) => offer.id === offerId ? response.body : offer)
      );
      setSuccessMessage('Oferta marcada como vendida correctamente.');
    } catch (error: unknown) {
      console.error('Error marking marketplace offer as sold:', error);
      setErrorMessage('No se pudo actualizar la oferta. Inténtalo de nuevo.');
    } finally {
      setUpdatingOfferId(null);
    }
  };

  const normalizedSearch = searchQuery.trim().toLocaleLowerCase('es');

    // 1. Primero filtramos por la pestaña seleccionada (Activas o Historial)
  let baseOffers = activeTab === 'activas'
    ? offers.filter(o => o.status === 'Disponible')
    : offers.filter(o => o.status === 'Vendido');

  // 2. Si es Comprador, filtramos solo los productos de su interés
  if (userRole === 'Comprador' && selectedProducts.length > 0) {
    const allowedCropNames = selectedProducts.map(p => p.name.toLocaleLowerCase('es'));
    baseOffers = baseOffers.filter(offer =>
      allowedCropNames.includes(offer.cropName.toLocaleLowerCase('es'))
    );
  }

  // 3. Finalmente, aplicamos el filtro de búsqueda por texto (si lo hay)
  const displayedOffers = (userRole === 'Agricultor' || !normalizedSearch)
    ? baseOffers
    : baseOffers.filter((offer) =>
      offer.cropName.toLocaleLowerCase('es').includes(normalizedSearch) ||
      offer.location.toLocaleLowerCase('es').includes(normalizedSearch)
    );

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-28 pt-20 md:max-w-xl">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-[#28852e]">
          {userRole === 'Agricultor' ? 'Tus publicaciones' : 'Compra directo'}
        </p>
        <h1 className="text-2xl font-extrabold text-[#161d17]">
          {userRole === 'Agricultor' ? 'Mis ofertas' : 'Ofertas de cosecha'}
        </h1>
        <p className="text-base text-[#596557]">
          {userRole === 'Agricultor'
            ? 'Administra tus ofertas y actualiza su disponibilidad.'
            : 'Encuentra productos disponibles y contacta directamente con sus agricultores.'}
        </p>
      </header>

      <div className="flex gap-2 mb-2">
        <button
          onClick={() => setActiveTab('activas')}
          className={`flex-1 py-2 rounded-xl font-bold text-sm transition-colors ${activeTab === 'activas'
            ? 'bg-[#28852e] text-white shadow-md'
            : 'bg-[#e8f0e6] text-[#596557] hover:bg-[#dce6d9]'
            }`}
        >
          Mis Ofertas Activas
        </button>
        <button
          onClick={() => setActiveTab('historial')}
          className={`flex-1 py-2 rounded-xl font-bold text-sm transition-colors ${activeTab === 'historial'
            ? 'bg-[#28852e] text-white shadow-md'
            : 'bg-[#e8f0e6] text-[#596557] hover:bg-[#dce6d9]'
            }`}
        >
          Historial de Ventas
        </button>
      </div>

      {successMessage && (
        <p role="status" className="rounded-xl bg-[#f4fcf2] p-3 text-sm font-semibold text-[#206c25]">
          {successMessage}
        </p>
      )}

      {isLoading && (
        <p role="status" className="rounded-2xl bg-white p-5 text-base font-semibold text-[#596557]">
          Cargando ofertas...
        </p>
      )}

      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-red-50 p-5 text-base font-semibold text-red-800">
          {errorMessage}
        </p>
      )}

      {userRole === 'Comprador' && (
        <label className="block space-y-2">
          <span className="text-sm font-bold text-[#3f4a3c]">Buscar por producto o ubicación</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Ej. Papa o Ica"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-white px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>
      )}

      {!isLoading && !errorMessage && displayedOffers.length === 0 && (
        <div className="rounded-2xl border border-[#dde5db] bg-white p-6 text-center">
          <span className="material-symbols-outlined text-4xl text-[#28852e]">inventory_2</span>
          <p className="mt-2 text-base font-bold">
            {userRole === 'Agricultor'
              ? 'Aún no tienes ofertas publicadas.'
              : normalizedSearch
                ? 'No hay ofertas que coincidan con tu búsqueda.'
                : 'Aún no hay ofertas disponibles.'}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {displayedOffers.map((offer) => (
          <article
            key={offer.id}
            className="rounded-3xl border border-[#dde5db] bg-white p-5 shadow-sm"
          >
            <img
              src={getProductImage(offer)}
              alt={`${offer.cropName} ofrecido por ${offer.farmerName}`}
              loading="lazy"
              className="mb-4 h-44 w-full rounded-2xl object-cover"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/alerta-agro-logo.svg';
              }}
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#28852e]">
                  {userRole === 'Agricultor' ? 'Publicación de cosecha' : 'Cosecha disponible'}
                </p>
                <h2 className="mt-1 text-xl font-extrabold">{offer.cropName}</h2>
              </div>
              <span className="material-symbols-outlined rounded-full bg-[#e8f5e6] p-2 text-[#28852e]">
                potted_plant
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
              <div>
                <dt className="text-sm text-[#6f7a6b]">Cantidad</dt>
                <dd className="text-base font-bold">
                  {offer.quantity.toLocaleString('es-PE')} {offer.unit}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6f7a6b]">Precio por Kg</dt>
                <dd className="text-base font-bold">
                  S/ {offer.expectedPriceKg.toLocaleString('es-PE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[#6f7a6b]">Disponible desde</dt>
                <dd className="text-base font-bold">{formatDate(offer.availableDate)}</dd>
              </div>
              <div>
                <dt className="text-sm text-[#6f7a6b]">Caduca</dt>
                <dd className="text-base font-bold">{formatDate(offer.expirationDate)}</dd>
              </div>
              <div>
                <dt className="text-sm text-[#6f7a6b]">
                  Estado
                </dt>
                <dd className={`text-base font-bold ${offer.status === 'Vendido' ? 'text-[#6f7a6b]' :
                  offer.expirationDate < today() ? 'text-[#b45309]' : 'text-[#206c25]'
                  }`}>
                  {offer.status === 'Vendido'
                    ? 'Vendido'
                    : offer.expirationDate < today() ? 'Vencida' : 'Disponible'}
                </dd>
              </div>
            </dl>

            <p className="mt-3 flex items-center gap-1 text-sm text-[#596557]">
              <span className="material-symbols-outlined text-lg">location_on</span>
              {offer.location}
            </p>
            <div className="mt-3 space-y-1 text-sm text-[#596557]">
              <p className="font-bold text-[#161d17]">{offer.farmerName}</p>
              <p>📞 {formatContactPhone(offer.farmerPhone)}</p>
              {offer.additionalPhone && (
                <p>📞 Alterno: {formatContactPhone(offer.additionalPhone)}</p>
              )}
            </div>

            {userRole === 'Agricultor' ? (
              offer.status === 'Disponible' && (
                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => onEditOffer(offer)}
                    disabled={updatingOfferId !== null}
                    className="min-h-10 flex-1 rounded-xl border border-[#28852e] px-3 text-sm font-bold text-[#206c25] hover:bg-[#28852e]/5 disabled:opacity-60"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMarkAsSold(offer.id)}
                    disabled={updatingOfferId !== null}
                    className="min-h-10 flex-1 rounded-xl bg-[#28852e] px-3 text-sm font-bold text-white hover:bg-[#206c25] disabled:opacity-60"
                  >
                    {updatingOfferId === offer.id ? 'Actualizando...' : 'Marcar como Vendido'}
                  </button>
                </div>
              )
            ) : (
              <a
                href={`https://wa.me/${getWhatsAppPhone(offer.farmerPhone)}?text=${encodeURIComponent(
                  `Hola, estoy interesado en tu oferta de ${offer.cropName} en Alerta Agro.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#28852e] px-4 text-base font-bold text-white transition-colors hover:bg-[#206c25]"
              >
                <span className="material-symbols-outlined text-xl">chat</span>
                Contactar por WhatsApp
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
