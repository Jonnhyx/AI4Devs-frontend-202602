# 04 · Testing & QA — Kanban Position Board

## Estrategia de Pruebas

### Enfoque: E2E con mocking de red

Los tests usan **Playwright** con `page.route()` para interceptar y responder a todas las llamadas HTTP. Esto garantiza:

- **Aislamiento total del backend**: los tests no necesitan base de datos ni servidor Express activo.
- **Determinismo**: los datos de prueba son fijos; no hay condiciones de carrera.
- **Velocidad**: sin latencia real de red, el conjunto completo se ejecuta en ~10 s.
- **Cobertura del contrato de API**: se verifica que el frontend envía exactamente el payload que el backend espera.

### Herramientas

| Herramienta | Versión | Rol |
|---|---|---|
| `@playwright/test` | ^1.x | Framework de test E2E |
| Chromium | (bundled) | Browser headless |
| `page.route()` | — | Mock de red (intercepta `fetch`) |

### Simulación de Drag & Drop

`@hello-pangea/dnd` usa eventos de **ratón** (no la API HTML5 Drag & Drop), por lo que `page.dragTo()` de Playwright no funciona. El helper `dndDragTo` simula los eventos de ratón manualmente:

```typescript
async function dndDragTo(page: Page, source: Locator, target: Locator) {
  const src = await source.boundingBox();
  const tgt = await target.boundingBox();

  const sx = src.x + src.width  / 2;
  const sy = src.y + src.height / 2;
  const tx = tgt.x + tgt.width  / 2;
  const ty = tgt.y + tgt.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  // Cruzar el umbral de inicio de arrastre
  await page.mouse.move(sx + 4, sy + 4, { steps: 3 });
  // Deslizarse al destino
  await page.mouse.move(tx, ty, { steps: 20 });
  await page.mouse.up();
}
```

---

## Casos de Prueba (`e2e/position-board.spec.ts`)

### Datos de prueba (mock)

| Candidato | applicationId | Fase inicial | Score |
|---|---|---|---|
| Alice Smith | 10 | CV Review | 4.5 |
| Bob Johnson | 11 | Technical Interview | 3.2 |
| Carol White | 12 | CV Review | 0 (muestra "–") |

Pasos de entrevista (ordenados): CV Review (id:1) → Technical Interview (id:2) → Offer (id:3)

### Test 1 — Título de la posición

**Qué verifica:** el componente renderiza el `positionName` recibido de la API en el header.

```typescript
test('displays the position title in the header', async ({ page }) => {
  await expect(page.getByTestId('board-title')).toHaveText('Senior Backend Engineer');
});
```

**Selector:** `data-testid="board-title"` en `PositionBoard.tsx`

---

### Test 2 — Botón de retorno

**Qué verifica:** hacer clic en "volver" navega a `/positions`.

```typescript
test('back button navigates to /positions', async ({ page }) => {
  await page.getByTestId('back-button').click();
  await expect(page).toHaveURL(/\/positions$/);
});
```

---

### Test 3 — Columnas en orden correcto

**Qué verifica:** las 3 columnas existen y aparecen en el orden definido por `orderIndex`.

```typescript
test('renders all interview-step columns ordered correctly', async ({ page }) => {
  const columns = page.locator('[data-testid^="column-"]');
  await expect(columns).toHaveCount(3);
  await expect(columns.nth(0)).toHaveAttribute('data-testid', 'column-CV Review');
  await expect(columns.nth(1)).toHaveAttribute('data-testid', 'column-Technical Interview');
  await expect(columns.nth(2)).toHaveAttribute('data-testid', 'column-Offer');
});
```

---

### Test 4 — Candidatos en columna correcta

**Qué verifica:** cada candidato aparece en la columna que corresponde a su `currentInterviewStep`; los scores se formatean correctamente (0 → "–").

```typescript
test('places candidates in their correct columns', async ({ page }) => {
  await expect(cvColumn.getByTestId('candidate-card-10')).toBeVisible(); // Alice Smith
  await expect(cvColumn).toContainText('4.5');
  await expect(cvColumn).toContainText('–');        // Carol White, score 0
  await expect(techColumn).toContainText('Bob Johnson');
  await expect(offerColumn).toContainText('Sin candidatos');
});
```

---

### Test 5 — Actualización optimista

**Qué verifica:** tras el drag, la UI se actualiza **inmediatamente** (sin esperar la respuesta del servidor) — la tarjeta aparece en la columna destino y desaparece de la fuente.

```typescript
test('moves a card to another column with an optimistic UI update', async ({ page }) => {
  await dndDragTo(page, card, targetColumn);
  // Aserciones sin await de red — la UI debe haber cambiado ya
  await expect(targetColumn).toContainText('Alice Smith');
  await expect(sourceColumn).not.toContainText('Alice Smith');
});
```

---

### Test 6 — Validación del payload del PUT

**Qué verifica:** el body de `PUT /candidates/1` contiene `applicationId: "10"` (string) y `currentInterviewStep: "2"` (ID numérico del step destino como string).

```typescript
test('PUT payload sends numeric-string applicationId and target step id', async ({ page }) => {
  let capturedBody: string | null = null;
  await page.route(/\/candidates\/\d+$/, async (route) => {
    capturedBody = route.request().postData();
    await route.fulfill({ status: 200, ... });
  });

  await dndDragTo(page, card, targetColumn);
  await page.waitForTimeout(600);

  const body = JSON.parse(capturedBody!);
  expect(body.applicationId).toBe('10');
  expect(body.currentInterviewStep).toBe('2');
});
```

---

## Resultados de Ejecución

```
Running 6 tests using 1 worker

  ✓  1 … displays the position title in the header                  (1.5s)
  ✓  2 … back button navigates to /positions                         (1.0s)
  ✓  3 … renders all interview-step columns ordered correctly        (920ms)
  ✓  4 … places candidates in their correct columns                  (885ms)
  ✓  5 … moves a card to another column with an optimistic UI update (2.1s)
  ✓  6 … PUT payload sends numeric-string applicationId and step id  (1.8s)

  6 passed (9.7s)
```

---

## Cómo Ejecutar los Tests

### Prerrequisitos

1. El servidor de desarrollo del frontend debe estar corriendo en el puerto correcto:
   ```bash
   cd frontend
   PORT=3001 npm start
   ```
2. Los tests mockean el backend — **no es necesario** tener el servidor Express activo.

### Ejecución

```bash
# Desde la carpeta frontend/
npx playwright test e2e/position-board.spec.ts --reporter=list
```

### Opciones útiles

```bash
# Con interfaz gráfica (Playwright UI mode)
npx playwright test --ui

# Un test específico
npx playwright test -g "optimistic"

# Headed (ver el navegador)
npx playwright test --headed
```

### Configuración (`playwright.config.ts`)

```typescript
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:3001',
    headless: true,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
```

> **Nota:** el bloque `webServer` fue eliminado deliberadamente. VS Code ocupa el puerto 3000 internamente, causando conflictos. El servidor de desarrollo debe lanzarse manualmente antes de los tests.

---

## Cobertura No Cubierta (Brechas)

| Escenario | Estado | Motivo |
|---|---|---|
| Rollback al recibir error 500 | ❌ Sin test | No incluido en el sprint inicial |
| Layout responsive (mobile) | ❌ Sin test | Requiere viewport configurado |
| Candidato sin `currentInterviewStep` válido | ❌ Sin test | Caso edge no especificado |
| Múltiples drags consecutivos | ❌ Sin test | Complejidad adicional |
