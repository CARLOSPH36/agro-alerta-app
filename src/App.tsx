import { useState, useEffect } from 'react';
import { fetchUserAttributes, getCurrentUser, signOut } from 'aws-amplify/auth';
import { Product, ActiveScreen } from './types';
import { INITIAL_PRODUCTS } from './data/mockData';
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

type UserRole = 'Agricultor' | 'Comprador';

const parseUserRole = (value: string | undefined): UserRole | null => {
  switch (value?.trim().toLowerCase()) {
    case 'agricultor':
      return 'Agricultor';
    case 'comprador':
      return 'Comprador';
    default:
      return null;
  }
};

export default function App() {
  // Screen state - default to 'dashboard' ("Mis Precios") as explicitly requested
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);

  const fetchRole = async () => {
    try {
      const attributes = await fetchUserAttributes();
      console.log('ATRIBUTOS DE COGNITO:', attributes);
      const rawRole = attributes['custom:role'];
      const role = parseUserRole(rawRole);

      if (role) {
        console.log("Actualizando estado userRole a:", role);
        setUserRole(role);
      } else {
        setUserRole(null);
        console.error('The authenticated Cognito user has no valid custom:role attribute:', rawRole);
      }
    } catch (error: unknown) {
      setUserRole(null);
      console.error('Error fetching the Cognito user role:', error);
    }
  };

  const handleAuthenticated = () => {
    setIsAuthenticated(true);
    void fetchRole();
  };

  useEffect(() => {
    let isMounted = true;

    getCurrentUser()
      .then(() => {
        if (isMounted) {
          setIsAuthenticated(true);
          void fetchRole();
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setIsAuthenticated(false);
          setUserRole(null);
        }
        if (!(error instanceof Error) || error.name !== 'UserUnAuthenticatedException') {
          console.error('Error checking the current Cognito user:', error);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Products state
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [activeProduct, setActiveProduct] = useState<Product>(INITIAL_PRODUCTS[0]);

  // Load products on mount simulating AWS Lambda cold/warm start
  useEffect(() => {
    async function loadBackendData() {
      try {
        const res = await lambdaGetProducts();
        if (res.body && res.body.length > 0) {
          setProducts(res.body);
          // Keep current selected product or default to Papa Amarilla
          setActiveProduct((prev) => res.body.find((p) => p.id === prev.id) || res.body[0]);
        }
      } catch (err) {
        console.error('Error loading products from AWS Lambda:', err);
      }
    }
    loadBackendData();
  }, []);

  // Update product selection in catalog
  const handleToggleProductSelection = (productId: string) => {
    setProducts((prev) =>
      prev.map((prod) =>
        prod.id === productId ? { ...prod, isSelected: !prod.isSelected } : prod
      )
    );
  };

  // Switch between farmer and admin modes
  const handleToggleAdmin = () => {
    if (isAdminMode) {
      setIsAdminMode(false);
      setActiveScreen('dashboard');
    } else {
      setIsAdminMode(true);
      setActiveScreen('admin');
    }
  };

  const handleNavigate = (screen: ActiveScreen) => {
    if (screen === 'admin') {
      setIsAdminMode(true);
    } else {
      setIsAdminMode(false);
    }
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      setIsAuthenticated(false);
      setUserRole(null);
      setIsAdminMode(false);
      setActiveScreen('dashboard');
    } catch (error: unknown) {
      console.error('Error signing out the Cognito user:', error);
      window.alert('No se pudo cerrar la sesión. Inténtalo de nuevo.');
    }
  };

  // Si no está autenticado, mostramos solo la pantalla de Login/Registro
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f4fcf2] flex items-center justify-center">
        <AuthModals
          isOpen={true} // Forzamos que esté abierto
          onClose={() => {}} // No permitimos cerrar el modal sin loguearse
          onAuthenticated={handleAuthenticated}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4fcf2] text-[#161d17] font-['Plus_Jakarta_Sans',sans-serif] flex flex-col justify-between selection:bg-[#28852e] selection:text-white">
      {/* Top Header */}
      <Header
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        onToggleAdmin={handleToggleAdmin}
        onSignOut={handleSignOut}
        isAdmin={isAdminMode}
        isAuthenticated={isAuthenticated}
        userRole={userRole}
      />

      {/* Main Content View Container */}
      <main className="flex-1 w-full">
        {activeScreen === 'dashboard' && (
          <FarmerDashboard
            products={products}
            activeProduct={activeProduct}
            onSelectProduct={setActiveProduct}
            onNavigate={handleNavigate}
            onOpenRegisterModal={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeScreen === 'history' && (
          <PriceHistory
            product={activeProduct}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'calculator' && (
          <IncomeCalculatorView
            products={products}
            product={activeProduct}
            onSelectProduct={setActiveProduct}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'catalog' && (
          <ProductCatalog
            products={products}
            onToggleProductSelection={handleToggleProductSelection}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'admin' && (
          <AdminCatalogView
            products={products}
            onProductsUpdated={(updated) => {
              setProducts(updated);
              // Update active product reference if changed
              const curr = updated.find((p) => p.id === activeProduct.id);
              if (curr) setActiveProduct(curr);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {activeScreen === 'alerts' && (
          <AlertNotificationView onNavigate={handleNavigate} />
        )}

        {activeScreen === 'publish-offer' && (
          <PublicarOfertaView onNavigate={handleNavigate} />
        )}

        {activeScreen === 'marketplace' && <OfertasMarketplaceView />}
      </main>

      {/* Modal de Registro y Autenticación (para probar CU de registro/login) */}
      <AuthModals
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {/* Fixed Bottom Navigation */}
      <BottomNav
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        unreadAlertsCount={1}
        userRole={userRole}
      />
    </div>
  );
}
