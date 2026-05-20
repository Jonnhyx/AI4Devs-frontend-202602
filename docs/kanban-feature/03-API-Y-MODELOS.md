# 03 · API y Modelos — Kanban Position Board

## Interfaces TypeScript (`frontend/src/types/kanban.ts`)

### `InterviewStep`

Representa una fase del proceso de selección. Define una columna del tablero.

```typescript
export interface InterviewStep {
  id: number;            // PK, usado como payload en PUT /candidates/:id
  interviewFlowId: number;
  interviewTypeId: number;
  name: string;          // Texto visible en la cabecera de la columna
  orderIndex: number;    // Determina el orden de izquierda a derecha
}
```

### `CandidateApplication`

Representa a un candidato dentro del tablero.

```typescript
export interface CandidateApplication {
  id: number;            // candidate.id → parámetro :id en PUT /candidates/:id
  applicationId: number; // → campo applicationId en el body del PUT
  fullName: string;
  currentInterviewStep: string; // NOMBRE del step (no el ID) — tal como llega del GET
  averageScore: number;  // 0 = sin puntuación (se muestra como "–")
}
```

> **Nota de diseño:** `currentInterviewStep` se almacena como nombre de texto para que el estado Kanban (`KanbanState`) pueda indexarse directamente por el valor devuelto por el GET, evitando una transformación adicional en la carga.

### `InterviewFlowResponse`

Shape completo de la respuesta de `GET /position/:id/interviewflow`.

```typescript
export interface InterviewFlowResponse {
  interviewFlow: {
    positionName: string;
    interviewFlow: {
      id: number;
      description: string;
      interviewSteps: InterviewStep[];
    };
  };
}
```

> La doble anidación (`interviewFlow.interviewFlow`) refleja fielmente la respuesta del backend.

### `KanbanState`

Estado interno del tablero: cada clave es el nombre de un step y el valor es el array de candidatos en esa fase.

```typescript
export type KanbanState = Record<string, CandidateApplication[]>;

// Ejemplo de runtime:
// {
//   "Initial Screening":    [{ id: 1, fullName: "Alice", ... }],
//   "Technical Interview":  [],
//   "Manager Interview":    [{ id: 3, fullName: "John", ... }],
// }
```

---

## Endpoints Consumidos

### 1. `GET /position/:id/interviewflow`

Obtiene los metadatos de la posición y la definición de las fases.

| Campo | Valor |
|---|---|
| **URL** | `http://localhost:3010/position/{positionId}/interviewflow` |
| **Método** | GET |
| **Auth** | Ninguna |
| **Respuesta** | `200 InterviewFlowResponse` |

**Respuesta de ejemplo:**
```json
{
  "interviewFlow": {
    "positionName": "Senior Full-Stack Engineer",
    "interviewFlow": {
      "id": 1,
      "description": "Standard development interview process",
      "interviewSteps": [
        { "id": 1, "interviewFlowId": 1, "interviewTypeId": 1, "name": "Initial Screening",   "orderIndex": 1 },
        { "id": 2, "interviewFlowId": 1, "interviewTypeId": 2, "name": "Technical Interview", "orderIndex": 2 },
        { "id": 3, "interviewFlowId": 1, "interviewTypeId": 3, "name": "Manager Interview",   "orderIndex": 2 }
      ]
    }
  }
}
```

**Consumido en:** `positionService.ts → getInterviewFlow(positionId)`

---

### 2. `GET /position/:id/candidates`

Obtiene los candidatos activos de una posición con su fase actual.

| Campo | Valor |
|---|---|
| **URL** | `http://localhost:3010/position/{positionId}/candidates` |
| **Método** | GET |
| **Auth** | Ninguna |
| **Respuesta** | `200 CandidateApplication[]` |

**Respuesta de ejemplo:**
```json
[
  { "id": 1, "applicationId": 5, "fullName": "Carlos García",  "currentInterviewStep": "Initial Screening",   "averageScore": 0   },
  { "id": 2, "applicationId": 7, "fullName": "Jane Smith",     "currentInterviewStep": "Initial Screening",   "averageScore": 4.0 },
  { "id": 3, "applicationId": 9, "fullName": "John Doe",       "currentInterviewStep": "Manager Interview",   "averageScore": 5.0 }
]
```

**Consumido en:** `positionService.ts → getCandidatesByPosition(positionId)`

---

### 3. `PUT /candidates/:id`

Actualiza la fase de un candidato tras un drag & drop.

| Campo | Valor |
|---|---|
| **URL** | `http://localhost:3010/candidates/{candidate.id}` |
| **Método** | PUT |
| **Content-Type** | `application/json` |
| **Auth** | Ninguna |
| **Respuesta exitosa** | `200` |

**Body de la petición:**
```json
{
  "applicationId": "5",
  "currentInterviewStep": "2"
}
```

> Ambos campos son **strings** que representan valores numéricos — el backend los parsea con `parseInt` internamente.

| Campo body | Origen en frontend |
|---|---|
| `applicationId` | `String(candidate.applicationId)` |
| `currentInterviewStep` | `String(toStep.id)` — ID numérico del step destino |

**Consumido en:** `positionService.ts → updateCandidateStage(candidateId, applicationId, interviewStepId)`

---

## Mapping de Identificadores

El esquema de datos tiene tres identificadores distintos que pueden confundirse:

| Identificador | Tipo | Origen | Uso |
|---|---|---|---|
| `candidate.id` | `number` | `GET /candidates` | URL del PUT: `/candidates/:id` |
| `candidate.applicationId` | `number` | `GET /candidates` | Body del PUT: `applicationId` |
| `interviewStep.id` | `number` | `GET /interviewflow` | Body del PUT: `currentInterviewStep` |
| `interviewStep.name` | `string` | `GET /interviewflow` y `GET /candidates` | Clave del `KanbanState`; `droppableId` de cada columna |
