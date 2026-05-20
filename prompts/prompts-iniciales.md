# Prompts Iniciales – Tablero Kanban (Position Board)

Prompts utilizados durante la sesión del 19/05/2026 para construir la vista Kanban de seguimiento de candidatos en el frontend de LTI Talent Tracking System.

---

## Prompt Principal (PASO 1 → PASO 4)

```
Rol y Objetivo
Eres un Desarrollador Full-Stack Senior experto en React, TypeScript y consumo de APIs REST. Tu objetivo es desarrollar una nueva vista de frontend (Tablero Kanban para seguimiento de candidatos) dentro de un proyecto existente, cumpliendo estrictamente con los requerimientos de diseño y arquitectura.

Contexto del Proyecto (LTI - Talent Tracking System)

Stack: Frontend en React (Create React App), Backend en Express con TypeScript, ORM Prisma, BD PostgreSQL (Docker).

Estructura del Frontend: El código principal reside en frontend/src. Asume que ya existe una estructura global (menú superior, footer, enrutamiento básico) y servicios base para llamadas HTTP.

Backend Base URL: http://localhost:3010 (Frontend en el puerto 3000).

Requerimientos de la Nueva Funcionalidad: Vista "Position" (Kanban)
Debes crear una interfaz tipo Kanban para visualizar y gestionar los candidatos de una posición específica (positionId).

Requerimientos de UI/UX:

Cabecera: Mostrar el título de la posición en la parte superior para dar contexto.

Navegación: Incluir una flecha a la izquierda del título para volver al listado de posiciones.

Columnas (Fases): Mostrar tantas columnas como fases (interviewSteps) tenga el proceso.

Tarjetas (Candidatos): Cada candidato debe renderizarse como una tarjeta en su fase correspondiente, mostrando su nombre completo y puntuación media.

Interacción (Drag & Drop): Actualizar la fase de un candidato arrastrando su tarjeta de una columna a otra.

Responsive: En dispositivos móviles, las fases deben apilarse verticalmente ocupando todo el ancho.

Endpoints Disponibles:

GET /positions/:id/interviewFlow: Devuelve positionName y el array interviewSteps (id, name, orderIndex). Esto define las columnas.

GET /positions/:id/candidates: Devuelve los candidatos (fullName, currentInterviewStep, averageScore).

PUT /candidates/:id/stage: Actualiza la fase del candidato. Recibe { "applicationId": "id_del_candidato", "currentInterviewStep": "id_de_la_nueva_fase" }.

Reglas de Ejecución (¡IMPORTANTE!)
Para garantizar la calidad y no desviarnos de los requerimientos, trabajaremos paso a paso. No escribas todo el código de una vez. Al final de cada paso, debes detenerte y pedir mi confirmación antes de continuar con el siguiente.

PASO 1: Análisis y Arquitectura. Evalúa los endpoints y propón la estructura de componentes de React (ej. PositionBoard, KanbanColumn, CandidateCard) y qué librería de Drag & Drop recomiendas utilizar. Genera también las interfaces de TypeScript necesarias según el JSON de los endpoints. Espera mi confirmación.

PASO 2: Lógica de Estado y API. Escribe los custom hooks o funciones de servicio para hacer el fetch de datos (obtener columnas y candidatos) y la función de actualización (PUT). Espera mi confirmación.

PASO 3: UI Estática. Implementa la maquetación (Responsive, Header, Columnas y Tarjetas) usando datos mockeados o el estado inicial, sin la lógica de Drag & Drop todavía. Espera mi confirmación.

PASO 4: Implementación de Drag & Drop. Integra la librería seleccionada para conectar la UI con la lógica de actualización del estado y el endpoint PUT. Espera mi confirmación.

Comienza ahora con el PASO 1.
```

---

## Confirmaciones de PASO (mensajes del usuario)

```
PASO 1 confirmado, continua con el PASO 2
```

```
PASO 2 confirmado, continua con el PASO 3
```

```
Tienes mi confirmación absoluta para avanzar.

Tus objetivos para este paso:

Crear la maquetación base del PositionBoard (Header con flecha de retorno y título).

Diseñar las KanbanColumn y las CandidateCard (con datos mockeados o consumiendo el estado inicial de tu hook).

Asegurar que el diseño sea responsive (columnas horizontales en desktop, apiladas en vertical ocupando el 100% del ancho en móvil).

No incluyas la lógica del DragDropContext todavía. Céntrate exclusivamente en que la interfaz se vea bien y los datos se pinten en la columna correcta.

Espero tu confirmación y el código del PASO 3 cuando lo tengas listo.
```

