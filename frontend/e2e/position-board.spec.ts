import { test, expect, Page, Locator } from '@playwright/test';

// ─── Mock data ────────────────────────────────────────────────────────────────

const MOCK_FLOW = {
  interviewFlow: {
    positionName: 'Senior Backend Engineer',
    interviewFlow: {
      id: 1,
      description: 'Standard hiring flow',
      interviewSteps: [
        { id: 1, interviewFlowId: 1, interviewTypeId: 1, name: 'CV Review',             orderIndex: 1 },
        { id: 2, interviewFlowId: 1, interviewTypeId: 2, name: 'Technical Interview',   orderIndex: 2 },
        { id: 3, interviewFlowId: 1, interviewTypeId: 3, name: 'Offer',                 orderIndex: 3 },
      ],
    },
  },
};

const MOCK_CANDIDATES = [
  { id: 1, applicationId: 10, fullName: 'Alice Smith',   currentInterviewStep: 'CV Review',           averageScore: 4.5 },
  { id: 2, applicationId: 11, fullName: 'Bob Johnson',   currentInterviewStep: 'Technical Interview', averageScore: 3.2 },
  { id: 3, applicationId: 12, fullName: 'Carol White',   currentInterviewStep: 'CV Review',           averageScore: 0   },
];

// ─── Helper: simulate @hello-pangea/dnd drag (uses mouse events, not HTML5) ──

async function dndDragTo(page: Page, source: Locator, target: Locator) {
  const src = await source.boundingBox();
  const tgt = await target.boundingBox();
  if (!src || !tgt) throw new Error('boundingBox unavailable');

  const sx = src.x + src.width  / 2;
  const sy = src.y + src.height / 2;
  const tx = tgt.x + tgt.width  / 2;
  const ty = tgt.y + tgt.height / 2;

  await page.mouse.move(sx, sy);
  await page.mouse.down();
  // small initial move to cross the drag-start threshold
  await page.mouse.move(sx + 4, sy + 4, { steps: 3 });
  // glide to the target
  await page.mouse.move(tx, ty, { steps: 20 });
  await page.mouse.up();
}

// ─── Suite ────────────────────────────────────────────────────────────────────

test.describe('Position Board – Kanban', () => {
  test.beforeEach(async ({ page }) => {
    // Intercept both GET endpoints before navigating
    await page.route('**/position/1/interviewflow', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_FLOW),
      })
    );
    await page.route('**/position/1/candidates', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_CANDIDATES),
      })
    );
    // Intercept PUT /candidates/:id (do NOT match /positions/:id/candidates)
    await page.route(/\/candidates\/\d+$/, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Candidate stage updated successfully' }),
      })
    );

    await page.goto('/positions/1');
    // Wait for the board to finish loading (spinner gone, first column visible)
    await page.getByTestId('column-CV Review').waitFor({ state: 'visible' });
  });

  // ── 1. Header ──────────────────────────────────────────────────────────────

  test('displays the position title in the header', async ({ page }) => {
    await expect(page.getByTestId('board-title')).toHaveText('Senior Backend Engineer');
  });

  test('back button navigates to /positions', async ({ page }) => {
    await page.getByTestId('back-button').click();
    await expect(page).toHaveURL(/\/positions$/);
  });

  // ── 2. Columns ─────────────────────────────────────────────────────────────

  test('renders all interview-step columns ordered correctly', async ({ page }) => {
    const columns = page.locator('[data-testid^="column-"]');
    await expect(columns).toHaveCount(3);
    await expect(columns.nth(0)).toHaveAttribute('data-testid', 'column-CV Review');
    await expect(columns.nth(1)).toHaveAttribute('data-testid', 'column-Technical Interview');
    await expect(columns.nth(2)).toHaveAttribute('data-testid', 'column-Offer');
  });

  // ── 3. Candidate placement ─────────────────────────────────────────────────

  test('places candidates in their correct columns', async ({ page }) => {
    const cvColumn   = page.getByTestId('column-CV Review');
    const techColumn = page.getByTestId('column-Technical Interview');
    const offerColumn = page.getByTestId('column-Offer');

    await expect(cvColumn.getByTestId('candidate-card-10')).toBeVisible();
    await expect(cvColumn).toContainText('Alice Smith');
    await expect(cvColumn).toContainText('4.5');

    await expect(cvColumn.getByTestId('candidate-card-12')).toBeVisible();
    await expect(cvColumn).toContainText('Carol White');
    await expect(cvColumn).toContainText('–'); // zero score shows dash

    await expect(techColumn.getByTestId('candidate-card-11')).toBeVisible();
    await expect(techColumn).toContainText('Bob Johnson');

    await expect(offerColumn).toContainText('Sin candidatos');
  });

  // ── 4. Drag & Drop – optimistic update ─────────────────────────────────────

  test('moves a card to another column with an optimistic UI update', async ({ page }) => {
    const card         = page.getByTestId('candidate-card-10');
    const targetColumn = page.getByTestId('column-Technical Interview');
    const sourceColumn = page.getByTestId('column-CV Review');

    await dndDragTo(page, card, targetColumn);

    // Optimistic: card must appear in the destination immediately
    await expect(targetColumn).toContainText('Alice Smith');
    // And be gone from the source
    await expect(sourceColumn).not.toContainText('Alice Smith');
  });

  // ── 5. PUT payload validation ──────────────────────────────────────────────

  test('PUT payload sends numeric-string applicationId and target step id', async ({ page }) => {
    let capturedBody: string | null = null;

    // Override the catch-all PUT route to also capture the body
    await page.route(/\/candidates\/\d+$/, async (route) => {
      capturedBody = route.request().postData();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'ok' }),
      });
    });

    const card         = page.getByTestId('candidate-card-10');   // applicationId=10, candidateId=1
    const targetColumn = page.getByTestId('column-Technical Interview'); // step id=2

    await dndDragTo(page, card, targetColumn);

    // Give the async PUT a moment to fire
    await page.waitForTimeout(600);

    expect(capturedBody).not.toBeNull();
    const body = JSON.parse(capturedBody!);
    // applicationId must be a string that parses to 10
    expect(body.applicationId).toBe('10');
    // currentInterviewStep must be the TARGET step's numeric ID as a string
    expect(body.currentInterviewStep).toBe('2');
  });

  // ── 6. Rollback on API 500 ─────────────────────────────────────────────────

  test('reverts card to original column when PUT returns 500', async ({ page }) => {
    // Register a more specific route AFTER beforeEach so it takes priority (LIFO)
    await page.route(/\/candidates\/\d+$/, (route) =>
      route.fulfill({ status: 500, body: 'Internal Server Error' })
    );

    const card         = page.getByTestId('candidate-card-10');  // Alice Smith, applicationId=10
    const sourceColumn = page.getByTestId('column-CV Review');
    const targetColumn = page.getByTestId('column-Technical Interview');

    await dndDragTo(page, card, targetColumn);

    // After the failed PUT the hook reverts the optimistic update.
    // Use auto-retrying assertions so we don't need an arbitrary waitForTimeout
    // while still being tolerant of async state updates.
    await expect(sourceColumn).toContainText('Alice Smith');
    await expect(targetColumn).not.toContainText('Alice Smith');
  });
});
