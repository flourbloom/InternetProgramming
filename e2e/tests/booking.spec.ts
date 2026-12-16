import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part D: every test starts logged in as Dara (needs C5)
// and gets its own event from the createEvent fixture (see fixtures.ts):
//   const event = await createEvent({ capacity: 5 });
test.use({ storageState: STATE.student });

test('D1: a student books seats and sees them in My bookings', async ({ page, createEvent }) => {
  // Event with 5 seats. Book 2 on its page. Expect /my-bookings and a list item
  // with the event's title that says "2 seats".
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('2');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL('/my-bookings');
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toContainText('2 seats');
});

test('D2: cancelling a booking asks first, then gives the seats back', async ({ page, createEvent, organiserApi }) => {
  // Book 3 seats through the UI, then cancel them on My bookings.
  // The app asks with confirm(): handle the dialog (check its message, then accept).
  // Expect the row to disappear, and the API (organiserApi.get) to say booked: 0.
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('3');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL('/my-bookings');
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toBeVisible();

  let dialogMessage = '';
  page.once('dialog', async (dialog) => {
    dialogMessage = dialog.message();
    await dialog.accept();
  });
  await row.getByRole('button', { name: 'Cancel' }).click();

  expect(dialogMessage).toContain(`Cancel 3 seat(s) for ${event.title}?`);
  await expect(row).toHaveCount(0);

  const res = await organiserApi.get(`/events/${event.id}`);
  expect(res.ok()).toBe(true);
  const updated = await res.json();
  expect(updated.booked).toBe(0);
});

test('D3: asking for more seats than are left shows an error and books nothing', async ({ page, createEvent }) => {
  // Event with 3 seats. Ask for 4. Expect "You can book at most 3 seats.",
  // the same URL, and no POST to /events/:id/bookings.
  const event = await createEvent({ capacity: 3 });
  await page.goto(`/events/${event.id}`);

  const bookingPosts: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes(`/events/${event.id}/bookings`)) {
      bookingPosts.push(req.url());
    }
  });

  await page.getByLabel('Seats').fill('4');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByText('You can book at most 3 seats.')).toBeVisible();
  await expect(page).toHaveURL(`/events/${event.id}`);
  expect(bookingPosts).toEqual([]);
});

test('D4: booking the same event twice is refused', async ({ page, createEvent }) => {
  // Book 1 seat, go back to the event page, book again.
  // Expect the alert "You already booked this event" (the week 10 rule, from the API).
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL('/my-bookings');

  // redo
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByRole('alert')).toContainText('You already booked this event');
});
