import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part F: these 4 tests fail. The app is fine: each test is wrong.
// Find why (read the error, open the trace), fix the TEST, and write one line
// above it saying what was wrong. Do not change the app.

test.describe('as organiser', () => {
  test.use({ storageState: STATE.organiser });

  test('F1: booking opens My bookings', async ({ page, createEvent }) => {
    const event = await createEvent({ capacity: 5 });
    await page.goto(`/events/${event.id}`);
    await page.getByLabel('Seats').fill('1');
    await page.getByRole('button', { name: 'Book' }).click();
    // Was synchronous expect(page.url()) which checked before navigation completed.
    await expect(page).toHaveURL('/my-bookings');
  });

  test('F3: cancelling a booking', async ({ page, createEvent, organiserApi }) => {
    const event = await createEvent({ capacity: 5 });
    await organiserApi.post(`/events/${event.id}/bookings`, { data: { seats: 1 } });

    await page.goto('/my-bookings');
    const row = page.getByRole('listitem').filter({ hasText: event.title });
    // Was missing a dialog handler, so Playwright auto-dismissed the confirm() dialog.
    page.once('dialog', (d) => d.accept());
    await row.getByRole('button', { name: 'Cancel' }).click();
    await expect(row).toBeHidden();
  });

  test('F4: creating an event', async ({ page }) => {
    await page.goto('/events/new');
    await page.getByLabel('Title').fill(`Hack Day ${Date.now()}`);
    // Was a hardcoded date in the past ('2026-11-20T10:00'), which failed validation.
    const startsAt = `${new Date().getFullYear() + 1}-11-20T10:00`;
    await page.getByLabel('Starts at').fill(startsAt);
    await page.getByLabel('Location').fill('Lab 3');
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page).toHaveURL(/\/events\/\d+$/);
  });
});

test('F2: opening the Git Workshop', async ({ page }) => {
  await page.goto('/');
  // Was an ambiguous getByText('Workshop') that matched 4 elements (strict mode violation).
  await page.getByRole('link', { name: 'Git Workshop' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Git Workshop');
});
