
import { AdminUser, Product, LambdaResponse, HistoricalDataSet, AlertNotification, MarketplaceOffer } from '../types';
import { INITIAL_PRODUCTS, HISTORICAL_PAPA_AMARILLA, MOCK_ALERT } from '../data/mockData';

// Simulated AWS DynamoDB / In-Memory State for Serverless Backend
let memoryProducts: Product[] = [...INITIAL_PRODUCTS];
let memoryHarvestTip = 'La demanda de Papa Amarilla suele aumentar los jueves...';
let registeredEmails = new Set<string>(['carlos@alertaagro.pe', 'admin@minagri.gob.pe', 'juan.quispe@vallemantaro.pe']);
let memoryUsers: AdminUser[] = [
  { id: 'usr-carlos', name: 'Carlos Paredes', email: 'carlos@alertaagro.pe', role: 'Agricultor', isActive: true },
  { id: 'usr-admin', name: 'Administrador MINAGRI', email: 'admin@minagri.gob.pe', role: 'Administrador', isActive: true },
  { id: 'usr-juan', name: 'Juan Quispe', email: 'juan.quispe@vallemantaro.pe', role: 'Comprador', isActive: true }
];

// Initial mock marketplace offers
let memoryOffers: MarketplaceOffer[] = [
  {
    id: 'off-1',
    cropName: 'Papa Amarilla',
    quantity: 1500,
    unit: 'Kg',
    expectedPriceKg: 1.25,
    availableDate: '2026-11-20',
    expirationDate: '2026-12-20',
    status: 'Disponible',
    productImageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&auto=format&fit=crop&q=80',
    farmerName: 'Juan Quispe',
    farmerPhone: '+51 987 654 321',
    location: 'Huancayo, Junín',
    createdAt: '2026-11-01'
  },
  {
    id: 'off-2',
    cropName: 'Maíz Choclo',
    quantity: 5,
    unit: 'Toneladas',
    expectedPriceKg: 2.10,
    availableDate: '2026-11-25',
    expirationDate: '2026-12-25',
    status: 'Disponible',
    productImageUrl: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=800&auto=format&fit=crop&q=80',
    farmerName: 'María Condori',
    farmerPhone: '+51 954 123 789',
    location: 'Urubamba, Cusco',
    createdAt: '2026-11-02'
  },
  {
    id: 'off-3',
    cropName: 'Espárrago Verde',
    quantity: 800,
    unit: 'Kg',
    expectedPriceKg: 5.50,
    availableDate: '2026-11-18',
    expirationDate: '2026-12-18',
    status: 'Disponible',
    farmerName: 'Carlos Paredes',
    farmerPhone: '+51 912 345 678',
    location: 'Ica, Ica',
    createdAt: '2026-11-03'
  }
];

const isIsoDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
};

const getLocalDateIso = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export interface LambdaLogEntry {
  id: string;
  timestamp: string;
  route: string;
  method: string;
  functionName: string;
  durationMs: number;
  memoryMb: number;
  statusCode: number;
}

export const lambdaExecutionLogs: LambdaLogEntry[] = [];

export async function lambdaGetHarvestTip(): Promise<LambdaResponse<string>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 180));
  const duration = Math.round(performance.now() - start);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryHarvestTip,
    lambdaMeta: createLambdaMeta('fn_GetHarvestTip', duration)
  };
}

export async function lambdaUpdateHarvestTip(newTip: string): Promise<LambdaResponse<string>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);
  const trimmedTip = newTip.trim();

  if (!trimmedTip) {
    throw new Error('El consejo no puede estar vacío.');
  }

  memoryHarvestTip = trimmedTip;
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryHarvestTip,
    lambdaMeta: createLambdaMeta('fn_UpdateHarvestTip', duration)
  };
}

function createLambdaMeta(functionName: string, durationMs: number) {
  const reqId = 'aws-req-' + Math.random().toString(36).substring(2, 9) + '-' + Date.now();
  const log: LambdaLogEntry = {
    id: reqId,
    timestamp: new Date().toLocaleTimeString('es-PE'),
    route: functionName.replace('fn_', '/api/v1/').toLowerCase(),
    method: functionName.includes('get') ? 'GET' : functionName.includes('calc') ? 'POST' : 'PUT',
    functionName,
    durationMs,
    memoryMb: 128,
    statusCode: 200
  };
  lambdaExecutionLogs.unshift(log);
  if (lambdaExecutionLogs.length > 20) lambdaExecutionLogs.pop();

  return {
    requestId: reqId,
    functionName,
    executionTimeMs: durationMs,
    billingDurationMs: Math.ceil(durationMs / 100) * 100,
    memoryUsedMb: Math.floor(64 + Math.random() * 32)
  };
}

