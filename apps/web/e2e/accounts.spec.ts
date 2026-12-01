import { expect, test, type Page } from '@playwright/test';

const USER = '11111111-1111-4111-8111-111111111111';
const token = { access_token: 'acc', refresh_token: 'ref', expires_in: 3600, user: { id: USER, email: 'ali@example.com', user_metadata: { name: 'أبو الحسن' } } };

async function mockSupabase(page: Page, uploads: unknown[]) {
  await page.route('https://mock.supabase.co/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const json = (b: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(b) });
    if (url.includes('/auth/v1/signup') || url.includes('/auth/v1/token')) return json(token);
    if (url.includes('/rest/v1/progress')) {
      if (req.method() === 'GET') return json([]);
      uploads.push(req.postDataJSON());
      return route.fulfill({ status: 201, body: '' });
    }
    if (url.includes('/rest/v1/rpc/')) return route.fulfill({ status: 204, body: '' });
    if (url.includes('/rest/v1/scores'))
      return json([
        { device_id: 'z', name: 'زينب', xp: 415 },
        { device_id: USER, name: 'أبو الحسن', xp: 340 },
        { device_id: 'm', name: 'مصطفى', xp: 310 },
        { device_id: 'h', name: 'حسين', xp: 290 },
      ]);
    if (url.includes('/rest/v1/members'))
      return json([
        { device_id: 'z', name: 'زينب', streak: 21, best_streak: 30, last_day: '2099-01-01' },
        { device_id: 'h', name: 'حسين', streak: 9, best_streak: 9, last_day: '2000-01-01' },
        { device_id: USER, name: 'أبو الحسن', streak: 13, best_streak: 13, last_day: '2099-01-01' },
      ]);
    return route.fulfill({ status: 404, body: '' });
  });
}

test('sign up, cloud backup and the XP / days leaderboard', async ({ page }) => {
  const uploads: unknown[] = [];
  await mockSupabase(page, uploads);
  await page.goto('./');
  await page.getByRole('link', { name: 'عندي حساب · سجّل دخول' }).click();
  await page.getByRole('tab', { name: 'حساب جديد' }).click();
  await page.getByLabel('الإيميل').fill('ali@example.com');
  await page.getByLabel('الرمز السري').fill('secret12');
  await page.getByRole('button', { name: 'سوّي حساب' }).click();
  // A new learner goes straight to the placement test (not back to the welcome screen).
  await expect(page.getByRole('button', { name: 'ما أعرف' })).toBeVisible();
  expect(uploads.length).toBeGreaterThan(0);
  for (let i = 0; i < 15; i++) await page.getByRole('button', { name: 'ما أعرف' }).click();
  await page.getByRole('link', { name: 'كمّل' }).click();
  await expect(page.getByLabel('شسمك؟')).toHaveValue('أبو الحسن'); // prefilled from the account
  await page.locator('input.en').fill('ITL-4821');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();

  await page.getByRole('link', { name: 'المنافسة' }).click();
  await expect(page.getByText('415 XP')).toBeVisible();
  await page.screenshot({ path: 'test-results/leaderboard-xp.png' });
  await page.getByRole('tab', { name: 'الأيام' }).click();
  await expect(page.getByText('21 يوم')).toBeVisible();
  await expect(page.getByText(/حسين/)).toBeVisible();
  await page.screenshot({ path: 'test-results/leaderboard-days.png' });

  await page.getByRole('link', { name: 'حسابي' }).click();
  await page.getByRole('link', { name: 'الإعدادات' }).click();
  await expect(page.getByText('ali@example.com')).toBeVisible();
  await page.screenshot({ path: 'test-results/settings-account.png' });
  await page.getByRole('button', { name: 'تسجيل خروج' }).click();
  await expect(page.getByRole('button', { name: /سجّل دخول أو سوّي حساب/ })).toBeVisible();
});
