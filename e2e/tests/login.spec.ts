import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { STATE, users } from '../test-env';

test.describe('logged out', () => {
  test('C1: an empty form shows errors and sends nothing', async ({ page }) => {
    await page.goto('/login');
    // Record the requests the page sends: page.on('request', req => ...)
    const requests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/auth/')) requests.push(req.url());
    });
    await page.getByRole('button', { name: 'Log in' }).click();

    // Submit the empty login form. Expect "Enter a valid email address." and
    // "Enter your password.", and no request to /auth/.
    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    expect(requests).toEqual([]);
  });

  test('C2: a wrong password shows the API error', async ({ page }) => {
    // Use the LoginPage page object. Expect the alert "Invalid email or password"
    // and the URL still /login.
    const login = new LoginPage(page);
    await login.goto();
    await login.logIn(users.student.email, 'wrong-password');
    await expect(login.error).toHaveText('Invalid email or password');
    await expect(page).toHaveURL('/login');
  });

  test('C3: a new student creates an account and is logged in', async ({ page }) => {
    // Switch the login page to "Create an account". Use a unique email
    await page.goto('/login');
    await page.getByRole('button', { name: 'No account yet? Create one' }).click();
    // (`lina.${Date.now()}@example.edu`) so the test can run again.
    await page.getByRole('textbox', { name: 'Name' }).fill('Lina Lina');
    await page.getByRole('textbox', { name: 'Email' }).fill(`lina.${Date.now()}@example.edu`);
    await page.getByRole('textbox', { name: 'Password' }).fill('lina12345678');
    await page.getByRole('button', { name: 'Create account' }).click();
    // Expect the home page, the new name in the header and a "Log out" button.
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('banner')).toContainText('Lina Lina');
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  });
});

test.describe('logged in as a student', () => {
  // Needs C5 (the student's saved state)
  test.use({ storageState: STATE.student });

  test('C4: a student who opens /events/new is sent back with a notice', async ({ page }) => {
    // Expect the URL /?denied=1, the alert "Only organisers can create events."
    await page.goto('/events/new');
    await expect(page).toHaveURL('/?denied=1');
    await expect(page.getByRole('alert')).toContainText('Only organisers can create events.');
    // and no "New event" link.
    await expect(page.getByRole('link', { name: 'New event' })).not.toBeVisible();
  });

  test('C6: logging out hides the private pages', async ({ page }) => {
    // Log out with the header button. Expect "Log in", no "My bookings",
    await page.goto('/');
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'My bookings' })).not.toBeVisible();
    // and /my-bookings now redirects to /login?redirect=/my-bookings.
    await page.goto('/my-bookings');
    await expect(page).toHaveURL('/login?redirect=/my-bookings');
  });
});