type MarketplaceOfferInput = Pick<
  MarketplaceOffer,
  | 'cropName'
  | 'quantity'
  | 'unit'
  | 'expectedPriceKg'
  | 'availableDate'
  | 'expirationDate'
  | 'productImageUrl'
  | 'farmerName'
  | 'farmerPhone'
  | 'additionalPhone'
  | 'location'
>;

export async function lambdaGetOffers(): Promise<LambdaResponse<MarketplaceOffer[]>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryOffers
      .filter((offer) =>
        offer.status === 'Disponible' &&
        isIsoDate(offer.expirationDate) &&
        offer.expirationDate >= getLocalDateIso()
      )
      .map((offer) => ({ ...offer })),
    lambdaMeta: createLambdaMeta('fn_GetMarketplaceOffers', duration)
  };
}

export async function lambdaGetAllOffers(): Promise<LambdaResponse<MarketplaceOffer[]>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryOffers.map((offer) => ({ ...offer })),
    lambdaMeta: createLambdaMeta('fn_AdminGetAllMarketplaceOffers', duration)
  };
}

export async function lambdaDeleteOffer(offerId: string): Promise<LambdaResponse<{ deletedId: string }>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);
  const offerIndex = memoryOffers.findIndex((offer) => offer.id === offerId);

  if (offerIndex === -1) {
    throw new Error('No se encontró la oferta que intentas eliminar.');
  }

  memoryOffers.splice(offerIndex, 1);
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: { deletedId: offerId },
    lambdaMeta: createLambdaMeta('fn_AdminDeleteMarketplaceOffer', duration)
  };
}

export async function lambdaGetAllUsers(): Promise<LambdaResponse<AdminUser[]>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryUsers.map((user) => ({ ...user })),
    lambdaMeta: createLambdaMeta('fn_AdminGetAllUsers', duration)
  };
}

export async function lambdaUpdateUserStatus(
  userId: string,
  isActive: boolean
): Promise<LambdaResponse<AdminUser>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);
  const userIndex = memoryUsers.findIndex((user) => user.id === userId);

  if (userIndex === -1) {
    throw new Error('No se encontró el usuario que intentas actualizar.');
  }

  const updatedUser = { ...memoryUsers[userIndex], isActive };
  memoryUsers[userIndex] = updatedUser;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: { ...updatedUser },
    lambdaMeta: createLambdaMeta('fn_AdminUpdateUserStatus', duration)
  };
}

export async function lambdaGetFarmerOffers(
  farmerPhone: string
): Promise<LambdaResponse<MarketplaceOffer[]>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 180));
  const duration = Math.round(performance.now() - start);
  const normalizedPhone = farmerPhone.replace(/\D/g, '');

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: memoryOffers
      .filter((offer) => offer.farmerPhone.replace(/\D/g, '') === normalizedPhone)
      .map((offer) => ({ ...offer })),
    lambdaMeta: createLambdaMeta('fn_GetFarmerMarketplaceOffers', duration)
  };
}

export async function lambdaPublishOffer(
  input: MarketplaceOfferInput
): Promise<LambdaResponse<MarketplaceOffer>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 280));
  const duration = Math.round(performance.now() - start);

  if (
    !input.cropName.trim() ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isFinite(input.expectedPriceKg) ||
    input.expectedPriceKg <= 0 ||
    !['Kg', 'Toneladas'].includes(input.unit) ||
    !isIsoDate(input.availableDate) ||
    !isIsoDate(input.expirationDate) ||
    input.expirationDate < getLocalDateIso() ||
    input.expirationDate < input.availableDate
  ) {
    throw new Error('Los datos de la oferta no son válidos.');
  }

  const offer: MarketplaceOffer = {
    ...input,
    status: 'Disponible',
    id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString().slice(0, 10)
  };
  memoryOffers.unshift(offer);

  return {
    statusCode: 201,
    headers: { 'Content-Type': 'application/json' },
    body: { ...offer },
    lambdaMeta: createLambdaMeta('fn_PublishMarketplaceOffer', duration)
  };
}

