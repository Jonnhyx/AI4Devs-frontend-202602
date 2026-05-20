# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: position-board.spec.ts >> Position Board – Kanban >> renders all interview-step columns ordered correctly
- Location: e2e\position-board.spec.ts:93:7

# Error details

```
Test timeout of 30000ms exceeded while running "beforeEach" hook.
```

```
Error: locator.waitFor: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByTestId('column-CV Review') to be visible

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - generic [ref=e4]:
    - button "Volver al listado de posiciones" [ref=e5] [cursor=pointer]:
      - img [ref=e6]
    - heading "Senior Full-Stack Engineer" [level=5] [ref=e8]
  - generic [ref=e10]:
    - generic [ref=e12]:
      - generic [ref=e13]:
        - generic [ref=e14]: Initial Screening
        - generic [ref=e15]: "2"
      - generic [ref=e16]:
        - button "Carlos García –" [ref=e17]:
          - generic [ref=e18]:
            - paragraph [ref=e19]: Carlos García
            - generic [ref=e20]:
              - img [ref=e21]
              - generic [ref=e23]: –
        - button "Jane Smith 4.0" [ref=e24]:
          - generic [ref=e25]:
            - paragraph [ref=e26]: Jane Smith
            - generic [ref=e27]:
              - img [ref=e28]
              - generic [ref=e30]: "4.0"
    - generic [ref=e32]:
      - generic [ref=e33]:
        - generic [ref=e34]: Technical Interview
        - generic [ref=e35]: "0"
      - generic [ref=e37]: Sin candidatos
    - generic [ref=e39]:
      - generic [ref=e40]:
        - generic [ref=e41]: Manager Interview
        - generic [ref=e42]: "1"
      - button "John Doe 5.0" [ref=e44]:
        - generic [ref=e45]:
          - paragraph [ref=e46]: John Doe
          - generic [ref=e47]:
            - img [ref=e48]
            - generic [ref=e50]: "5.0"
```

# Test source