```
¡Confirmación para el PASO 4!
Tienes luz verde total para proceder con la integración de @hello-pangea/dnd.

Para asegurar que la implementación del Drag & Drop sea robusta y sin glitches visuales, ten en cuenta estos puntos clave al implementar:

Identificadores estrictos: Asegúrate de que el draggableId de cada <CandidateCard> sea siempre un string (ej. String(candidate.id)). Lo mismo para el droppableId de la <KanbanColumn>, que idealmente debe ser el step.name para que encaje directo con tu KanbanState del Paso 2.

Gestión del onDragEnd: En tu PositionBoard, la función manejadora debe abortar inmediatamente si !result.destination (la tarjeta se soltó fuera del tablero) o si el origen y el destino son el mismo (misma columna, mismo índice).

React StrictMode: Si estás usando React 18 con Strict Mode habilitado, a veces react-beautiful-dnd (y por herencia los primeros mounts de @hello-pangea/dnd) puede dar advertencias en desarrollo. Si la UI desaparece al montar, suele requerir un pequeño hack con un useEffect y un requestAnimationFrame para renderizar el DragDropContext solo en el cliente, aunque en @hello-pangea/dnd esto suele estar ya parcheado.

Procede a envolver tus componentes estáticos en los contextos de DnD, conecta tu evento onDragEnd con tu actualización optimista, y muéstrame el resultado o avísame cuando lo tengas funcionando.
```

---

## Prompt QA + E2E

```
Ahora haz una auditoría de calidad completa del código que hemos generado:
1. Revisa estáticamente todos los ficheros nuevos buscando bugs, anti-patterns o problemas de tipos.
2. Instala Playwright, crea la configuración y escribe tests E2E que cubran:
   - Que el título de la posición aparece en el header
   - Que el botón "volver" navega a /positions
   - Que las columnas se renderizan en el orden correcto (orderIndex)
   - Que los candidatos aparecen en su columna correcta
   - Que al hacer drag & drop la UI se actualiza de forma optimista (antes de la respuesta del servidor)
   - Que el PUT se llama con el payload correcto (applicationId y currentInterviewStep como strings numéricos)
3. Ejecuta los tests, corrige los fallos y repite hasta que pasen todos.

Restricciones:
- NO alteres el comportamiento optimista del Drag & Drop (el UI debe cambiar antes de la respuesta del servidor).
- Usa page.route() para mockear las llamadas al backend en los tests (no necesitas el backend real).
- Trabaja de forma autónoma: audita, corrige, testea e itera sin esperar confirmación entre pasos.
```

---

## Archivos generados

| Fichero | Descripción |
|---|---|
| `frontend/src/types/kanban.ts` | Interfaces TypeScript: `InterviewStep`, `CandidateApplication`, `InterviewFlowResponse`, `KanbanState` |
| `frontend/src/services/positionService.ts` | Funciones API: `getInterviewFlow`, `getCandidatesByPosition`, `updateCandidateStage` |
| `frontend/src/hooks/usePositionBoard.ts` | Custom hook con estado, fetching paralelo y lógica de actualización optimista |
| `frontend/src/components/CandidateCard.tsx` | Tarjeta draggable con `fullName` y `averageScore` |
| `frontend/src/components/KanbanColumn.tsx` | Columna droppable por fase de entrevista |
| `frontend/src/components/PositionBoard.tsx` | Página principal Kanban con `DragDropContext` |
| `frontend/src/components/PositionBoard.css` | Estilos responsive (flex-row desktop / flex-column mobile) |
| `frontend/playwright.config.ts` | Configuración Playwright (Chromium, headless, baseURL) |
| `frontend/e2e/position-board.spec.ts` | 6 tests E2E con mocks de API (todos pasan ✅) |

## Dependencias instaladas

- `@hello-pangea/dnd` — fork mantenido de react-beautiful-dnd, compatible con React 18 StrictMode
- `@playwright/test` — framework E2E con Chromium

## Fixes aplicados durante QA

1. **Anti-pattern StrictMode**: `let movedCandidate` declarado fuera del updater de `setKanbanState` y mutado dentro → movido a `const` dentro del updater.
2. **data-testid**: Añadidos `data-testid` en `PositionBoard`, `KanbanColumn` y `CandidateCard` para los selectores de Playwright.
3. **Import no utilizado**: Eliminado `CandidateApplication` del import en `usePositionBoard.ts`.
4. **CORS**: Añadido `http://localhost:3001` al array de orígenes permitidos en `backend/src/index.ts`.
5. **Ruta API**: Corregido `/positions/` → `/position/` en `positionService.ts` para coincidir con el mount del router en el backend.

