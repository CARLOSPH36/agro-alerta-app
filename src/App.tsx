import { useState, useEffect } from 'react';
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

export default function App() {
  // Screen state - default to 'dashboard' ("Mis Precios") as explicitly requested
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('dashboard');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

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

  return (
    <div className="min-h-screen bg-[#f4fcf2] text-[#161d17] font-['Plus_Jakarta_Sans',sans-serif] flex flex-col justify-between selection:bg-[#28852e] selection:text-white">
      {/* Top Header */}
      <Header
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        onToggleAdmin={handleToggleAdmin}
        isAdmin={isAdminMode}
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
      </main>

      {/* Modal de Registro y Autenticación (para probar CU de registro/login) */}
      <AuthModals
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Fixed Bottom Navigation */}
      <BottomNav
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        unreadAlertsCount={1}
      />
    </div>
  );
}
