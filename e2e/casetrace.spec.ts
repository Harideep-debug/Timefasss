import { test, expect } from '@playwright/test';

test('Full CaseTrace E2E: Hero -> Volty Login -> Student 2-step Verify -> Admin Handover', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. Load Hero + Volty Login
  const comicAssetPromise = page.waitForResponse((res) =>
    res.url().includes('/comic/panel-walk.webp') && res.status() === 200
  );
  await page.goto('/');
  await comicAssetPromise;

  await expect(page.getByText('Beep boop. Who goes there?')).toBeVisible();

  // 2. Student Instant Demo Sign-In
  await page.getByRole('button', { name: /Instant Demo: Student/i }).click();
  await expect(page.getByText('STUDENT PORTAL')).toBeVisible({ timeout: 10_000 });

  // 3. Complete 2-step ownership verification on default match
  const answerInput = page.getByLabel('Type your ownership verification answer');
  await answerInput.fill('holographic astronaut sticker');
  await page.getByRole('button', { name: 'Submit verification answer' }).click();

  await expect(page.getByText(/Step 2 of 2/i)).toBeVisible({ timeout: 10_000 });
  await answerInput.fill('matte black finish');
  await page.getByRole('button', { name: 'Submit verification answer' }).click();

  // Verify 6-digit PIN unlocked
  await expect(page.getByText('6-Digit Pickup PIN')).toBeVisible({ timeout: 10_000 });

  // 4. Sign out and sign in as Desk Officer (Admin)
  await page.getByRole('button', { name: 'Switch Account or Sign Out' }).click();
  await expect(page.getByText('Beep boop. Who goes there?')).toBeVisible();

  await page.getByRole('button', { name: /Instant Demo: Desk Officer/i }).click();
  await expect(page.getByText('ADMIN & SECURITY DESK')).toBeVisible({ timeout: 10_000 });

  // 5. Confirm Handover in Admin Desk
  const confirmBtn = page.getByRole('button', { name: 'Confirm Handover' }).first();
  await expect(confirmBtn).toBeVisible();
  await confirmBtn.click();
  await expect(page.getByText('Handover Complete').first()).toBeVisible({ timeout: 10_000 });

  expect(pageErrors).toEqual([]);
});
