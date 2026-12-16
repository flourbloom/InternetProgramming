import { test, expect } from '@playwright/test';
import { STATE } from '../test-env';

test('D5: an organiser creates an event and a student books it', async ({ browser }) => {
  // Two users in one test: one browser context each.
  const organiserContext = await browser.newContext({ storageState: STATE.organiser });
  const studentContext = await browser.newContext({ storageState: STATE.student });
  try {
    const organiser = await organiserContext.newPage();
    const student = await studentContext.newPage();

    // 1. The organiser creates an event with 2 seats using the form (a date in the future!).
    const title = `Board Game Night ${Date.now()}`;
    const futureDate = `${new Date().getFullYear() + 1}-03-15T18:00`;

    await organiser.goto('/events/new');
    await organiser.getByLabel('Title').fill(title);
    await organiser.getByLabel('Category').selectOption('social');
    await organiser.getByLabel('Starts at').fill(futureDate);
    await organiser.getByLabel('Location').fill('Student Union');
    await organiser.getByLabel('Capacity').fill('2');
    await organiser.getByLabel('Description').fill('Bring your favourite game.');
    await organiser.getByRole('button', { name: 'Create event' }).click();

    await expect(organiser.getByRole('heading', { name: title })).toBeVisible();

    // 2. The student finds it on the home page and books both seats.
    await student.goto('/');
    await student.getByRole('link', { name: title }).click();
    await student.getByLabel('Seats').fill('2');
    await student.getByRole('button', { name: 'Book' }).click();
    await expect(student).toHaveURL('/my-bookings');

    // 3. The organiser reloads the event page: "This event is full."
    await organiser.reload();
    await expect(organiser.getByText('This event is full.')).toBeVisible();
  } finally {
    // Close both contexts at the end.
    await organiserContext.close();
    await studentContext.close();
  }
});