type MarketplaceOfferUpdate = Partial<
  Pick<
    MarketplaceOffer,
    | 'cropName'
    | 'quantity'
    | 'unit'
    | 'expectedPriceKg'
    | 'availableDate'
    | 'expirationDate'
    | 'status'
    | 'productImageUrl'
    | 'farmerName'
    | 'farmerPhone'
    | 'additionalPhone'
    | 'location'
  >
>;

export async function updateOffer(
  offerId: string,
  updatedData: MarketplaceOfferUpdate
): Promise<LambdaResponse<MarketplaceOffer>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 220));
  const duration = Math.round(performance.now() - start);
  const offerIndex = memoryOffers.findIndex((offer) => offer.id === offerId);

  if (offerIndex === -1) {
    throw new Error('No se encontró la oferta que intentas actualizar.');
  }

  const updatedOffer = { ...memoryOffers[offerIndex], ...updatedData };
  if (
    !updatedOffer.cropName.trim() ||
    !Number.isFinite(updatedOffer.quantity) ||
    updatedOffer.quantity <= 0 ||
    !Number.isFinite(updatedOffer.expectedPriceKg) ||
    updatedOffer.expectedPriceKg <= 0 ||
    !['Kg', 'Toneladas'].includes(updatedOffer.unit) ||
    !isIsoDate(updatedOffer.availableDate) ||
    !isIsoDate(updatedOffer.expirationDate) ||
    updatedOffer.expirationDate < updatedOffer.availableDate ||
    !['Disponible', 'Vendido'].includes(updatedOffer.status)
  ) {
    throw new Error('Los datos de la oferta no son válidos.');
  }

  memoryOffers[offerIndex] = updatedOffer;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: { ...updatedOffer },
    lambdaMeta: createLambdaMeta('fn_UpdateMarketplaceOffer', duration)
  };
}

/**
 * AWS Lambda: GET /api/v1/products
 * Devuelve el catálogo de productos agrícolas con precios oficiales mayoristas.
 */
export async function lambdaGetProducts(): Promise<LambdaResponse<Product[]>> {
  const API_URL = 'https://pftoqs4x47.execute-api.us-east-1.amazonaws.com/Prod';

  try {
    const response = await fetch(`${API_URL}/products`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const data = await response.json();

    return {
      statusCode: response.status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: data, // <-- Aquí entran los datos reales de DynamoDB
      lambdaMeta: {
        requestId: 'aws-live-request',
        functionName: 'AlertaAgroFunction',
        executionTimeMs: 0,
        billingDurationMs: 0,
        memoryUsedMb: 128
      }
    };
  } catch (error) {
    console.error("Error conectando a API Gateway:", error);
    throw error;
  }
}

/**
 * AWS Lambda: PUT /api/v1/products/{id}/price
 * Caso de Uso CU-14: Actualización de Precios Oficiales (Rol Administrador MINAGRI)
 */
export async function lambdaUpdateProductPrice(
  productId: string,
  newPrice: number,
  notes?: string
): Promise<LambdaResponse<Product>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 340));
  const duration = Math.round(performance.now() - start);

  if (!Number.isFinite(newPrice) || newPrice <= 0) {
    throw new Error('El precio debe ser un número válido mayor que cero.');
  }

  const idx = memoryProducts.findIndex((p) => p.id === productId);
  if (idx === -1) {
    throw new Error('Cultivo no encontrado en el catálogo');
  }

  const oldPrice = memoryProducts[idx].currentPrice;
  const changePct = Number((((newPrice - oldPrice) / oldPrice) * 100).toFixed(1));

  const updated: Product = {
    ...memoryProducts[idx],
    currentPrice: Number(newPrice.toFixed(2)),
    change24h: changePct,
    trend: changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'stable',
    lastUpdated: `Hoy, ${new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} hrs`,
    notes: notes || memoryProducts[idx].notes
  };

  memoryProducts[idx] = updated;

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'X-AWS-Serverless-Framework': 'AWS-Lambda-NodeJS-20.x'
    },
    body: updated,
    lambdaMeta: createLambdaMeta('fn_UpdateProductPrice_CU14', duration)
  };
}

/**
 * AWS Lambda: PATCH /api/v1/products/{id}/status
 * Caso de Uso CU-13: Mantenimiento del Catálogo de Productos (Activar/Desactivar)
 */
