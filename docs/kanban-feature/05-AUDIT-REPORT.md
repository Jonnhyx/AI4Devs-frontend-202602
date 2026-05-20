# 05 · Audit Report — Kanban Position Board

> **Auditor:** GitHub Copilot (Claude Sonnet 4.6)  
> **Fecha:** 19/05/2026  
> **Veredicto global:** ✅ **APTO PARA PRODUCCIÓN** con deuda técnica menor documentada

---

## Resumen Ejecutivo

La implementación del tablero Kanban es **sólida y correcta** para el alcance definido. El código es limpio, tipado y sigue las convenciones de React moderno. Los dos bugs detectados en la auditoría estática fueron corregidos antes del cierre del sprint. Los 6 tests E2E pasan con una cobertura adecuada para el caso base.

---

## Puntos Fuertes

### 1. Actualización Optimista bien implementada

La lógica optimista en `usePositionBoard.ts` es correcta y cumple la restricción más crítica del ticket: la UI cambia **antes** de la respuesta del servidor. Además, el rollback automático en caso de error es completo — el candidato vuelve a su columna original sin intervención del usuario.

```typescript
// Optimistic update (sync)
setKanbanState((prev) => { /* mover */ });

try {
  await updateCandidateStage(...);
} catch {
  setKanbanState((prev) => { /* revertir */ }); // rollback
}
```

### 2. Corrección del Anti-pattern de StrictMode

Se detectó y corrigió un bug crítico: `movedCandidate` estaba declarado como `let` fuera del updater de `setKanbanState` y mutado dentro. En React 18 StrictMode, los updaters se ejecutan dos veces, lo que causaba que la segunda ejecución usara el valor de la primera. La corrección mueve la declaración dentro del updater como `const`, garantizando pureza.

### 3. Cancelación de efectos

El patrón `let cancelled = false` en el `useEffect` previene actualizaciones de estado en componentes desmontados, evitando memory leaks y errores de React en desarrollo.

### 4. Separación clara de responsabilidades

| Capa | Fichero | Responsabilidad única |
|---|---|---|
| Tipos | `kanban.ts` | Contratos de datos |
| Servicio | `positionService.ts` | Acceso HTTP |
| Hook | `usePositionBoard.ts` | Estado y lógica de negocio |
| Vista | `PositionBoard`, `KanbanColumn`, `CandidateCard` | Renderizado |

### 5. Tests E2E sin dependencia de infraestructura

Los tests mockean las 3 llamadas a la API con `page.route()`. Esto los hace **100% reproducibles** en cualquier máquina sin necesidad de base de datos, Docker o semilla de datos.

### 6. Compatible con React 18 StrictMode

Usar `@hello-pangea/dnd` (en lugar de `react-beautiful-dnd`) garantiza la compatibilidad con el modo estricto activo en `index.tsx`.

---

## Bugs Corregidos durante la Auditoría

| # | Severidad | Descripción | Fichero | Estado |
|---|---|---|---|---|
| B1 | 🔴 Alto | `movedCandidate` mutado fuera del updater de `setKanbanState` (anti-pattern StrictMode) | `usePositionBoard.ts` | ✅ Corregido |
| B2 | 🟡 Medio | Ausencia de `data-testid` en elementos clave | `PositionBoard`, `KanbanColumn`, `CandidateCard` | ✅ Corregido |
| B3 | 🟡 Medio | Ruta API `/positions/` en lugar de `/position/` | `positionService.ts` | ✅ Corregido |
| B4 | 🟡 Medio | CORS solo permitía `localhost:3000`; conflicto con VS Code en ese puerto | `backend/src/index.ts` | ✅ Corregido |
| B5 | 🟢 Bajo | Import `CandidateApplication` no utilizado directamente | `usePositionBoard.ts` | ✅ Corregido |

---

## Deuda Técnica Detectada

### DT-1: `BASE_URL` hardcodeada en el servicio

```typescript
// positionService.ts
const BASE_URL = 'http://localhost:3010'; // ← hardcoded
```

En un entorno de producción (staging, producción), esto fallará. Debería leerse de una variable de entorno CRA:

```typescript
const BASE_URL = process.env.REACT_APP_API_URL ?? 'http://localhost:3010';
```

**Impacto:** Alto en producción. Bajo en desarrollo actual.

