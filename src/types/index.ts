export type ProductStatus = 'active' | 'inactive';

export interface Product {
  id: string;
  name: string;
  category: string;
  variety: string;
  currentPrice: number;
  unit: string;
  status: ProductStatus;
  lastUpdated: string;
  market: string;
  trend: 'stable' | 'up' | 'down';
  change24h: number;
  minPriceWeek: number;
  maxPriceWeek: number;
  seasonTrend: string;
  seasonSeasonality: string;
  variability: string;
  notes: string;
  imageUrl: string;
  isSelected?: boolean;
}

export interface PricePoint {
  month: string;
  price: number;
  isMax?: boolean;
  isMin?: boolean;
}

export interface HistoricalDataSet {
  range: '3M' | '6M' | '1A';
  averagePrice: number;
  maxPrice: number;
  minPrice: number;
  comparisonText: string;
  seasonalTrendTitle: string;
  seasonalTrendSub: string;
  variabilityTitle: string;
  variabilitySub: string;
  points: PricePoint[];
}

export interface AlertNotification {
  id: string;
  title: string;
  crop: string;
  percentageChange: number;
  message: string;
  timestamp: string;
  weather: string;
  location: string;
  status: 'unread' | 'read' | 'dismissed';
  currentPrice: number;
  yesterdayPrice: number;
  recommendation: 'Almacenar' | 'Vender' | 'Monitorear';
  recoveryDays: number;
  chartPoints: { label: string; value: number }[];
}

export interface MarketplaceOffer {
  id: string;
  cropName: string;
  quantity: number;
  unit: 'Kg' | 'Toneladas';
  expectedPriceKg: number;
  availableDate: string;
  farmerName: string;
  farmerPhone: string;
  location: string;
  createdAt: string;
}

export interface LambdaResponse<T> {
  statusCode: number;
  headers: Record<string, string>;
  body: T;
  lambdaMeta: {
    requestId: string;
    functionName: string;
    executionTimeMs: number;
    billingDurationMs: number;
    memoryUsedMb: number;
  };
}

export type ActiveScreen = 
  | 'dashboard'     // Mis Precios
  | 'history'       // Detalle De Alerta / Historial de Precios
  | 'calculator'    // Calculadora de Ingresos
  | 'catalog'       // Selecciona tus productos
  | 'alerts'        // Lockscreen and push alerts
  | 'admin'         // Vista de Administrador (CU-13 & CU-14)
  | 'auth'          // Modal de Registro
  | 'publish-offer' // Publicar Oferta de Cosecha
  | 'marketplace';  // Ofertas Marketplace (Compradores/Agricultores)