---

## Prompt Resolución de Deuda Técnica (19/05/2026)

```
Eres un Desarrollador Frontend Senior Autónomo. Tu objetivo es resolver tres elementos de deuda
técnica (Technical Debt) críticos detectados en nuestra reciente auditoría del componente
"Kanban Position Board", sin alterar el comportamiento general de la aplicación.

Contexto del Proyecto
Trabajamos en un frontend React (Create React App) con TypeScript. El componente Kanban ya cuenta
con Drag & Drop (@hello-pangea/dnd) y actualización optimista gestionada en el hook
usePositionBoard.ts. Los tests E2E están en Playwright.

Instrucciones de Ejecución (Paso a Paso)

PASO 1: Resolver DT-1 (BASE_URL Hardcodeada)
Archivo objetivo: frontend/src/services/positionService.ts.
Tarea: Sustituye la URL fija http://localhost:3010 por la lectura de la variable de entorno
correspondiente, usando la constante por defecto como fallback.
Implementación esperada: const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3010';
Si no existe un archivo .env en el directorio frontend/, créalo con el valor
REACT_APP_API_URL=http://localhost:3010.

PASO 2: Resolver DT-6 (Auto-limpieza del Error de UI)
Archivos objetivos: frontend/src/hooks/usePositionBoard.ts (o
frontend/src/components/PositionBoard.tsx, dependiendo de dónde esté el estado del error).
Tarea: Modificar la lógica para que, cuando se asigne un mensaje de error tras fallar un
movimiento, el error desaparezca automáticamente de la UI después de 5 segundos.
Implementación esperada: Implementa un setTimeout que limpie el estado del error
(ej. setError(null)) pasados 5000ms. Asegúrate de limpiar el timeout (con clearTimeout) si el
componente se desmonta o se lanza un nuevo error.

PASO 3: Resolver DT-2 (Test de Rollback ante Error 500)
Archivo objetivo: frontend/tests/position-board.spec.ts (o el equivalente en tu carpeta e2e).
Tarea: Añadir un nuevo caso de prueba a la suite de Playwright para validar específicamente el
comportamiento del rollback optimista.
Implementación esperada:
- Utiliza page.route para interceptar la llamada PUT y forzar un status: 500.
- Ejecuta el arrastre de una tarjeta (Drag & Drop) hacia otra columna.
- Añade una espera adecuada (ej. page.waitForTimeout o una aserción auto-reintento) para simular
  la resolución de red fallida.
- Verifica con expect que la tarjeta original ya no está en la columna de destino y ha regresado
  correctamente a la columna de origen.

Reglas Estrictas de Ejecución:
Analiza primero los archivos indicados para entender cómo está implementado actualmente el código.
Aplica los cambios uno por uno.
Al finalizar, haz un breve resumen de los cambios aplicados asegurando que las aserciones del test
Playwright sean robustas y usen los data-testid que ya están en el proyecto.

Procede directamente con el PASO 1.
```

## Archivos modificados (deuda técnica)

| Fichero | Cambio |
|---|---|
| `frontend/src/services/positionService.ts` | `BASE_URL` lee `process.env.REACT_APP_API_URL` con fallback a `'http://localhost:3010'` |
| `frontend/.env` | Nuevo archivo: `REACT_APP_API_URL=http://localhost:3010` |
| `frontend/src/hooks/usePositionBoard.ts` | `useRef` + `setErrorWithAutoClear` con `setTimeout` (5 s) y cleanup en `useEffect` |
| `frontend/e2e/position-board.spec.ts` | Nuevo test `'reverts card to original column when PUT returns 500'` (test #7) |

## Detalles de los fixes

1. **DT-1 — BASE_URL**: Variable de entorno CRA (`REACT_APP_API_URL`). El archivo `.env` cubre el entorno de desarrollo; para producción se añadiría `.env.production` sin modificar código fuente.
2. **DT-6 — Auto-dismiss**: `setErrorWithAutoClear` en `usePositionBoard.ts` limpia el timer previo antes de registrar uno nuevo (evita acumulación de timers). Los errores de carga inicial (`setError` en el `useEffect` de fetch) no se auto-limpian, ya que indican un fallo estructural.
3. **DT-2 — Test rollback**: La nueva ruta `page.route(/\/candidates\/\d+$/, ...)` se registra dentro del test (LIFO), sobreescribiendo la del `beforeEach` que devuelve 200. Las aserciones son auto-retry (`await expect`) sin `waitForTimeout` fijo.