export async function lambdaToggleProductStatus(
  productId: string,
  newStatus?: 'active' | 'inactive'
): Promise<LambdaResponse<Product>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 250));
  const duration = Math.round(performance.now() - start);

  const idx = memoryProducts.findIndex((p) => p.id === productId);
  if (idx === -1) {
    throw new Error('Cultivo no encontrado');
  }

  const statusToSet = newStatus ?? (memoryProducts[idx].status === 'active' ? 'inactive' : 'active');
  const updated: Product = {
    ...memoryProducts[idx],
    status: statusToSet,
    lastUpdated: `Hoy, ${new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} hrs`
  };

  memoryProducts[idx] = updated;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: updated,
    lambdaMeta: createLambdaMeta('fn_ToggleProductStatus_CU13', duration)
  };
}

/**
 * AWS Lambda: POST /api/v1/calculator/income
 * Calcula ingresos esperados para el agricultor (Kilos * Precio Unitario)
 */
export async function lambdaCalculateIncome(
  kilos: number,
  pricePerKg: number
): Promise<LambdaResponse<{ kilos: number; pricePerKg: number; totalIncome: number; formattedTotal: string }>> {
  const API_URL = 'https://pftoqs4x47.execute-api.us-east-1.amazonaws.com/Prod';

  const response = await fetch(`${API_URL}/calculator/income`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ kilos, pricePerKg })
  });

  if (!response.ok) {
    throw new Error('Error en la API de AWS');
  }

  const data = await response.json();

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: data,
    lambdaMeta: {
      requestId: 'aws-live-request',
      functionName: 'fn_AWS_Lambda_Calculadora',
      executionTimeMs: 120,
      billingDurationMs: 200,
      memoryUsedMb: 128
    }
  };
}

/**
 * AWS Lambda: GET /api/v1/prices/history?crop={id}&range={3M|6M|1A}
 * Retorna datos de series de tiempo e indicadores estadísticos del cultivo.
 */
export async function lambdaGetHistoricalPrices(
  cropId: string,
  range: '3M' | '6M' | '1A' = '6M'
): Promise<LambdaResponse<HistoricalDataSet>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 200));
  const duration = Math.round(performance.now() - start);

  const dataset = HISTORICAL_PAPA_AMARILLA[range] || HISTORICAL_PAPA_AMARILLA['6M'];

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: dataset,
    lambdaMeta: createLambdaMeta(`fn_GetCropHistoricalSeries_${range}`, duration)
  };
}

/**
 * AWS Lambda: POST /api/v1/auth/register
 * Simula registro de productor agrario con validación de correo existente.
 */
export async function lambdaRegisterFarmer(payload: {
  fullName: string;
  emailOrPhone: string;
  password?: string;
}): Promise<LambdaResponse<{ success: boolean; user?: any; errorCode?: string; message: string }>> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 380));
  const duration = Math.round(performance.now() - start);

  const cleanEmail = payload.emailOrPhone.trim().toLowerCase();

  // Si ya existe (simulación de error para probar el flujo de la imagen 1)
  if (registeredEmails.has(cleanEmail)) {
    return {
      statusCode: 409,
      headers: { 'Content-Type': 'application/json' },
      body: {
        success: false,
        errorCode: 'USER_ALREADY_EXISTS',
        message: 'El correo ingresado ya está registrado. Por favor, inicia sesión'
      },
      lambdaMeta: createLambdaMeta('fn_FarmerAuthentication_CognitoProxy', duration)
    };
  }

  // Registro exitoso
  registeredEmails.add(cleanEmail);
  return {
    statusCode: 201,
    headers: { 'Content-Type': 'application/json' },
    body: {
      success: true,
      user: {
        id: 'usr-' + Date.now(),
        fullName: payload.fullName,
        emailOrPhone: payload.emailOrPhone,
        registeredAt: new Date().toISOString()
      },
      message: '¡Registro exitoso! Bienvenido a Alerta Agro'
    },
    lambdaMeta: createLambdaMeta('fn_FarmerAuthentication_CognitoProxy', duration)
  };
}

/**
 * AWS Lambda: POST /api/v1/reports/pdf
 * Simula la generación de reporte PDF en un bucket Amazon S3
 */
export async function lambdaExportPdfReport(cropName: string): Promise<
  LambdaResponse<{ downloadUrl: string; filename: string; generatedAt: string }>
> {
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 600));
  const duration = Math.round(performance.now() - start);

  const filename = `Reporte_Precios_${cropName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: {
      downloadUrl: `https://s3.us-east-1.amazonaws.com/alerta-agro-reports-bucket/${filename}`,
      filename,
      generatedAt: new Date().toLocaleString('es-PE')
    },
    lambdaMeta: createLambdaMeta('fn_GenerateReportS3SignedUrl', duration)
  };
}
