# Guía del proyecto: Agro Alerta

## 1. Descripción general

Agro Alerta es una aplicación web orientada a la gestión y visualización de precios agrícolas en tiempo real. El objetivo principal es permitir a agricultores, analistas y administradores consultar precios por producto, seguir tendencias, revisar historial, configurar alertas y calcular proyecciones de ingresos.

La interfaz está construida como un dashboard de monitoreo con diferentes vistas, incluyendo:

- Dashboard principal de precios
- Historial de precios por producto
- Calculadora de ingresos
- Catálogo de productos
- Alertas de mercado
- Vista administrativa del catálogo
- Flujo de autenticación/registro

---

## 2. Stack tecnológico

### Stack principal

| Tecnología | Versión | Uso principal |
| --- | --- | --- |
| React | 19.0.1 | UI principal del proyecto |
| React DOM | 19.0.1 | Renderizado del cliente |
| TypeScript | 7.0.2 | Tipado y seguridad del código |
| Vite | 8.3.x (validado en 8.3.5) | Bundler y servidor de desarrollo |
| @vitejs/plugin-react | 6.1.1 | Integración de React con Vite |
| Recharts | 3.10.1 | Gráficos y visualizaciones de precios |
| Express | 4.21.2 | Servidor HTTP / integración backend ligera |
| Lucide React | 0.546.0 | Iconografía |
| Motion | 12.23.24 | Animaciones |
| Tailwind CSS | 4.3.3 | Estilos rápidos y consistentes |
| @tailwindcss/vite | 4.3.3 | Integración de Tailwind con Vite |
| @google/genai | 2.4.0 | Acceso a servicios de IA/Google GenAI |
| dotenv | 17.2.3 | Variables de entorno |

### Entorno de ejecución

| Herramienta | Versión | Observación |
| --- | --- | --- |
| Node.js | 20.20.2 | Entorno validado para este proyecto |
| npm | 10.8.2 / 9.9.4 | Se recomienda usar npm 9 para evitar conflictos de resolución |
| react-is | 19.3.1 | Dependencia requerida por Recharts con React 19 |

> En este proyecto se validó la instalación con npm 9 usando compatibilidad legacy por conflictos de dependencias entre paquetes del ecosistema Vite/Recharts.

---

## 3. Estructura del proyecto

```text
alerta-agro---sistema-de-precios-agrícolas/
├── documents/
│   └── README.md
├── src/
│   ├── api/
│   ├── components/
│   ├── data/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
├── bun.lock
├── node_modules/
└── dist/
```

### Descripción de carpetas importantes

- src/App.tsx: enrutamiento principal de vistas y estado global
- src/components: pantallas y componentes de la interfaz
- src/data: datos mock y modelos iniciales
- src/types: tipos TypeScript del dominio
- src/api: servicio de integración con backend/lambda
- documents: documentación del proyecto

---

## 4. Requisitos previos

Antes de ejecutar el proyecto, asegúrate de tener instalado lo siguiente:

- Node.js 20.x o superior
- npm 9.x o 10.x
- Git
- Un navegador moderno (Chrome, Edge o Firefox)

---

## 5. Guía de instalación y ejecución

### 5.1 Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd alerta-agro---sistema-de-precios-agrícolas
```

### 5.2 Instalar dependencias

En este proyecto, la forma más estable de instalar las dependencias fue la siguiente:

```bash
rm -rf node_modules package-lock.json
npx npm@9 install --legacy-peer-deps
npm install react-is@^19.0.1
```

Esto evita los conflictos de resolución de peer dependencies entre Vite, esbuild y React 19 / Recharts en este entorno.

### 5.3 Ejecutar la aplicación en modo desarrollo

```bash
npm run dev -- --host 0.0.0.0
```

La aplicación se abrirá normalmente en:

```text
http://localhost:3000
```

### 5.4 Generar build de producción

```bash
npm run build
```

Esto genera una versión compilada dentro de la carpeta `dist/`.

### 5.5 Vista previa del build

```bash
npm run preview
```

---

## 6. Variables de entorno

El repositorio incluye un archivo `.env.example`. Si la aplicación o algún servicio de IA requiere clave o configuración adicional, se recomienda copiar este ejemplo y crear un archivo `.env.local` con los valores reales.

Ejemplo:

```bash
cp .env.example .env.local
```

Luego completar las variables requeridas conforme al entorno de cada desarrollador.

---

## 7. Comandos útiles

```bash
# iniciar dev server
npm run dev -- --host 0.0.0.0

# compilar para producción
npm run build

# verificación de tipos
npm run lint

# previsualizar producción
npm run preview
```

---

## 8. Aspectos importantes que considerar

### 8.1 Dependencias críticas

- `recharts` requiere `react-is` para funcionar correctamente con React 19.
- Vite y esbuild pueden generar conflictos de peer dependency según la versión local de npm.
- Por eso es recomendable mantener un entorno de instalación consistente entre todos los desarrolladores.

### 8.2 Recomendación de versionado

- Mantener Node sobre 20.x
- Usar npm 9 para este proyecto si se presenta conflicto de resolución
- Evitar mezclar `bun.lock` con `package-lock.json` en el mismo flujo de trabajo sin coordinación

### 8.3 Calidad y mantenimiento

- Mantener tipos TypeScript actualizados en `src/types`
- Centralizar datos de negocio en `src/data`
- Separar lógica de presentación y negocio por componentes
- Documentar cambios de flujo y pantallas para facilitar mantenimiento conjunto

### 8.4 Observaciones del proyecto actual

- La app se ejecuta en Vite con puerto 3000
- La arquitectura actual es una SPA de dashboard orientada a UX en frontend
- La vista administrativa y las pantallas de alertas son funcionales como prototipo de negocio

---

## 9. Recomendaciones para el equipo

- Mantener un ambiente de desarrollo similar entre todos los colaboradores
- No eliminar `node_modules` ni lock files sin revisar el flujo de instalación
- Si se actualizan dependencias, validar:
  - `npm install`
  - `npm run build`
  - `npm run dev`
- Documentar cualquier cambio de configuración, librería o entorno para que el equipo lo pueda replicar fácilmente

---

## 10. Estado verificado

Durante la validación del proyecto, se comprobó que:

- La instalación funcional fue posible con npm 9
- La dependencia `react-is` fue necesaria
- El comando `npm run build` ejecutó correctamente
- La aplicación quedó disponible en http://localhost:3000

---

## 11. Contacto / mantenimiento

Esta guía debe mantenerse actualizada conforme el proyecto evolucione. Cualquier actualización importante del stack, entorno o flujo de ejecución debe reflejarse aquí para que sea útil tanto para el desarrollador actual como para nuevos integrantes del equipo.
