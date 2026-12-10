import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { lambdaCalculateIncome, lambdaGetProducts } from './lambdaService';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const tableName = process.env.PRECIOS_TABLE;
const offersTableName = process.env.OFERTAS_TABLE || 'Ofertas';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const path = event.resource;
        const method = event.httpMethod;
        const corsHeaders = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token",
            "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT,DELETE"
        };

        if (method === 'OPTIONS') {
            return {
                statusCode: 200,
                headers: corsHeaders,
                body: JSON.stringify({ message: "CORS OK" }),
            };
        }

        // Enrutador básico
        if (path === '/products' && method === 'GET') {
            try {
                const command = new ScanCommand({ TableName: tableName });
                const response = await docClient.send(command);
                const dbProducts = response.Items || [];

                if (dbProducts.length === 0) {
                    const responseMock = await lambdaGetProducts();
                    return {
                        statusCode: responseMock.statusCode,
                        headers: responseMock.headers,
                        body: JSON.stringify(responseMock.body),
                    };
                }

                // Lógica para agrupar y obtener solo el registro MÁS RECIENTE por producto
                const latestProductsMap = new Map();
                dbProducts.forEach(item => {
                    const existing = latestProductsMap.get(item.productoId);
                    // Comparamos fechas para quedarnos con la más nueva
                    if (!existing) {
                        latestProductsMap.set(item.productoId, item);
                    } else {
                        const [d1, m1, y1] = item.fecha.split('/');
                        const [d2, m2, y2] = existing.fecha.split('/');
                        const date1 = new Date(`${y1}-${m1}-${d1}`);
                        const date2 = new Date(`${y2}-${m2}-${d2}`);
                        if (date1 > date2) {
                            latestProductsMap.set(item.productoId, item);
                        }
                    }
                });

                const formattedProducts = Array.from(latestProductsMap.values()).map(item => ({
                    id: item.productoId,
                    name: item.productoNombre || item.productoId,
                    imageUrl: `/productos/${item.productoId}.jpg`,
                    status: "active",
                    category: "Agrícola",
                    currentPrice: item.precio_kg || 0,
                    trend: "stable",
                    change24h: 0,
                    unit: "Kg",
                    isSelected: false,
                    notes: `Mercado: ${item.mercado} | Fecha: ${item.fecha}`,
                    lastUpdated: item.fecha,
                    minPrice: item.precio_kg || 0,
                    maxPrice: item.precio_kg || 0,
                    price7Days: item.precio_kg || 0,
                    priceHistory: [],
                    variation: 0
                }));

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(formattedProducts),
                };
            } catch (error) {
                console.error("Error leyendo de DynamoDB:", error);
                return {
                    statusCode: 500,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Error al obtener los productos" }),
                };
            }
        }
        // --- AQUÍ EMPIEZA EL CÓDIGO NUEVO PARA OFERTAS ---

        // Ruta para obtener ofertas (GET)
        if (path === '/offers' && method === 'GET') {
            try {
                const command = new ScanCommand({ TableName: 'Ofertas' });
                const response = await docClient.send(command);

                // 👇 AQUÍ ESTÁ LA MAGIA: Mapeamos ofertaId a id 👇
                const mappedOffers = (response.Items || []).map(item => ({
                    ...item,
                    id: item.ofertaId
                }));

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(mappedOffers),
                };
            } catch (error) {
                console.error("Error leyendo ofertas:", error);
                return {
                    statusCode: 500,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Error al obtener ofertas" }),
                };
            }
        }

        // Ruta para publicar oferta (POST)
        if (path === '/offers' && method === 'POST') {
            try {
                const body = JSON.parse(event.body || '{}');

                if (!body.cropName || !body.quantity || !body.expectedPriceKg) {
                    return {
                        statusCode: 400,
                        headers: corsHeaders,
                        body: JSON.stringify({ message: "Faltan datos obligatorios" }),
                    };
                }

                const newOffer = {
                    ofertaId: `oferta-${Date.now()}`,
                    ...body,
                    status: 'Disponible',
                    createdAt: new Date().toISOString(),
                };

                const command = new PutCommand({
                    TableName: 'Ofertas',
                    Item: newOffer,
                });

                await docClient.send(command);

                return {
                    statusCode: 201,
                    headers: corsHeaders,
                    body: JSON.stringify(newOffer),
                };
            } catch (error) {
                console.error("Error guardando oferta:", error);
                return {
                    statusCode: 500,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Error al guardar la oferta" }),
                };
            }
        }

        // --- RUTA PARA ACTUALIZAR OFERTA (PUT) ---
        if (path === '/offers' && method === 'PUT') {
            try {
                const body = JSON.parse(event.body || '{}');
                const { ofertaId, ...updateData } = body;

                if (!ofertaId) {
                    return {
                        statusCode: 400,
                        headers: corsHeaders,
                        body: JSON.stringify({ message: "Falta el ofertaId" }),
                    };
                }

                // Armamos la expresión de actualización dinámica
                const updateExpression = Object.keys(updateData)
                    .map(key => `#${key} = :${key}`)
                    .join(', ');

                const expressionAttributeNames = Object.keys(updateData).reduce((acc, key) => {
                    acc[`#${key}`] = key;
                    return acc;
                }, {} as Record<string, string>);

                const expressionAttributeValues = Object.keys(updateData).reduce((acc, key) => {
                    acc[`:${key}`] = updateData[key];
                    return acc;
                }, {} as Record<string, any>);

                const command = new UpdateCommand({
                    TableName: 'Ofertas',
                    Key: { ofertaId },
                    UpdateExpression: `set ${updateExpression}`,
                    ExpressionAttributeNames: expressionAttributeNames,
                    ExpressionAttributeValues: expressionAttributeValues,
                    ReturnValues: "ALL_NEW"
                });

                const response = await docClient.send(command);

                return {
                    statusCode: 200,
                    headers: corsHeaders,
                    body: JSON.stringify(response.Attributes),
                };
            } catch (error) {
                console.error("Error actualizando oferta:", error);
                return {
                    statusCode: 500,
                    headers: corsHeaders,
                    body: JSON.stringify({ message: "Error al actualizar la oferta" }),
                };
            }
        }
        // --- FIN DEL CÓDIGO NUEVO ---


        if (path === '/calculator/income' && method === 'POST') {
            const body = JSON.parse(event.body || '{}');
            const response = await lambdaCalculateIncome(body.kilos, body.pricePerKg);
            return {
                statusCode: response.statusCode,
                headers: response.headers,
                body: JSON.stringify(response.body),
            };
        }

        return {
            statusCode: 404,
            body: JSON.stringify({ message: "Ruta no encontrada" }),
        };

    } catch (error) {
        console.error(error);
        return {
            statusCode: 500,
            body: JSON.stringify({ message: "Error interno" }),
        };
    }
};

