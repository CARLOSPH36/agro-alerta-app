import { Handler } from 'aws-lambda';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { getDocumentProxy } from 'unpdf';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';

// -----------------------------------------------------------------------------
// Configuración
// -----------------------------------------------------------------------------
const TABLE_NAME = process.env.PRECIOS_TABLE || 'Precios';
const REGION_AWS = process.env.AWS_REGION || 'us-east-1';

const ddbClient = new DynamoDBClient({ region: REGION_AWS });
const docClient = DynamoDBDocumentClient.from(ddbClient);

const URL_LISTADO = 'https://www.gob.pe/institucion/midagri/informes-publicaciones?sort_by=recent';
const PATRON_PUBLICACION = /^\/institucion\/midagri\/informes-publicaciones\/\d+-reporte-de-ingreso-y-precios-en-el-gran-mercado-mayorista-de-lima-gmml/;

// -----------------------------------------------------------------------------
// Utilidades
// -----------------------------------------------------------------------------
function getFechaHoy(): string {
  const fecha = new Date();
  const fechaLima = new Date(fecha.toLocaleString('en-US', { timeZone: 'America/Lima' }));
  const dia = String(fechaLima.getDate()).padStart(2, '0');
  const mes = String(fechaLima.getMonth() + 1).padStart(2, '0');
  const anio = fechaLima.getFullYear();
  return `${dia}/${mes}/${anio}`;
}

async function yaExisteEnDynamoDB(productoId: string, fecha: string): Promise<boolean> {
  try {
    const command = new GetCommand({
      TableName: TABLE_NAME,
      Key: { productoId, fecha },
    });
    const response = await docClient.send(command);
    return !!response.Item;
  } catch (error) {
    console.warn(`[DynamoDB] Error verificando existencia:`, error);
    return false;
  }
}

async function obtenerUrlPublicacionActual(): Promise<string | null> {
  console.log(`[Listado] Descargando: ${URL_LISTADO}`);
  const response = await axios.get(URL_LISTADO, {
    timeout: 30000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });

  const $ = cheerio.load(response.data);
  let urlPublicacion: string | null = null;
  $('a').each((_, element) => {
    const href = $(element).attr('href');
    if (!urlPublicacion && href && PATRON_PUBLICACION.test(href)) {
      urlPublicacion = `https://www.gob.pe${href}`;
    }
  });

  console.log(`[Listado] Publicación encontrada: ${urlPublicacion}`);
  return urlPublicacion;
}
async function obtenerUrlPDFMasReciente(): Promise<string | null> {
  const urlIndice = await obtenerUrlPublicacionActual();
  if (!urlIndice) {
    console.warn('[Listado] No se encontró la publicación del GMML.');
    return null;
  }
  try {
    console.log(`[Índice] Descargando página: ${urlIndice}`);
    const response = await axios.get(urlIndice, {
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    const $ = cheerio.load(response.data);
    const enlacesPDF: string[] = [];
    $('a').each((_, element) => {
      const href = $(element).attr('href');
      if (href && href.includes('cdn.www.gob.pe/uploads/document/file/') && href.includes('.pdf')) {
        enlacesPDF.push(href.startsWith('http') ? href : `https://www.gob.pe${href}`);
      }
    });

    if (enlacesPDF.length === 0) {
      console.warn('[Índice] No se encontraron enlaces a PDF.');
      return null;
    }

    const urlReciente = enlacesPDF[0];
    console.log(`[Índice] URL del PDF más reciente: ${urlReciente}`);
    return urlReciente;
  } catch (error: any) {
    console.error('[Índice] Error al obtener la URL del PDF:', error.message);
    return null;
  }
}

/**
 * Extrae texto de un PDF usando pdfjs-dist.
 */
/**
 * Extrae texto de un PDF usando unpdf.
 */
async function extraerTextoPDF(buffer: Buffer): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  let texto = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item: any) => item.str).join(' ');
    texto += strings + '\n';
  }
  return texto;
}
// Productos a extraer (nombre exacto como aparece en el PDF). Solo los vendidos por Kilogramo 1.00.
const PRODUCTOS = [
  'Yuca Amarilla',
  'Zapallo Macre',
  'Maiz Morado',
  'Maiz Marlo/Coronta De Maiz',
  'Camote Amarillo',
  'Camote Morado',
  'Cebolla Cabeza Roja',
  'Frijol Verde Canario',
  'Pallar Verde Serrucho',
  'Papa Amarilla',
  'Papa Blanca',
];

