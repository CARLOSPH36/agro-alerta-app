import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { lambdaCalculateIncome, lambdaGetProducts } from './lambdaService';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const path = event.resource;
        const method = event.httpMethod;

        // Enrutador básico
        if (path === '/products' && method === 'GET') {
            const response = await lambdaGetProducts();
            return {
                statusCode: response.statusCode,
                headers: response.headers,
                body: JSON.stringify(response.body),
            };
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

