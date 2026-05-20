# 02 · Arquitectura y Componentes — Kanban Position Board

## Árbol de Componentes

```
App.js
└── <Route path="/positions/:id">
    └── PositionBoard                    ← Página principal; gestiona estado y DnD context
        ├── DragDropContext (dnd)        ← Proveedor de contexto drag & drop
        └── KanbanColumn[]               ← Una instancia por interviewStep
            ├── Droppable (dnd)         ← Zona de drop con droppableId = step.name
            └── CandidateCard[]          ← Una instancia por candidato
                └── Draggable (dnd)     ← draggableId = String(candidate.applicationId)
```

### Jerarquía de ficheros

```
frontend/src/
├── components/
│   ├── PositionBoard.tsx      ← Orquestador (datos + DnD handler)
│   ├── PositionBoard.css      ← Estilos responsive del board
│   ├── KanbanColumn.tsx       ← Columna droppable
│   └── CandidateCard.tsx      ← Tarjeta draggable
├── hooks/
│   └── usePositionBoard.ts    ← Lógica de estado, fetch y actualización optimista
├── services/
│   └── positionService.ts     ← Capa de acceso a la API REST
└── types/
    └── kanban.ts              ← Interfaces TypeScript compartidas
```

---

## Flujo de Datos

### Carga inicial

```mermaid
sequenceDiagram
    participant Router as React Router
    participant PB as PositionBoard
    participant Hook as usePositionBoard
    participant API as positionService
    participant BE as Backend :3010

    Router->>PB: render /positions/:id
    PB->>Hook: usePositionBoard(positionId)
    Hook->>API: getInterviewFlow(id) ┐ Promise.all
    Hook->>API: getCandidatesByPosition(id) ┘
    API->>BE: GET /position/:id/interviewflow
    API->>BE: GET /position/:id/candidates
    BE-->>API: { interviewFlow }
    BE-->>API: CandidateApplication[]
    Hook->>Hook: sortedSteps = sort por orderIndex
    Hook->>Hook: kanbanState = agrupar candidatos por step.name
    Hook-->>PB: { positionName, steps, kanbanState }
    PB->>PB: render columnas + tarjetas
```

### Actualización optimista (Drag & Drop)

```mermaid
sequenceDiagram
    participant User
    participant PB as PositionBoard
    participant Hook as usePositionBoard
    participant API as positionService
    participant BE as Backend :3010

    User->>PB: suelta tarjeta en nueva columna
    PB->>PB: handleDragEnd(result)
    PB->>Hook: moveCandidate(candidateId, applicationId, fromStep, toStep)

    Note over Hook: Actualización OPTIMISTA (síncrona)
    Hook->>Hook: setKanbanState → mueve candidato de fromStep a toStep
    PB->>PB: re-render inmediato (UI actualizada)

    Note over Hook: Llamada al servidor (asíncrona)
    Hook->>API: updateCandidateStage(candidateId, applicationId, toStep.id)
    API->>BE: PUT /candidates/:id { applicationId, currentInterviewStep }

    alt Éxito (2xx)
        BE-->>API: 200 OK
        Note over Hook: Estado permanece actualizado
    else Error (4xx / 5xx / red)
        BE-->>API: error
        API-->>Hook: throw Error
        Note over Hook: ROLLBACK automático
        Hook->>Hook: setKanbanState → revierte candidato a fromStep
        Hook->>Hook: setError(message)
        PB->>PB: re-render con alerta de error
    end
```

---

## Custom Hook: `usePositionBoard`

### Responsabilidades

| Responsabilidad | Mecanismo |
|---|---|
| Fetch paralelo al montar | `Promise.all` dentro de `useEffect` |
| Cancelación de fetch al desmontar | Flag `cancelled` en el closure del efecto |
| Agrupación de candidatos por columna | `KanbanState = Record<string, CandidateApplication[]>` indexado por `step.name` |
| Ordenación de columnas | `.sort((a, b) => a.orderIndex - b.orderIndex)` |
| Actualización optimista | `setKanbanState` síncrono antes del `await updateCandidateStage` |
| Rollback en error | Segundo `setKanbanState` dentro del bloque `catch` |
| Memoización del callback | `useCallback` con dependencia `[steps]` |

### Firma pública

```typescript
interface UsePositionBoardResult {
  positionName: string;
  steps: InterviewStep[];
  kanbanState: KanbanState;
  loading: boolean;
  error: string | null;
  moveCandidate: (
    candidateId: number,
    applicationId: number,
    fromStepName: string,
    toStepName: string
  ) => Promise<void>;
}
```

---

## Integración con `@hello-pangea/dnd`

### Por qué este fork

`@hello-pangea/dnd` es el fork oficial y mantenido de `react-beautiful-dnd`, con soporte para React 18 **StrictMode** (que ejecuta los efectos dos veces en desarrollo). La librería original `react-beautiful-dnd` no es compatible con React 18 StrictMode.

### Roles de los componentes DnD

| Componente dnd | Usado en | `id` de referencia |
|---|---|---|
| `DragDropContext` | `PositionBoard` | — |
| `Droppable` | `KanbanColumn` | `droppableId = step.name` |
| `Draggable` | `CandidateCard` | `draggableId = String(candidate.applicationId)` |

### Por qué `applicationId` como `draggableId`

En `handleDragEnd`, la función necesita localizar el candidato concreto dentro de la columna fuente para extraer su `candidate.id` (usado en la URL del PUT) y su `candidate.applicationId` (usado en el body). Dado que `draggableId` lleva el `applicationId`, la búsqueda es:

```typescript
const candidate = kanbanState[fromStepName]?.find(
  (c) => c.applicationId === parseInt(draggableId, 10)
);
```

### Feedback visual

- **Tarjeta en arrastre**: opacidad 0.85 + cursor `grabbing` (vía `snapshot.isDragging` en `CandidateCard`)  
- **Columna de destino activa**: `backgroundColor: '#dee2e6'` (vía `snapshot.isDraggingOver` en `KanbanColumn`)

---

## Estilos Responsive

```css
/* Desktop: fila horizontal con scroll */
.kanban-board {
  display: flex;
  flex-direction: row;
  gap: 1rem;
  overflow-x: auto;
}
.kanban-column { min-width: 280px; width: 280px; }

/* Mobile (< 576px): columnas apiladas a 100% */
@media (max-width: 575.98px) {
  .kanban-board { flex-direction: column; }
  .kanban-column { min-width: 100% !important; width: 100% !important; }
}
```