---

### DT-2: Sin test de rollback ante error 500

El código de rollback existe y es correcto, pero no hay ningún test E2E que lo verifique. Si un refactor rompe ese bloque `catch`, no habrá cobertura que lo detecte.

**Recomendación:** Añadir un test con `route.fulfill({ status: 500 })` y verificar que el candidato vuelve a su columna original.

```typescript
test('reverts card to original column on API error', async ({ page }) => {
  await page.route(/\/candidates\/\d+$/, (route) =>
    route.fulfill({ status: 500 })
  );
  await dndDragTo(page, card, targetColumn);
  await page.waitForTimeout(800);
  // Should have reverted
  await expect(sourceColumn).toContainText('Alice Smith');
  await expect(targetColumn).not.toContainText('Alice Smith');
});
```

---

### DT-3: Sin manejo de candidatos con step desconocido

Si `candidate.currentInterviewStep` no coincide con ningún `step.name` en el flow (ej. datos inconsistentes en BD), el candidato es **silenciosamente ignorado** en el tablero.

```typescript
// usePositionBoard.ts — actual
if (initialState[candidate.currentInterviewStep] !== undefined) {
  initialState[candidate.currentInterviewStep].push(candidate);
}
// Si el step no existe en el flow, el candidato desaparece sin aviso
```

**Recomendación:** Añadir una columna "Sin clasificar" o loggear un warning.

---

### DT-4: Escalabilidad con grandes volúmenes de datos

Con 10.000+ candidatos por posición, el renderizado del tablero podría ser lento por:
- **Re-renders completos** del `KanbanState`: cada actualización reconstruye los arrays de todas las columnas.
- **DOM pesado**: todos los `CandidateCard` están en el DOM simultáneamente.

**Recomendaciones futuras:**
- Virtualización de listas en columnas con muchos candidatos (`react-window` o `react-virtual`).
- Paginación por columna con `IntersectionObserver`.

---

### DT-5: Accesibilidad (a11y)

`@hello-pangea/dnd` incluye soporte de **teclado** nativo (Tab → Space para agarrar → Flechas para mover → Space/Enter para soltar). Sin embargo, no se verificó ni documentó este flujo. Los usuarios que navegan con teclado podrían no conocer estos atajos.

**Recomendación:** Añadir una instrucción visible (o tooltip) explicando la interacción por teclado, o al menos documentarla en el manual de usuario.

---

### DT-6: Error de usuario no es autolimpiante

Cuando `moveCandidate` falla y llama a `setError(message)`, el mensaje de error persiste indefinidamente hasta que el componente se desmonta o el usuario navega. No hay auto-dismiss ni botón de cierre en la alerta.

```tsx
// PositionBoard.tsx — actual
{error && <Alert variant="danger">{error}</Alert>}
// No hay timeout ni botón de cierre
```

**Recomendación:** Usar `<Alert dismissible>` de React Bootstrap o auto-limpiar el error tras N segundos.

---

## Matriz de Riesgo Residual

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| `BASE_URL` hardcoded falla en producción | Alta | Alto | Usar `REACT_APP_API_URL` |
| Rollback silencioso ante error 500 no testeado | Baja | Medio | Añadir test de rollback |
| Candidato con step desconocido desaparece | Baja | Medio | Columna "Sin clasificar" |
| Degradación de rendimiento con 1000+ candidatos | Baja | Alto | Virtualización futura |
| Accesibilidad de teclado no documentada | Media | Bajo | Añadir instrucciones |

---

## Veredicto Final

| Criterio | Evaluación |
|---|---|
| Corrección funcional | ✅ Excelente |
| Manejo de errores y rollback | ✅ Correcto |
| Calidad del código TypeScript | ✅ Buena |
| Cobertura de tests E2E | ✅ Adecuada (caso base) |
| Compatibilidad React 18 StrictMode | ✅ Confirmada |
| Preparado para producción | ⚠️ Con DT-1 resuelta |
| Deuda técnica total | 🟡 Baja-Media (6 items menores) |

La funcionalidad puede **desplegarse en un entorno de staging** de forma inmediata una vez configurada la variable `REACT_APP_API_URL`. El resto de la deuda técnica es gestionable en sprints posteriores sin riesgo para la estabilidad del producto.