```ts
  1   | import { test, expect, Page, Locator } from '@playwright/test';
  2   | 
  3   | // ─── Mock data ────────────────────────────────────────────────────────────────
  4   | 
  5   | const MOCK_FLOW = {
  6   |   interviewFlow: {
  7   |     positionName: 'Senior Backend Engineer',
  8   |     interviewFlow: {
  9   |       id: 1,
  10  |       description: 'Standard hiring flow',
  11  |       interviewSteps: [
  12  |         { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'CV Review',             orderIndex: 1 },
  13  |         { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Technical Interview',   orderIndex: 2 },
  14  |         { id: 3, interviewFlowId: 1, interviewTypeId: 3, name: 'Offer',                 orderIndex: 3 },
  15  |       ],
  16  |     },
  17  |   },
  18  | };
  19  | 
  20  | const MOCK_CANDIDATES = [
  21  |   { id: 1, applicationId: 10, fullName: 'Alice Smith',   currentInterviewStep: 'CV Review',           averageScore: 4.5 },
  22  |   { id: 2, applicationId: 11, fullName: 'Bob Johnson',   currentInterviewStep: 'Technical Interview', averageScore: 3.2 },
  23  |   { id: 3, applicationId: 12, fullName: 'Carol White',   currentInterviewStep: 'CV Review',           averageScore: 0   },
  24  | ];
  25  | 
  26  | // ─── Helper: simulate @hello-pangea/dnd drag (uses mouse events, not HTML5) ──
  27  | 
  28  | async function dndDragTo(page: Page, source: Locator, target: Locator) {
  29  |   const src = await source.boundingBox();
  30  |   const tgt = await target.boundingBox();
  31  |   if (!src || !tgt) throw new Error('boundingBox unavailable');
  32  | 
  33  |   const sx = src.x + src.width  / 2;
  34  |   const sy = src.y + src.height / 2;
  35  |   const tx = tgt.x + tgt.width  / 2;
  36  |   const ty = tgt.y + tgt.height / 2;
  37  | 
  38  |   await page.mouse.move(sx, sy);
  39  |   await page.mouse.down();
  40  |   // small initial move to cross the drag-start threshold
  41  |   await page.mouse.move(sx + 4, sy + 4, { steps: 3 });
  42  |   // glide to the target
  43  |   await page.mouse.move(tx, ty, { steps: 20 });
  44  |   await page.mouse.up();
  45  | }
  46  | 
  47  | // ─── Suite ────────────────────────────────────────────────────────────────────
  48  | 
  49  | test.describe('Position Board – Kanban', () => {
  50  |   test.beforeEach(async ({ page }) => {
  51  |     // Intercept both GET endpoints before navigating
  52  |     await page.route('**/positions/1/interviewflow', (route) =>
  53  |       route.fulfill({
  54  |         status: 200,
  55  |         contentType: 'application/json',
  56  |         body: JSON.stringify(MOCK_FLOW),
  57  |       })
  58  |     );
  59  |     await page.route('**/positions/1/candidates', (route) =>
  60  |       route.fulfill({
  61  |         status: 200,
  62  |         contentType: 'application/json',
  63  |         body: JSON.stringify(MOCK_CANDIDATES),
  64  |       })
  65  |     );
  66  |     // Intercept PUT /candidates/:id (do NOT match /positions/:id/candidates)
  67  |     await page.route(/\/candidates\/\d+$/, (route) =>
  68  |       route.fulfill({
  69  |         status: 200,
  70  |         contentType: 'application/json',
  71  |         body: JSON.stringify({ message: 'Candidate stage updated successfully' }),
  72  |       })
  73  |     );
  74  | 
  75  |     await page.goto('/positions/1');
  76  |     // Wait for the board to finish loading (spinner gone, first column visible)
> 77  |     await page.getByTestId('column-CV Review').waitFor({ state: 'visible' });
      |                                                ^ Error: locator.waitFor: Test timeout of 30000ms exceeded.
  78  |   });
  79  | 
  80  |   // ── 1. Header ──────────────────────────────────────────────────────────────
  81  | 
  82  |   test('displays the position title in the header', async ({ page }) => {
  83  |     await expect(page.getByTestId('board-title')).toHaveText('Senior Backend Engineer');
  84  |   });
  85  | 
  86  |   test('back button navigates to /positions', async ({ page }) => {
  87  |     await page.getByTestId('back-button').click();
  88  |     await expect(page).toHaveURL(/\/positions$/);
  89  |   });
  90  | 
  91  |   // ── 2. Columns ─────────────────────────────────────────────────────────────
  92  | 
  93  |   test('renders all interview-step columns ordered correctly', async ({ page }) => {
  94  |     const columns = page.locator('[data-testid^="column-"]');
  95  |     await expect(columns).toHaveCount(3);
  96  |     await expect(columns.nth(0)).toHaveAttribute('data-testid', 'column-CV Review');
  97  |     await expect(columns.nth(1)).toHaveAttribute('data-testid', 'column-Technical Interview');
  98  |     await expect(columns.nth(2)).toHaveAttribute('data-testid', 'column-Offer');
  99  |   });
  100 | 
  101 |   // ── 3. Candidate placement ─────────────────────────────────────────────────
  102 | 
  103 |   test('places candidates in their correct columns', async ({ page }) => {
  104 |     const cvColumn   = page.getByTestId('column-CV Review');
  105 |     const techColumn = page.getByTestId('column-Technical Interview');
  106 |     const offerColumn = page.getByTestId('column-Offer');
  107 | 
  108 |     await expect(cvColumn.getByTestId('candidate-card-10')).toBeVisible();
  109 |     await expect(cvColumn).toContainText('Alice Smith');
  110 |     await expect(cvColumn).toContainText('4.5');
  111 | 
  112 |     await expect(cvColumn.getByTestId('candidate-card-12')).toBeVisible();
  113 |     await expect(cvColumn).toContainText('Carol White');
  114 |     await expect(cvColumn).toContainText('–'); // zero score shows dash
  115 | 
  116 |     await expect(techColumn.getByTestId('candidate-card-11')).toBeVisible();
  117 |     await expect(techColumn).toContainText('Bob Johnson');
  118 | 
  119 |     await expect(offerColumn).toContainText('Sin candidatos');
  120 |   });
  121 | 
  122 |   // ── 4. Drag & Drop – optimistic update ─────────────────────────────────────
  123 | 
  124 |   test('moves a card to another column with an optimistic UI update', async ({ page }) => {
  125 |     const card         = page.getByTestId('candidate-card-10');
  126 |     const targetColumn = page.getByTestId('column-Technical Interview');
  127 |     const sourceColumn = page.getByTestId('column-CV Review');
  128 | 
  129 |     await dndDragTo(page, card, targetColumn);
  130 | 
  131 |     // Optimistic: card must appear in the destination immediately
  132 |     await expect(targetColumn).toContainText('Alice Smith');
  133 |     // And be gone from the source
  134 |     await expect(sourceColumn).not.toContainText('Alice Smith');
  135 |   });
  136 | 
  137 |   // ── 5. PUT payload validation ──────────────────────────────────────────────
  138 | 
  139 |   test('PUT payload sends numeric-string applicationId and target step id', async ({ page }) => {
  140 |     let capturedBody: string | null = null;
  141 | 
  142 |     // Override the catch-all PUT route to also capture the body
  143 |     await page.route(/\/candidates\/\d+$/, async (route) => {
  144 |       capturedBody = route.request().postData();
  145 |       await route.fulfill({
  146 |         status: 200,
  147 |         contentType: 'application/json',
  148 |         body: JSON.stringify({ message: 'ok' }),
  149 |       });
  150 |     });
  151 | 
  152 |     const card         = page.getByTestId('candidate-card-10');   // applicationId=10, candidateId=1
  153 |     const targetColumn = page.getByTestId('column-Technical Interview'); // step id=2
  154 | 
  155 |     await dndDragTo(page, card, targetColumn);
  156 | 
  157 |     // Give the async PUT a moment to fire
  158 |     await page.waitForTimeout(600);
  159 | 
  160 |     expect(capturedBody).not.toBeNull();
  161 |     const body = JSON.parse(capturedBody!);
  162 |     // applicationId must be a string that parses to 10
  163 |     expect(body.applicationId).toBe('10');
  164 |     // currentInterviewStep must be the TARGET step's numeric ID as a string
  165 |     expect(body.currentInterviewStep).toBe('2');
  166 |   });
  167 | 
  168 |   // ── 6. Rollback on API 500 ─────────────────────────────────────────────────
  169 | 
  170 |   test('reverts card to original column when PUT returns 500', async ({ page }) => {
  171 |     // Register a more specific route AFTER beforeEach so it takes priority (LIFO)
  172 |     await page.route(/\/candidates\/\d+$/, (route) =>
  173 |       route.fulfill({ status: 500, body: 'Internal Server Error' })
  174 |     );
  175 | 
  176 |     const card         = page.getByTestId('candidate-card-10');  // Alice Smith, applicationId=10
  177 |     const sourceColumn = page.getByTestId('column-CV Review');
```