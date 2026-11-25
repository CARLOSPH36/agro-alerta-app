import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { lambdaCalculateIncome, lambdaGetProducts } from './lambdaService';
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const tableName = process.env.PRECIOS_TABLE;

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
                // Escanear la tabla de DynamoDB
                const command = new ScanCommand({ TableName: tableName });
                const response = await docClient.send(command);

                // Formatear los datos para el frontend
                const dbProducts = response.Items || [];

                // Si la tabla está vacía, devolvemos los datos de prueba (mock)
                if (dbProducts.length === 0) {
                    const responseMock = await lambdaGetProducts(); // Tu función anterior
                    return {
                        statusCode: responseMock.statusCode,
                        headers: responseMock.headers,
                        body: JSON.stringify(responseMock.body),
                    };
                }

                // Mapear los datos de DynamoDB al formato de la app
                const formattedProducts = dbProducts.map(item => ({
                    id: item.productoId,
                    name: item.productoNombre || item.productoId,
                    category: "Agrícola",
                    currentPrice: item.precio_kg || 0,
                    trend: "stable",
                    change24h: 0,
                    unit: "Kg",
                    isSelected: true,
                    notes: `Mercado: ${item.mercado}`,
                    lastUpdated: item.fecha,
                    // 👇 AGREGAMOS ESTOS CAMPOS POR DEFECTO PARA EVITAR EL CRASH 👇
                    minPrice: item.precio_kg || 0,
                    maxPrice: item.precio_kg || 0,
                    price7Days: item.precio_kg || 0,
                    priceHistory: [], // Arreglo vacío para que los gráficos no fallen
                    variation: 0
                }));

                return {
                    statusCode: 200,
                    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
                    body: JSON.stringify(formattedProducts),
                };
            } catch (error) {
                console.error("Error leyendo de DynamoDB:", error);
                return {
                    statusCode: 500,
                    body: JSON.stringify({ message: "Error al obtener los productos" }),
                };
            }
        }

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

