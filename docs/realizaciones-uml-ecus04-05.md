# Realizaciones UML de análisis — ECUS04 y ECUS05

Diagramas BCE independientes preparados como fuente Mermaid. Cada archivo `.mmd` contiene un solo diagrama; puede pegarse en [Mermaid Live Editor](https://mermaid.live) y exportarse individualmente como PNG para el informe.

## ECUS04 — Calcular ingresos proyectados

### Diagrama de clases de análisis

Fuente: [ECUS04-clases-analisis.mmd](./ECUS04-clases-analisis.mmd)

Representa las interfaces de cálculo, la lógica local que arma y compara escenarios, la función frontend que invoca el endpoint y el handler AWS que calcula el resultado recibido.

**Boundary:** `CalculadoraIngresosUI` agrupa las dos superficies reales: `IncomeCalculatorView` y `CalculatorModal`.  
**Control:** `CalculoEscenariosControl` es una abstracción de la lógica `scenarioRows` implementada dentro de esos componentes; `lambdaCalculateIncome` y `HandlerCalculoIngresos` representan funciones reales del frontend y backend.  
**Entity:** `Product` es el producto seleccionado; `EscenarioIngreso` corresponde al tipo local `ScenarioRow`; `ResultadoCalculo` representa el tipo de respuesta inline.

**Limitaciones y abstracciones:** no existe una clase de control independiente ni una entidad persistente para escenarios. Las filas se calculan en React. Las opciones “históricas” de siete días se generan a partir del precio actual con variaciones fijas; este flujo no llama a `lambdaGetHistoricalPrices`. Al pulsar calcular, el frontend envía solamente kilos y precio actual; la respuesta se usa para la confirmación y los valores mostrados se calculan localmente. Guardar selecciona la mejor fila y muestra feedback, pero no la persiste.

### Diagrama de comunicación

Fuente: [ECUS04-comunicacion.mmd](./ECUS04-comunicacion.mmd)

Muestra el escenario exitoso: el agricultor ingresa cantidad y escenarios, la interfaz calcula filas localmente, solicita el cálculo del precio actual al endpoint y presenta las filas y la confirmación. Los mensajes numerados utilizan los mismos nombres que el diagrama de clases.

## ECUS05 — Publicar oferta de cosecha (Marketplace)

### Diagrama de clases de análisis

Fuente: [ECUS05-clases-analisis.mmd](./ECUS05-clases-analisis.mmd)

Representa el formulario de publicación, las funciones de consulta y alta, el tipo de entrada de la oferta, el modelo `MarketplaceOffer` y su colección actual.

**Boundary:** `PublicarOfertaView` captura producto, cantidad, unidad, precio, disponibilidad, caducidad, datos de contacto y foto opcional. El nombre, teléfono y ubicación se precargan desde atributos de Cognito; el teléfono adicional y la foto son opcionales.  
**Control:** `lambdaPublishOffer` valida y crea la oferta; `lambdaGetOffers` apoya la carga de referencias del mercado. Son funciones TypeScript, no clases runtime.  
**Entity:** `MarketplaceOfferInput` es el `Pick` usado como entrada, `MarketplaceOffer` es la interfaz de datos y `memoryOffers` representa la colección temporal mantenida por el servicio.

**Limitaciones:** el flujo actual de publicación de `src/api/lambdaService.ts` agrega la oferta a `memoryOffers` en memoria; no llama a una API de publicación ni persiste en DynamoDB. `cropName` y los datos del agricultor se guardan como texto, sin relaciones por id con `Product` o una entidad `Usuario`. El formulario carga atributos del usuario con AWS Amplify Cognito y consulta ofertas disponibles para mostrar referencias de mercado; el diagrama de comunicación asume que el formulario ya está cargado con esos valores para enfocarse en el envío principal.

El diagrama representa `MarketplaceOfferInput` como DTO porque en TypeScript es un alias `Pick`, y `memoryOffers` como una variable de colección; ninguno es una clase runtime.

### Diagrama de comunicación

Fuente: [ECUS05-comunicacion.mmd](./ECUS05-comunicacion.mmd)

Muestra el escenario exitoso desde el envío del formulario hasta la confirmación. El control valida, crea `MarketplaceOffer`, asigna id/estado/fecha y la inserta en `memoryOffers`; después devuelve código 201 a la interfaz. No se representa persistencia externa.

## Trazabilidad y consistencia

- Cálculo: `src/components/IncomeCalculatorView.tsx`, `src/components/CalculatorModal.tsx`, `src/types/index.ts`, `src/api/lambdaService.ts`, `backend-lambda/backend-agro/app.ts` y `backend-lambda/backend-agro/lambdaService.ts`.
- Publicación: `src/components/PublicarOfertaView.tsx`, `src/types/index.ts` y `src/api/lambdaService.ts`.
- Los diagramas de comunicación reutilizan los límites, controles y entidades identificados en el diagrama de clases de cada caso de uso.
