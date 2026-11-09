import React, { useEffect, useState } from 'react';
import { MarketplaceOffer } from '../types';
import { lambdaGetOffers } from '../api/lambdaService';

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

export const OfertasMarketplaceView: React.FC = () => {
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [visibleContacts, setVisibleContacts] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let isMounted = true;

    lambdaGetOffers()
      .then((response) => {
        if (isMounted) setOffers(response.body);
      })
      .catch((error: unknown) => {
        console.error('Error loading marketplace offers:', error);
        if (isMounted) {
          setErrorMessage('No se pudieron cargar las ofertas. Inténtalo de nuevo.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const toggleContact = (offerId: string) => {
    setVisibleContacts((current) => {
      const next = new Set(current);
      if (next.has(offerId)) next.delete(offerId);
      else next.add(offerId);
      return next;
    });
  };

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-28 pt-20 md:max-w-xl">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-[#28852e]">Compra directo</p>
        <h1 className="text-2xl font-extrabold text-[#161d17]">Ofertas de cosecha</h1>
        <p className="text-base text-[#596557]">
          Encuentra productos disponibles y contacta directamente con sus agricultores.
        </p>
      </header>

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

      {!isLoading && !errorMessage && offers.length === 0 && (
        <div className="rounded-2xl border border-[#dde5db] bg-white p-6 text-center">
          <span className="material-symbols-outlined text-4xl text-[#28852e]">inventory_2</span>
          <p className="mt-2 text-base font-bold">Aún no hay ofertas publicadas.</p>
        </div>
      )}

      <div className="space-y-4">
        {offers.map((offer) => (
          <article
            key={offer.id}
            className="rounded-3xl border border-[#dde5db] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#28852e]">Cosecha disponible</p>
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
                <dt className="text-sm text-[#6f7a6b]">Agricultor</dt>
                <dd className="text-base font-bold">{offer.farmerName}</dd>
              </div>
            </dl>

            <p className="mt-3 flex items-center gap-1 text-sm text-[#596557]">
              <span className="material-symbols-outlined text-lg">location_on</span>
              {offer.location}
            </p>

            <button
              type="button"
              onClick={() => toggleContact(offer.id)}
              aria-expanded={visibleContacts.has(offer.id)}
              className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#28852e] px-4 text-base font-bold text-white transition-colors hover:bg-[#206c25]"
            >
              <span className="material-symbols-outlined text-xl">
                {visibleContacts.has(offer.id) ? 'call_end' : 'call'}
              </span>
              {visibleContacts.has(offer.id) ? 'Ocultar teléfono' : 'Contactar Agricultor'}
            </button>
            {visibleContacts.has(offer.id) && (
              <p className="mt-3 rounded-xl bg-[#f4fcf2] p-3 text-center text-base font-bold text-[#206c25]">
                Teléfono: {offer.farmerPhone}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
