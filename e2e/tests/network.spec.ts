import { test, expect } from '../fixtures';
import { API_URL, STATE, WEB_URL } from '../test-env';

test('E1: a slow API shows "Loading..." first', async ({ page }) => {
  await page.route(`${API_URL}/events`, async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });

  await page.goto('/');
  await expect(page.getByRole('status')).toHaveText('Loading...');
  await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveCount(0);
});

test.describe('as a student', () => {
  test.use({ storageState: STATE.student });

  test('E2: the API error of a booking is shown on the page', async ({ page, createEvent }) => {
    const event = await createEvent({ capacity: 5 });

    await page.route(`${API_URL}/events/${event.id}/bookings`, async (route) => {
      await route.fulfill({
        status: 409,
        json: { statusCode: 409, message: 'Only 1 seat(s) left', error: 'Conflict' },
      });
    });

    await page.goto(`/events/${event.id}`);
    await page.getByLabel('Seats').fill('2');
    await page.getByRole('button', { name: 'Book' }).click();

    await expect(page.getByRole('alert')).toContainText('Only 1 seat(s) left');
    await expect(page.getByRole('button', { name: 'Book' })).toBeEnabled();
  });
});

test.describe('with an expired token', () => {
  test.use({
    storageState: {
      cookies: [],
      origins: [
        {
          origin: WEB_URL,
          localStorage: [{ name: 'campus-events-token', value: 'expired.token.value' }],
        },
      ],
    },
  });

  test('E3: the app logs you out instead of breaking', async ({ page }) => {
    const me = page.waitForResponse(`${API_URL}/auth/me`);
    await page.goto('/');
    expect((await me).status()).toBe(401);

    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Git Workshop' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('campus-events-token'))).toBeNull();
  });
});
