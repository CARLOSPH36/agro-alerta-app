import React, { useState } from 'react';
import { ActiveScreen, MarketplaceOffer } from '../types';
import { lambdaPublishOffer } from '../api/lambdaService';

interface PublicarOfertaViewProps {
  onNavigate: (screen: ActiveScreen) => void;
}

const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};

export const PublicarOfertaView: React.FC<PublicarOfertaViewProps> = ({ onNavigate }) => {
  const [cropName, setCropName] = useState('Papa Amarilla');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState<MarketplaceOffer['unit']>('Kg');
  const [expectedPriceKg, setExpectedPriceKg] = useState('');
  const [availableDate, setAvailableDate] = useState(tomorrow);
  const [isPublishing, setIsPublishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const quantityValue = Number(quantity);
    const priceValue = Number(expectedPriceKg);
    if (!Number.isFinite(quantityValue) || quantityValue <= 0 ||
        !Number.isFinite(priceValue) || priceValue <= 0) {
      setErrorMessage('Ingresa una cantidad y un precio mayores que cero.');
      return;
    }

    setIsPublishing(true);
    try {
      const response = await lambdaPublishOffer({
        cropName,
        quantity: quantityValue,
        unit,
        expectedPriceKg: priceValue,
        availableDate
      });

      if (response.statusCode !== 201) {
        throw new Error('No se pudo publicar la cosecha.');
      }

      window.alert('¡Tu cosecha se publicó correctamente! Ahora verás las ofertas disponibles.');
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
        <h1 className="text-2xl font-extrabold text-[#161d17]">Publica tu cosecha</h1>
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
            <option value="Papa Amarilla">Papa</option>
            <option value="Maíz Choclo">Maíz</option>
            <option value="Espárrago Verde">Espárrago</option>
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
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Fecha de disponibilidad</span>
          <input
            type="date"
            required
            min={tomorrow()}
            value={availableDate}
            onChange={(event) => setAvailableDate(event.target.value)}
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
          disabled={isPublishing}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#28852e] px-5 text-base font-bold text-white transition-colors hover:bg-[#206c25] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-xl">publish</span>
          {isPublishing ? 'Publicando...' : 'Publicar Cosecha'}
        </button>
      </form>

      <button
        type="button"
        onClick={() => onNavigate('marketplace')}
        className="min-h-12 rounded-xl border border-[#28852e] px-5 text-base font-bold text-[#206c25] transition-colors hover:bg-[#28852e]/5"
      >
        Ver ofertas disponibles
      </button>
    </section>
  );
};
