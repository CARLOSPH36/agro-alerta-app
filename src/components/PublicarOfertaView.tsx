import React, { useEffect, useState } from 'react';
import { fetchUserAttributes } from 'aws-amplify/auth';
import { ActiveScreen, MarketplaceOffer, Product } from '../types';
import { lambdaGetOffers, lambdaPublishOffer, updateOffer } from '../api/lambdaService';

interface PublicarOfertaViewProps {
  onNavigate: (screen: ActiveScreen) => void;
  products: Product[];
  offerToEdit?: MarketplaceOffer | null;
  onOfferSaved?: () => void;
}

const today = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

const defaultExpirationDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

export const PublicarOfertaView: React.FC<PublicarOfertaViewProps> = ({
  onNavigate,
  products,
  offerToEdit,
  onOfferSaved
}) => {
  const [farmerName, setFarmerName] = useState('');
  const [farmerPhone, setFarmerPhone] = useState('');
  const [additionalPhone, setAdditionalPhone] = useState('');
  const [farmerLocation, setFarmerLocation] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [activeOffers, setActiveOffers] = useState<MarketplaceOffer[]>([]);
  const [isLoadingMarketReference, setIsLoadingMarketReference] = useState(true);
  const [marketReferenceError, setMarketReferenceError] = useState<string | null>(null);
  const [cropName, setCropName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<MarketplaceOffer['unit']>('Kg');
  const [expectedPriceKg, setExpectedPriceKg] = useState('');
  const [availableDate, setAvailableDate] = useState(tomorrow);
  const [expirationDate, setExpirationDate] = useState(defaultExpirationDate);
  const [productImageUrl, setProductImageUrl] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (products.length > 0 && !cropName) {
      setCropName(products[0].name);
    }
  }, [products, cropName]);
  // Autocompletar el precio cuando el producto cambie (incluso al cargar la vista)
  useEffect(() => {
    if (cropName && products.length > 0) {
      const selectedProduct = products.find(p => p.name === cropName);
      if (selectedProduct && selectedProduct.currentPrice) {
        setExpectedPriceKg(String(selectedProduct.currentPrice));
      }
    }
  }, [cropName, products]);

  useEffect(() => {
    let isMounted = true;

    if (offerToEdit) {
      setCropName(offerToEdit.cropName);
      setQuantity(String(offerToEdit.quantity));
      setUnit(offerToEdit.unit);
      setExpectedPriceKg(String(offerToEdit.expectedPriceKg));
      setAvailableDate(offerToEdit.availableDate);
      setExpirationDate(offerToEdit.expirationDate);
      setProductImageUrl(offerToEdit.productImageUrl ?? '');
      setFarmerName(offerToEdit.farmerName);
      setFarmerPhone(offerToEdit.farmerPhone);
      setAdditionalPhone(offerToEdit.additionalPhone ?? '');
      setFarmerLocation(offerToEdit.location);
    }

    fetchUserAttributes()
      .then((attributes) => {
        if (!isMounted) return;
        setFarmerName(attributes.name ?? '');
        setFarmerPhone(attributes.phone_number ?? '');
        setFarmerLocation(attributes['custom:location'] ?? '');
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        console.error('Error fetching farmer profile before publishing:', error);
      })
      .finally(() => {
        if (isMounted) setIsLoadingProfile(false);
      });

    return () => {
      isMounted = false;
    };
  }, [offerToEdit]);

  useEffect(() => {
    let isMounted = true;

    lambdaGetOffers()
      .then((response) => {
        if (isMounted) setActiveOffers(response.body);
      })
      .catch((error: unknown) => {
        console.error('Error loading marketplace reference prices:', error);
        if (isMounted) {
          setMarketReferenceError('No se pudo cargar la referencia del mercado.');
        }
      })
      .finally(() => {
        if (isMounted) setIsLoadingMarketReference(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedFarmerPhone = farmerPhone.replace(/\D/g, '');
  const referenceOffers = activeOffers.filter((offer) =>
    offer.cropName === cropName &&
    (!normalizedFarmerPhone || offer.farmerPhone.replace(/\D/g, '') !== normalizedFarmerPhone)
  );
  const referencePrices = referenceOffers.map((offer) => offer.expectedPriceKg);
  const marketPriceStats = referencePrices.length > 0
    ? {
      min: Math.min(...referencePrices),
      average: referencePrices.reduce((sum, price) => sum + price, 0) / referencePrices.length,
      max: Math.max(...referencePrices)
    }
    : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (isLoadingProfile) return;

    const quantityValue = Number(quantity);
    const priceValue = Number(expectedPriceKg);
    if (!Number.isFinite(quantityValue) || quantityValue <= 0 ||
      !Number.isFinite(priceValue) || priceValue <= 0) {
      setErrorMessage('Ingresa una cantidad y un precio mayores que cero.');
      return;
    }
    if (expirationDate < today() || expirationDate < availableDate) {
      setErrorMessage('La fecha de caducidad debe ser igual o posterior a la fecha de disponibilidad y no puede estar vencida.');
      return;
    }

    // 👇 RED DE SEGURIDAD PARA EL ERROR 400 👇
    let safeCropName = cropName;
    if (!safeCropName && products.length > 0) {
      safeCropName = products[0].name; // Toma el primer producto si el estado está vacío
    }
    if (!safeCropName) {
      setErrorMessage('Por favor, selecciona un producto válido.');
      return;
    }
    // 👆 FIN DE LA RED DE SEGURIDAD 👆

    setIsPublishing(true);
    try {
      const offerData = {
        cropName: safeCropName, // <-- Usamos la variable segura
        quantity: quantityValue,
        unit,
        expectedPriceKg: priceValue,
        availableDate,
        expirationDate,
        productImageUrl: productImageUrl.trim() || undefined,
        farmerName,
        farmerPhone,
        additionalPhone: additionalPhone.trim() || undefined,
        location: farmerLocation
      };
      const response = offerToEdit
        ? await updateOffer(offerToEdit.id, offerData)
        : await lambdaPublishOffer(offerData);

      if (response.statusCode !== (offerToEdit ? 200 : 201)) {
        throw new Error(offerToEdit ? 'No se pudo actualizar la oferta.' : 'No se pudo publicar la cosecha.');
      }

      window.alert(offerToEdit ? 'Oferta actualizada correctamente.' : '¡Tu cosecha se publicó correctamente!');
      onOfferSaved?.();
      onNavigate('marketplace');
    } catch (error: unknown) {
      console.error('Error publishing marketplace offer:', error);
      setErrorMessage(
        error instanceof Error ? error.message : 'No se pudo publicar la cosecha. Inténtalo de nuevo.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-28 pt-20 md:max-w-xl">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-[#28852e]">Marketplace</p>
        <h1 className="text-2xl font-extrabold text-[#161d17]">
          {offerToEdit ? 'Editar oferta' : 'Publica tu cosecha'}
        </h1>
        <p className="text-base text-[#596557]">
          Comparte los detalles de tu producto para que los compradores puedan encontrarte.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-[#dde5db] bg-white p-5 shadow-sm"
      >
        <label className="block space-y-2">
          <span className="text-base font-bold">Producto</span>
          <select
            value={cropName}
            onChange={(event) => setCropName(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          >
            {products.map((product) => (
              <option key={product.id} value={product.name}>
                {product.name}
              </option>
            ))}
            {cropName && !products.some((product) => product.name === cropName) && (
              <option value={cropName}>{cropName}</option>
            )}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-2">
            <span className="text-base font-bold">Cantidad</span>
            <input
              type="number"
              min="0.01"
              step="any"
              required
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Ej. 500"
              className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-3 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
            />
          </label>
          <label className="block space-y-2">
            <span className="text-base font-bold">Unidad</span>
            <select
              value={unit}
              onChange={(event) =>
                setUnit(event.target.value === 'Toneladas' ? 'Toneladas' : 'Kg')
              }
              className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-3 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
            >
              <option value="Kg">Kg</option>
              <option value="Toneladas">Toneladas</option>
            </select>
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-base font-bold">Precio por Kg (S/)</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={expectedPriceKg}
            onChange={(event) => setExpectedPriceKg(event.target.value)}
            placeholder="Ej. 1.50"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
          <div className="rounded-xl border border-[#cfe3cb] bg-[#f4fcf2] p-4">
            <p className="text-sm font-bold text-[#206c25]">
              Referencia del mercado (otros agricultores):
            </p>
            {isLoadingMarketReference || isLoadingProfile ? (
              <p className="mt-2 text-sm text-[#596557]">Cargando precios de referencia...</p>
            ) : marketReferenceError ? (
              <p role="alert" className="mt-2 text-sm text-red-800">{marketReferenceError}</p>
            ) : marketPriceStats ? (
              <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-[#6f7a6b]">Mín</dt>
                  <dd className="font-bold text-[#161d17]">
                    S/ {marketPriceStats.min.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6f7a6b]">Prom</dt>
                  <dd className="font-bold text-[#161d17]">
                    S/ {marketPriceStats.average.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6f7a6b]">Máx</dt>
                  <dd className="font-bold text-[#161d17]">
                    S/ {marketPriceStats.max.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-2 text-sm text-[#596557]">
                Aún no hay ofertas de este producto en el mercado
              </p>
            )}
          </div>
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">URL de la foto del producto (opcional)</span>
          <input
            type="url"
            value={productImageUrl}
            onChange={(event) => setProductImageUrl(event.target.value)}
            placeholder="https://ejemplo.com/foto.jpg"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Número adicional de contacto (opcional)</span>
          <input
            type="tel"
            autoComplete="tel"
            value={additionalPhone}
            onChange={(event) => setAdditionalPhone(event.target.value)}
            placeholder="+51 987 654 321"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Fecha de disponibilidad</span>
          <input
            type="date"
            required
            min={offerToEdit ? today() : tomorrow()}
            value={availableDate}
            onChange={(event) => setAvailableDate(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Fecha de caducidad de la oferta</span>
          <input
            type="date"
            required
            min={availableDate > today() ? availableDate : today()}
            value={expirationDate}
            onChange={(event) => setExpirationDate(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        {errorMessage && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
            {errorMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isPublishing || isLoadingProfile}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#28852e] px-5 text-base font-bold text-white transition-colors hover:bg-[#206c25] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-xl">publish</span>
          {isLoadingProfile
            ? 'Cargando perfil...'
            : isPublishing
              ? offerToEdit ? 'Guardando...' : 'Publicando...'
              : offerToEdit ? 'Guardar cambios' : 'Publicar Cosecha'}
        </button>
      </form>

    </section>
  );
};
