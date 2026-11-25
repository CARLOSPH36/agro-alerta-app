import { Handler } from 'aws-lambda';
import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';
import * as cheerio from 'cheerio';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

// -----------------------------------------------------------------------------
// Configuración de DynamoDB
// -----------------------------------------------------------------------------
const TABLE_NAME = process.env.TABLE_NAME || 'Precios';
const REGION_AWS = process.env.AWS_REGION || 'us-east-1';

const ddbClient = new DynamoDBClient({ region: REGION_AWS });
const docClient = DynamoDBDocumentClient.from(ddbClient);

// -----------------------------------------------------------------------------
// Utilidades
// -----------------------------------------------------------------------------
/**
 * Formatea la fecha de ayer al formato dd/mm/aaaa exigido por el SISAP.
 */
function getFechaAyerFormateada(): string {
  const ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  const dia = String(ayer.getDate()).padStart(2, '0');
  const mes = String(ayer.getMonth() + 1).padStart(2, '0');
  const anio = ayer.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

/**
 * Normaliza el nombre del producto a un ID en minúsculas y sin caracteres especiales.
 * Ej: "Camote Amarillo" -> "camote_amarillo"
 */
function generarProductoId(nombreProducto: string): string {
  return nombreProducto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Elimina tildes y diacríticos
    .replace(/[^a-z0-9]+/g, '_')     // Reemplaza no-alfanuméricos por guion bajo
    .replace(/^_+|_+$/g, '');       // Quita guiones iniciales o finales
}

// -----------------------------------------------------------------------------
// Interfaces
// -----------------------------------------------------------------------------
interface ItemPrecio {
  productoId: string;
  productoNombre: string;
  unidad: string;
  equivalencia: string;
  precio_kg: number;
  fecha: string;
  mercado: string;
}

// -----------------------------------------------------------------------------
// Lambda Handler Main
// -----------------------------------------------------------------------------
export const handler: Handler = async (event, context) => {
  console.log('Iniciando proceso de scraping MIDAGRI (SISAP)...');

  // Inicializar Axios habilitado con CookieJar para mantener sesión (PHPSESSID, autentificator)
  const jar = new CookieJar();
  const client = wrapper(
    axios.create({
      jar,
      withCredentials: true,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9',
      },
    })
  );

  // NOTA: SISAP solo publica precios del día anterior.
  // Para pruebas fijamos temporalmente "20/11/2026", en producción se usará getFechaAyerFormateada()
  // Calcular la fecha de ayer dinámicamente
  const ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  const dia = String(ayer.getDate()).padStart(2, '0');
  const mes = String(ayer.getMonth() + 1).padStart(2, '0');
  const anio = ayer.getFullYear();
  const fechaConsulta = `${dia}/${mes}/${anio}`;// getFechaAyerFormateada();

  try {
    // -------------------------------------------------------------------------
    // PASO 1: GET a la página principal para obtener PHPSESSID y autentificator
    // -------------------------------------------------------------------------
    const urlInicial = 'http://sistemas.midagri.gob.pe/sisap/portal2/ciudades/';
    console.log(`[Paso 1] Solicitando URL inicial para cookies: ${urlInicial}`);

    await client.get(urlInicial);
    console.log('[Paso 1] Cookies iniciales obtenidas correctamente.');

    // -------------------------------------------------------------------------
    // PASO 2: GET al endpoint de filtro con parámetros requeridos
    // -------------------------------------------------------------------------
    const urlFiltrar = 'http://sistemas.midagri.gob.pe/sisap/portal2/ciudades/resumenes/filtrar';

    // Parámetros de consulta (Ica = 110000)
    const params = new URLSearchParams();
    params.append('region', '110000'); // Ica
    params.append('variables[]', 'may_precio_prom');
    params.append('fecha', fechaConsulta);
    params.append('productos[]', '0101'); // Camote (puedes agregar más params.append('productos[]', '0102'))
    params.append('periodicidad', 'dia');
    params.append('ajax', 'true');

    console.log(`[Paso 2] Consultando precios para fecha: ${fechaConsulta}...`);
    const responseFiltro = await client.get(urlFiltrar, {
      params,
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
      },
    });

    const htmlContent: string = responseFiltro.data;

    // -------------------------------------------------------------------------
    // PASO 3: Parsear la respuesta HTML con Cheerio
    // -------------------------------------------------------------------------
    console.log('[Paso 3] Parseando respuesta HTML...');
    const $ = cheerio.load(htmlContent);

    // -------------------------------------------------------------------------
    // PASO 4: Extraer filas de la tabla (filas con clase .contenido o tr normales)
    // Structure: <td>Producto</td><td>Unidad</td><td>Equivalencia</td><td>Precio</td>
    // -------------------------------------------------------------------------
    const productosExtraidos: ItemPrecio[] = [];

    // Buscamos prioritariamente tr.contenido o tr de la tabla
    const selectorFilas = $('table tr.contenido').length > 0
      ? 'table tr.contenido'
      : 'table tbody tr, table tr';

    $(selectorFilas).each((_, element) => {
      const columnas = $(element).find('td');

      if (columnas.length >= 4) {
        const productoNombre = $(columnas[0]).text().trim();
        const unidad = $(columnas[1]).text().trim();
        const equivalencia = $(columnas[2]).text().trim();
        const precioTexto = $(columnas[3]).text().trim().replace(',', '.');
        const precioKg = parseFloat(precioTexto);

        if (productoNombre && !isNaN(precioKg)) {
          productosExtraidos.push({
            productoId: generarProductoId(productoNombre),
            productoNombre,
            unidad,
            equivalencia,
            precio_kg: precioKg,
            fecha: fechaConsulta,
            mercado: 'Ica',
          });
        }
      }
    });

    console.log(`[Paso 4] Se encontraron ${productosExtraidos.length} registros válidos.`);

    // -------------------------------------------------------------------------
    // PASO 5: Guardar en DynamoDB
    // -------------------------------------------------------------------------
    console.log(`[Paso 5] Guardando registros en la tabla DynamoDB '${TABLE_NAME}'...`);

    const promesasGuardado = productosExtraidos.map(async (item) => {
      const command = new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          productoId: item.productoId,
          fecha: item.fecha,
          productoNombre: item.productoNombre,
          unidad: item.unidad,
          equivalencia: item.equivalencia,
          precio_kg: item.precio_kg,
          mercado: item.mercado,
          actualizadoEn: new Date().toISOString(),
        },
      });

      return docClient.send(command);
    });

    await Promise.all(promesasGuardado);

    console.log('[Éxito] Proceso completado exitosamente.');

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Scraping y guardado completados con éxito',
        totalRegistros: productosExtraidos.length,
        datos: productosExtraidos,
      }),
    };
  } catch (error: any) {
    console.error('Error durante el flujo de scraping/guardado:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error al procesar el scraping del MIDAGRI',
        error: error.message || String(error),
      }),
    };
  }
};