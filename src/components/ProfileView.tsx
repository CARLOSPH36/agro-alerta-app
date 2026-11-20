import React, { useEffect, useState } from 'react';
import { fetchUserAttributes, updateUserAttributes } from 'aws-amplify/auth';
import { ActiveScreen } from '../types';

const LOCATION_ERROR = 'No pudimos obtener tu ubicación. Escríbela manualmente';

interface ProfileViewProps {
  onNavigate: (screen: ActiveScreen) => void;
}

interface ReverseGeocodeResponse {
  address?: {
    city?: string;
    state?: string;
  };
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onNavigate }) => {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [location, setLocation] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    fetchUserAttributes()
      .then((attributes) => {
        if (!isMounted) return;
        const savedPhone = attributes.phone_number ?? '';
        setFullName(attributes.name ?? '');
        setPhoneNumber(savedPhone.replace(/^\+51/, '').replace(/\D/g, '').slice(0, 9));
        setLocation(attributes['custom:location'] ?? '');
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setErrorMessage('No se pudo cargar tu perfil. Inténtalo de nuevo.');
        }
        console.error('Error fetching user profile attributes:', error);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleUseCurrentLocation = () => {
    setErrorMessage(null);
    setNoticeMessage(null);

    if (!navigator.geolocation) {
      setErrorMessage(LOCATION_ERROR);
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const query = new URLSearchParams({
            format: 'json',
            lat: String(coords.latitude),
            lon: String(coords.longitude)
          });
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?${query.toString()}`,
            { headers: { 'Accept-Language': 'es' } }
          );
          if (!response.ok) throw new Error(`Reverse geocoding failed: ${response.status}`);

          const result = await response.json() as ReverseGeocodeResponse;
          const resolvedLocation = result.address?.city || result.address?.state;
          if (!resolvedLocation) throw new Error('No city or state found for current coordinates');

          setLocation(resolvedLocation);
        } catch (error: unknown) {
          console.error('Error resolving current location:', error);
          setErrorMessage(LOCATION_ERROR);
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        console.error('Error obtaining browser geolocation:', error);
        setErrorMessage(LOCATION_ERROR);
        setIsLocating(false);
      }
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);

    if (!/^9\d{8}$/.test(phoneNumber)) {
      setErrorMessage('Ingresa un número de celular válido de 9 dígitos que empiece con 9.');
      return;
    }

    setIsSaving(true);
    try {
      await updateUserAttributes({
        userAttributes: {
          name: fullName.trim(),
          phone_number: `+51${phoneNumber}`,
          'custom:location': location.trim()
        }
      });
      window.alert('Perfil actualizado correctamente');
      onNavigate('dashboard');
    } catch (error: unknown) {
      console.error('Error updating user profile attributes:', error);
      setErrorMessage('No se pudieron guardar los cambios. Inténtalo de nuevo.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pb-28 pt-20 md:max-w-xl">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-wide text-[#28852e]">Mi cuenta</p>
        <h1 className="text-2xl font-extrabold text-[#161d17]">Perfil de Usuario</h1>
        <p className="text-base text-[#596557]">Mantén actualizados tus datos de contacto y ubicación.</p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl border border-[#dde5db] bg-white p-5 shadow-sm">
        <label className="block space-y-2">
          <span className="text-base font-bold">Nombre completo</span>
          <input
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Número de celular</span>
          <input
            type="tel"
            autoComplete="tel-national"
            inputMode="numeric"
            maxLength={9}
            pattern="9[0-9]{8}"
            required
            value={phoneNumber}
            onChange={(event) => setPhoneNumber(event.target.value.replace(/\D/g, '').slice(0, 9))}
            placeholder="9XXXXXXXX"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
          <span className="block text-sm text-[#596557]">Debe tener 9 dígitos y empezar con 9.</span>
        </label>

        <label className="block space-y-2">
          <span className="text-base font-bold">Ubicación</span>
          <input
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Ciudad o región"
            className="min-h-12 w-full rounded-xl border border-[#cbd6c8] bg-[#fbfdf9] px-4 text-base outline-none focus:border-[#28852e] focus:ring-2 focus:ring-[#28852e]/20"
          />
        </label>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="min-h-12 w-full rounded-xl border border-[#28852e] px-4 text-base font-bold text-[#206c25] transition-colors hover:bg-[#28852e]/5 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLocating ? 'Obteniendo ubicación...' : '📍 Usar mi ubicación actual'}
        </button>

        {errorMessage && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
            {errorMessage}
          </p>
        )}
        {noticeMessage && (
          <p role="status" className="rounded-xl bg-[#f4fcf2] p-3 text-sm font-semibold text-[#206c25]">
            {noticeMessage}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading || isSaving}
          className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#28852e] px-5 text-base font-bold text-white transition-colors hover:bg-[#206c25] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? 'Guardando...' : isLoading ? 'Cargando perfil...' : 'Guardar cambios'}
        </button>
      </form>
    </section>
  );
};
