
import { Product, LambdaResponse, HistoricalDataSet, AlertNotification } from './types';
import { INITIAL_PRODUCTS, HISTORICAL_PAPA_AMARILLA, MOCK_ALERT } from './data/mockData';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';

// -----------------------------------------------------------------------------
// Configuración de DynamoDB Client
// -----------------------------------------------------------------------------
const TABLE_NAME = process.env.TABLE_NAME || 'Precios';
const REGION_AWS = process.env.AWS_REGION || 'us-east-1';

const ddbClient = new DynamoDBClient({ region: REGION_AWS });
const docClient = DynamoDBDocumentClient.from(ddbClient);

// Simulated AWS DynamoDB / In-Memory State for Serverless Backend
let memoryProducts: Product[] = [...INITIAL_PRODUCTS];
let registeredEmails = new Set<string>(['carlos@alertaagro.pe', 'admin@minagri.gob.pe', 'juan.quispe@vallemantaro.pe']);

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

/**
 * AWS Lambda: GET /api/v1/products
 * Devuelve el catálogo de productos agrícolas con precios oficiales mayoristas desde DynamoDB.
 * En caso de que la tabla esté vacía o falle el escaneo, realiza fallback a INITIAL_PRODUCTS (mockData).
 */
export async function lambdaGetProducts(): Promise<LambdaResponse<Product[]>> {
  const start = performance.now();
  let productsToReturn: Product[] = [];

  try {
    console.log(`Consultando tabla DynamoDB '${TABLE_NAME}'...`);
    const command = new ScanCommand({
      TableName: TABLE_NAME,
    });

    const response = await docClient.send(command);

    if (response.Items && response.Items.length > 0) {
      console.log(`[DynamoDB Scan] Se obtuvieron ${response.Items.length} registros de la base de datos.`);

      productsToReturn = response.Items.map((item) => {
        const id = item.productoId || String(item.id || 'desconocido');
        const nombre = item.productoNombre || item.name || 'Producto';
        const precio = typeof item.precio_kg === 'number' ? item.precio_kg : (item.currentPrice || 0);

        // Buscar si existe una plantilla por id o nombre en INITIAL_PRODUCTS para conservar metadatos UI (imagen, categoría, etc.)
        const matchMock = INITIAL_PRODUCTS.find(
          (p) => p.id === id || p.name.toLowerCase() === nombre.toLowerCase()
        );

        return {
          id: id,
          name: nombre,
          category: matchMock?.category || 'Hortalizas y Tubérculos',
          variety: matchMock?.variety || item.equivalencia || 'Estándar',
          currentPrice: Number(precio.toFixed(2)),
          unit: item.unidad || matchMock?.unit || 'kg',
          status: 'active',
          lastUpdated: item.fecha ? `Fecha SISAP: ${item.fecha}` : 'Hoy',
          market: item.mercado || 'Ica',
          trend: matchMock?.trend || 'stable',
          change24h: matchMock?.change24h || 0,
          minPriceWeek: matchMock?.minPriceWeek || Number((precio * 0.9).toFixed(2)),
          maxPriceWeek: matchMock?.maxPriceWeek || Number((precio * 1.1).toFixed(2)),
          seasonTrend: matchMock?.seasonTrend || 'Estable',
          seasonSeasonality: matchMock?.seasonSeasonality || 'Alta disponibilidad',
          variability: matchMock?.variability || 'Baja',
          notes: item.equivalencia ? `Equivalencia SISAP: ${item.equivalencia}` : (matchMock?.notes || 'Precio oficial reportado por MIDAGRI'),
          imageUrl: matchMock?.imageUrl || 'https://images.unsplash.com/photo-1589927986089-35812388d1f4?auto=format&fit=crop&q=80&w=400',
          isSelected: matchMock?.isSelected ?? true,
        };
      });
    } else {
      console.log('[DynamoDB Scan] Tabla vacía o sin registros. Aplicando fallback a datos simulados (INITIAL_PRODUCTS).');
      productsToReturn = [...INITIAL_PRODUCTS];
    }
  } catch (err) {
    console.error('[DynamoDB Scan Error] Error al escanear DynamoDB, usando fallback:', err);
    productsToReturn = [...INITIAL_PRODUCTS];
  }

  const duration = Math.round(performance.now() - start);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'X-AWS-Serverless-Framework': 'AWS-Lambda-NodeJS-20.x',
      'Access-Control-Allow-Origin': '*'
    },
    body: productsToReturn,
    lambdaMeta: createLambdaMeta('fn_GetProductsCatalog_MINAGRI', duration)
  };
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
  const start = performance.now();
  await new Promise((resolve) => setTimeout(resolve, 150));
  const duration = Math.round(performance.now() - start);

  const total = kilos * pricePerKg;
  const formatted = `S/ ${total.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: {
      kilos,
      pricePerKg,
      totalIncome: total,
      formattedTotal: formatted
    },
    lambdaMeta: createLambdaMeta('fn_CalculateFarmerIncome_Lambda', duration)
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
