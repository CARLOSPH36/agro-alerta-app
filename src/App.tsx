import { useState, useEffect } from 'react';
import { fetchUserAttributes, getCurrentUser, signOut, updateUserAttributes } from 'aws-amplify/auth';
import { Product, ActiveScreen, MarketplaceOffer, UserRole } from './types';
import { lambdaGetProducts } from './api/lambdaService';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { FarmerDashboard } from './components/FarmerDashboard';
import { PriceHistory } from './components/PriceHistory';
import { ProductCatalog } from './components/ProductCatalog';
import { AdminCatalogView } from './components/AdminCatalogView';
import { AlertNotificationView } from './components/AlertNotificationView';
import { IncomeCalculatorView } from './components/IncomeCalculatorView';
import { AuthModals } from './components/AuthModals';
import { PublicarOfertaView } from './components/PublicarOfertaView';
import { OfertasMarketplaceView } from './components/OfertasMarketplaceView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboardView } from './components/AdminDashboardView';

const parseUserRole = (value: string | undefined): UserRole | null => {
  switch (value?.trim().toLowerCase()) {
    case 'agricultor':
      return 'Agricultor';
    case 'comprador':
      return 'Comprador';
    case 'administrador':
      return 'Administrador';
    default:
      return null;
  }
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [isRoleLoaded, setIsRoleLoaded] = useState<boolean>(false);
  const [offerToEdit, setOfferToEdit] = useState<MarketplaceOffer | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const fetchRole = async (initialScreen: ActiveScreen = 'dashboard') => {
    try {
      const attributes = await fetchUserAttributes();
      const rawRole = attributes['custom:role'];
      const role = parseUserRole(rawRole);



      if (role) {
        setUserRole(role);
        setActiveScreen(role === 'Administrador' ? 'adminDashboard' : initialScreen);
      } else {
        setUserRole(null);
        console.error('The authenticated Cognito user has no valid custom:role attribute:', rawRole);
      }
    } catch (error: unknown) {
      setUserRole(null);
      console.error('Error fetching the Cognito user role:', error);
    } finally {
      setIsRoleLoaded(true);
    }
  };

  const handleAuthenticated = (initialScreen: ActiveScreen = 'dashboard') => {
    setIsAuthenticated(true);
    setIsRoleLoaded(false);
    void fetchRole(initialScreen);
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    async function loadBackendData() {
      try {
        const res = await lambdaGetProducts();
        if (!res.body || res.body.length === 0) {
          setProducts([]);
          setActiveProduct(null);
          return;
        }

        let selectedIds: string[] = [];
        try {
          const attributes = await fetchUserAttributes();
          const savedProductsStr = attributes['custom:productos'];

          // 👇 AGREGA ESTA LÍNEA PARA DEBUGUEAR 👇
          console.log("ATRIBUTOS DE COGNITO (Productos):", attributes);

          if (savedProductsStr) {
            selectedIds = JSON.parse(savedProductsStr);
          }
        } catch (cognitoError) {
          console.warn("No se pudo leer la selección de Cognito:", cognitoError);
        }

        const productsWithSelection = res.body.map(p => ({
          ...p,
          isSelected: selectedIds.length > 0 ? selectedIds.includes(p.id) : p.isSelected
        }));

        setProducts(productsWithSelection);
        const firstSelected = productsWithSelection.find(p => p.isSelected);
        setActiveProduct(firstSelected || productsWithSelection[0]);

      } catch (err) {
        console.error('Error cargando datos del backend:', err);
        setProducts([]);
        setActiveProduct(null);
      }
    }

      loadBackendData();
  }, [isAuthenticated]); // <-- Esta línea debe quedar limpia, sin texto raro al lado

  // Sincronizar el producto activo cuando cambia la selección en la pestaña Productos
  useEffect(() => {
    const selectedProducts = products.filter(p => p.isSelected);

    if (selectedProducts.length > 0) {
      // Si el producto activo actual ya no está seleccionado, cambiamos al primero de los seleccionados
      if (!activeProduct || !selectedProducts.some(p => p.id === activeProduct.id)) {
        setActiveProduct(selectedProducts[0]);
      }
    } else {
      // Si no hay nada seleccionado, mostramos el primero de la lista general para no dejar la pantalla en blanco
      if (!activeProduct && products.length > 0) {
        setActiveProduct(products[0]);
      }
    }
  }, [products, activeProduct]);

  const handleToggleProductSelection = async (productId: string) => {
    // Actualizamos el estado local
    const updated = products.map((prod) =>
      prod.id === productId ? { ...prod, isSelected: !prod.isSelected } : prod
    );
    setProducts(updated);

    // Guardamos en Cognito
    try {
      const selectedIds = updated.filter(p => p.isSelected).map(p => p.id);
      await updateUserAttributes({
        userAttributes: {
          'custom:productos': JSON.stringify(selectedIds)
        }
      });
    } catch (err) {
      console.error("Error guardando productos en Cognito:", err);
    }
  };

  const handleNavigate = (screen: ActiveScreen) => {
    const isAdminDestination = screen === 'admin' ||
      screen === 'adminDashboard' ||
      screen === 'adminUsers' ||
      screen === 'adminProducts' ||
      screen === 'adminOffers' ||
      screen === 'adminTip';
    const destination = isAdminDestination && userRole !== 'Administrador'
      ? 'dashboard'
      : userRole === 'Administrador' && screen === 'dashboard'
        ? 'adminDashboard'
        : screen;
    if (screen !== 'publish-offer') {
      setOfferToEdit(null);
    }
    setActiveScreen(destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditOffer = (offer: MarketplaceOffer) => {
    setOfferToEdit(offer);
    setActiveScreen('publish-offer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await signOut({ global: true }); // Cierra sesión globalmente
      setIsAuthenticated(false);
      setUserRole(null);
      setIsRoleLoaded(false);
      setActiveScreen('dashboard');
      setOfferToEdit(null); // Limpiamos cualquier oferta pendiente
    } catch (error: unknown) {
      console.error('Error signing out the Cognito user:', error);
      // Forzamos la limpieza local incluso si falla en AWS
      setIsAuthenticated(false);
      setUserRole(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f4fcf2] flex items-center justify-center">
        <AuthModals
          isOpen={true}
          onClose={() => { }}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4fcf2] text-[#161d17] font-['Plus_Jakarta_Sans',sans-serif] flex flex-col justify-between selection:bg-[#28852e] selection:text-white">
      <Header
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        onSignOut={handleSignOut}
        isAdmin={userRole === 'Administrador'}
        isAuthenticated={isAuthenticated}
        userRole={userRole}
      />

      <main className="flex-1 w-full">
        {!isRoleLoaded && (
          <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-6 pt-20 text-center">
            <p role="status" className="text-base font-semibold text-[#596557]">Cargando tu perfil...</p>
          </div>
        )}

        {isRoleLoaded && userRole === null && (
          <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-6 pt-20 text-center">
            <p role="alert" className="text-base font-semibold text-red-800">
              No se pudo obtener un rol válido para tu cuenta. Cierra sesión e inténtalo de nuevo.
            </p>
          </div>
        )}

        {isRoleLoaded && userRole !== null && activeScreen === 'dashboard' && activeProduct !== null && (
          <FarmerDashboard
            products={products.filter(p => p.isSelected)}
            activeProduct={activeProduct}
            onSelectProduct={setActiveProduct}
            onNavigate={handleNavigate}
          />
        )}

        {isRoleLoaded && activeScreen === 'history' && activeProduct !== null && (
          <PriceHistory
            product={activeProduct}
            onNavigate={handleNavigate}
          />
        )}

        {isRoleLoaded && activeScreen === 'calculator' && activeProduct !== null && (
          <IncomeCalculatorView
            products={products}
            product={activeProduct}
            onSelectProduct={setActiveProduct}
            onNavigate={handleNavigate}
          />
        )}
        {isRoleLoaded && activeScreen === 'catalog' && (
          <ProductCatalog
            products={products}
            onToggleProductSelection={handleToggleProductSelection}
            onNavigate={handleNavigate}
          />
        )}

        {isRoleLoaded && userRole === 'Administrador' && activeScreen === 'admin' && (
          <AdminCatalogView
            products={products}
            onProductsUpdated={(updated) => {
              setProducts(updated);
              // Fix: Validar que activeProduct no sea null
              const curr = activeProduct ? updated.find((p) => p.id === activeProduct.id) : null;
              if (curr) setActiveProduct(curr);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {isRoleLoaded && userRole === 'Administrador' && [
          'adminDashboard',
          'adminUsers',
          'adminProducts',
          'adminOffers',
          'adminTip'
        ].includes(activeScreen) && (
            <AdminDashboardView
              activeScreen={activeScreen}
              products={products}
              onProductsUpdated={(updated) => {
                setProducts(updated);
                // Fix: Validar que activeProduct no sea null
                const curr = activeProduct ? updated.find((p) => p.id === activeProduct.id) : null;
                if (curr) setActiveProduct(curr);
              }}
              onNavigate={handleNavigate}
            />
          )}

        {isRoleLoaded && activeScreen === 'alerts' && (
          <AlertNotificationView onNavigate={handleNavigate} />
        )}

        {isRoleLoaded && activeScreen === 'publish-offer' && (
          <PublicarOfertaView
            onNavigate={handleNavigate}
            offerToEdit={offerToEdit}
            onOfferSaved={() => setOfferToEdit(null)}
            products={products.filter(p => p.isSelected)} // <-- AQUÍ ESTÁ LA MAGIA
          />
        )}

        {isRoleLoaded && userRole !== null && activeScreen === 'marketplace' && (
          <OfertasMarketplaceView
            userRole={userRole}
            onEditOffer={handleEditOffer}
            selectedProducts={products.filter(p => p.isSelected)}
          />
        )}

        {isRoleLoaded && activeScreen === 'profile' && <ProfileView onNavigate={handleNavigate} />}
      </main>

      {isRoleLoaded && userRole !== null && (
        <BottomNav
          activeScreen={activeScreen}
          onNavigate={handleNavigate}
          unreadAlertsCount={1}
          userRole={userRole}
        />
      )}
    </div>
  );
}