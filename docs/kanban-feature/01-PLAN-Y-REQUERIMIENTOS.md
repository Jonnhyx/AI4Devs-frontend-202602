# 01 · Plan y Requerimientos — Kanban Position Board

## Objetivo de la Funcionalidad

Proporcionar a los reclutadores una vista tipo **tablero Kanban** para visualizar y gestionar el avance de los candidatos a lo largo de las fases de entrevista de una posición específica. La vista es accesible desde el listado de posiciones pulsando "Ver proceso".

Ruta: `/positions/:id`  
Componente raíz: `PositionBoard`

---

## Requerimientos Implementados

### UI / UX

| # | Requerimiento | Estado |
|---|---|---|
| 1 | Cabecera con título de la posición | ✅ |
| 2 | Flecha de retorno al listado de posiciones | ✅ |
| 3 | Una columna por `interviewStep`, ordenadas por `orderIndex` | ✅ |
| 4 | Tarjeta por candidato con `fullName` y `averageScore` | ✅ |
| 5 | Drag & drop para cambiar la fase de un candidato | ✅ |
| 6 | Feedback visual mientras se arrastra (opacidad + color de columna) | ✅ |
| 7 | Layout responsive: columnas en fila (desktop) / columnas apiladas (mobile) | ✅ |
| 8 | Estado de carga (spinner centrado) | ✅ |
| 9 | Estado de error (alerta Bootstrap) | ✅ |
| 10 | Mensaje "Sin candidatos" en columnas vacías | ✅ |

### Técnicos

| # | Requerimiento | Estado |
|---|---|---|
| T1 | TypeScript estricto en todos los ficheros nuevos | ✅ |
| T2 | Custom hook (`usePositionBoard`) con estado encapsulado | ✅ |
| T3 | Actualización optimista: UI cambia antes de recibir la respuesta del servidor | ✅ |
| T4 | Rollback automático si el PUT falla | ✅ |
| T5 | Fetch paralelo de `interviewflow` y `candidates` al montar | ✅ |
| T6 | Cancelación de fetch en efecto si el componente se desmonta (`cancelled` flag) | ✅ |
| T7 | Tests E2E con Playwright (6 casos, todos pasan) | ✅ |

---

## Discrepancias Resueltas durante el Análisis

### 1. El endpoint GET devuelve el nombre del step; el PUT requiere el ID

La respuesta de `GET /position/:id/candidates` incluye `currentInterviewStep` como **nombre de texto** (p. ej. `"Initial Screening"`). Sin embargo, el endpoint `PUT /candidates/:id` espera el **ID numérico** del step como string.

**Solución implementada:** el frontend mantiene `KanbanState` indexado por *nombre* de step (para coincidir con la respuesta del GET), pero en `moveCandidate` busca el `step.id` correcto a partir de los metadatos de `steps[]` antes de llamar al PUT.

```typescript
// En usePositionBoard.ts → moveCandidate
const toStep = steps.find((s) => s.name === toStepName);
await updateCandidateStage(candidateId, applicationId, toStep.id);
```

### 2. La ruta del backend es `/position` (singular), no `/positions`

El router Express está montado en `/position`, no en `/positions`. El servicio frontend fue corregido para usar la ruta correcta.

```typescript
// positionService.ts — correcto
fetch(`${BASE_URL}/position/${positionId}/interviewflow`)
```

### 3. Conflicto de puerto 3000 con VS Code

VS Code enlaza `127.0.0.1:3000` internamente, bloqueando las peticiones al servidor CRA que escucha en `0.0.0.0:3000`. El servidor de desarrollo del frontend fue relanzado en el **puerto 3001** para evitar el conflicto.

### 4. CORS restringido a localhost:3000

El backend configuraba `origin: 'http://localhost:3000'`. Al mover el frontend al puerto 3001 se añadió el nuevo origen:

```typescript
// backend/src/index.ts
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
}));
```
