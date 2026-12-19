# Alerta Agro

Plataforma web progresiva (PWA) de alerta temprana de precios y comercialización agrícola para agricultores de Ica.

**Demo en vivo:** https://agro-alerta-app.vercel.app/

## ¿Qué problema resuelve?

La información de precios del mercado mayorista existe, pero está dispersa en PDF y portales técnicos, así que el agricultor decide a ciegas. Alerta Agro la centraliza y la convierte en información accionable.

## Funcionalidades

- Dashboard de precios del día por producto, con semáforo verde, amarillo y rojo.
- Historial de precios y tendencias.
- Alertas automáticas por correo cuando el precio cae bruscamente.
- Calculadora de ingresos.
- Catálogo de productos y vista administrativa.
- Marketplace: el agricultor publica su cosecha y el comprador lo contacta por WhatsApp.
- Registro, inicio de sesión y acceso por roles.

## Arquitectura

Arquitectura serverless en AWS:















| Componente | Función |
|---|---|
| React + TypeScript (Vite) | Frontend PWA, desplegado en Vercel |
| Amazon API Gateway | Endpoints REST |
| AWS Lambda | Lógica de negocio y scraper de precios del MIDAGRI |
| DynamoDB | Precios, ofertas y preferencias de usuario |
| Amazon Cognito | Registro, autenticación y roles |
| EventBridge | Ejecución programada de la descarga diaria de precios |
| Amazon SES | Envío de alertas por correo electrónico |

## Stack

React 19, TypeScript, Vite, Tailwind CSS, Recharts, AWS Amplify (Cognito), AWS Lambda, DynamoDB.

## Estructura del repositorio

| Carpeta | Contenido |
|---|---|
| `src/` | Código del frontend |
| `backend-lambda/backend-agro/` | Funciones Lambda (API y scraper de precios) |
| `infra/` | Infraestructura |
| `docs/` | Documentación de análisis y diseño (diagramas UML) |
| `app/`, `backend/` | Documentación por componente |

## Ejecutar en local

Requisitos: Node.js 20 y npm.

```bash
npm install
npm run dev      # servidor de desarrollo en http://localhost:3000
```

Otros comandos:

```bash
npm run build    # compilación de producción
npm run preview  # vista previa de la compilación
npm run lint     # verificación de tipos con TypeScript
```

### Variables de entorno

Crea un archivo `.env.local` en la raíz con los datos de tu User Pool de Cognito:
VITE_AWS_USER_POOL_ID=<tu-user-pool-id>
VITE_AWS_USER_POOL_CLIENT_ID=<tu-app-client-id>

Variables de las funciones Lambda:

| Variable | Uso |
|---|---|
| `PRECIOS_TABLE` | Tabla de precios en DynamoDB |
| `OFERTAS_TABLE` | Tabla de ofertas del marketplace |
| `PREFERENCIAS_TABLE` | Preferencias de alertas por usuario |
| `USER_POOL_ID` | User Pool de Cognito |
| `REMITENTE_ALERTAS` | Correo remitente de las alertas |
| `UMBRAL_ALERTA_PCT` | Porcentaje de caída que dispara una alerta (por defecto 10) |

## Contexto

Proyecto del Diplomado en Innovación e Integración Tecnológica (IEST Cibertec, 2026).