interface PrecioProducto {
  productoId: string;
  productoNombre: string;
  precioHoy: number;
  unidad: string;
  equivalencia: string;
}

function crearProductoId(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extraerPrecios(texto: string): PrecioProducto[] {
  const resultados: PrecioProducto[] = [];

  for (const nombrePdf of PRODUCTOS) {
    const nombre = nombrePdf.split('/')[0].trim(); // "Maiz Marlo/Coronta De Maiz" -> "Maiz Marlo"

    // Nombre + volúmenes (dígitos, ":" y espacios) + Kilogramo 1.00 + precios
    const regex = new RegExp(
      `${escaparRegex(nombrePdf)}\\s+[\\d:\\s]*?Kilogramo\\s+1\\.00\\s+([\\d.\\s]{0,40})`
    );
    const match = texto.match(regex);
    const precios = match ? match[1].match(/\d+\.\d{2}/g) : null;

    if (!precios || precios.length < 2) {
      console.warn(`[Parseo] No se encontró precio por Kilogramo para: ${nombrePdf}`);
      continue;
    }

    const precioHoy = parseFloat(precios[1]); // El segundo precio es "Hoy"
    if (isNaN(precioHoy)) continue;

    resultados.push({
      productoId: crearProductoId(nombre),
      productoNombre: nombre,
      precioHoy,
      unidad: 'Kilogramo',
      equivalencia: '1.00',
    });
  }

  return resultados;
}

async function descargarYParsearPDF(url: string): Promise<string | null> {
  try {
    console.log(`[Descarga] Intentando: ${url}`);
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    const pdfBuffer = Buffer.from(response.data);
    return await extraerTextoPDF(pdfBuffer);
  } catch (error: any) {
    console.warn(`[Error] Falló la descarga de ${url}:`, error.message);
    return null;
  }
}

// -----------------------------------------------------------------------------
// Handler
// -----------------------------------------------------------------------------
export const handler: Handler = async (event, context) => {
  console.log('Iniciando scraping desde PDF del GMML...');

  try {
    const fechaHoy = getFechaHoy();
    console.log(`[Fecha] Hoy es: ${fechaHoy}`);

    const urlPDF = await obtenerUrlPDFMasReciente();
    if (!urlPDF) {
      return {
        statusCode: 500,
        body: JSON.stringify({ message: 'No se pudo encontrar la URL del PDF más reciente.' }),
      };
    }

    const fechaEnUrl = fechaHoy.replace(/\//g, '-');
    if (!urlPDF.includes(`-${fechaEnUrl}.pdf`)) {
      console.warn(`[Saltar] El PDF más reciente no es de hoy (${fechaHoy}): ${urlPDF}`);
      return {
        statusCode: 200,
        body: JSON.stringify({ message: `El PDF de ${fechaHoy} aún no está publicado. No se guardó nada.` }),
      };
    }

    const textoPDF = await descargarYParsearPDF(urlPDF);
    if (!textoPDF) {
      return {
        statusCode: 500,
        body: JSON.stringify({ message: 'No se pudo descargar o parsear el PDF.' }),
      };
    }

    const productos = extraerPrecios(textoPDF);
    if (productos.length === 0) {
      console.error('No se encontró ningún producto en el PDF.');
      return {
        statusCode: 500,
        body: JSON.stringify({ message: 'No se encontró ningún producto en el PDF' }),
      };
    }

    let guardados = 0;
    for (const p of productos) {
      if (await yaExisteEnDynamoDB(p.productoId, fechaHoy)) {
        console.log(`[Saltar] Ya existe ${p.productoId} en ${fechaHoy}.`);
        continue;
      }

      await docClient.send(
        new PutCommand({
          TableName: TABLE_NAME,
          Item: {
            productoId: p.productoId,
            fecha: fechaHoy,
            productoNombre: p.productoNombre,
            unidad: p.unidad,
            equivalencia: p.equivalencia,
            precio_kg: p.precioHoy,
            mercado: 'Lima - GMML',
            actualizadoEn: new Date().toISOString(),
          },
        })
      );
      console.log(`[Éxito] ${p.productoNombre}: S/ ${p.precioHoy}`);
      guardados++;
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Scraping y guardado completados',
        fecha: fechaHoy,
        encontrados: productos.length,
        guardados,
        urlPDF,
      }),
    };
  } catch (error: any) {
    console.error('Error durante el scraping del PDF:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Error al procesar el scraping del PDF',
        error: error.message || String(error),
      }),
    };
  }
};