import { expect, test, type Page } from '@playwright/test';

async function onboard(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'اتعلم لك' })).toBeVisible();
  await page.getByRole('link', { name: 'يلا نبدي · اختبار المستوى' }).click();
  for (let i = 0; i < 15; i++) {
    await page.getByRole('button', { name: 'ما أعرف' }).click();
  }
  await expect(page.getByText('عاشت إيدك! مستواك')).toBeVisible();
  await page.getByRole('link', { name: 'كمّل' }).click();
  await page.getByLabel('شسمك؟').fill('أبو الحسن');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();
  await expect(page.getByRole('heading', { name: 'أبو الحسن' })).toBeVisible();
}

test('onboarding and a full daily lesson', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'ابدي الدرس' }).click();
  const learn = page.getByRole('button', { name: 'عرفتها · التالي' });
  const listen = page.getByRole('heading', { name: 'اسمع ورتّب الجملة' });
  const speak = page.getByRole('heading', { name: 'انطق الجملة' });
  const grammar = page.getByRole('button', { name: 'فهمتها' });
  const quizOption = page.locator('.option');
  const result = page.getByRole('heading', { name: 'نتيجة الاختبار' });
  for (let guard = 0; guard < 60; guard++) {
    await expect(learn.or(listen).or(speak).or(grammar).or(quizOption.first()).or(result)).toBeVisible();
    if (await result.isVisible()) break;
    if (await learn.isVisible()) await learn.click();
    else if (await listen.isVisible()) {
      await page.locator('.listen-chip').first().click();
      await page.getByRole('button', { name: 'تحقّق' }).click();
      await page.locator('.feedback .btn').click();
    } else if (await speak.isVisible()) await page.locator('.foot .btn').click();
    else if (await grammar.isVisible()) {
      while (await page.locator('.body .chip-toggle').first().isVisible()) await page.locator('.body .chip-toggle').first().click();
      await grammar.click();
    } else {
      await quizOption.first().click();
      await page.locator('.feedback .btn').click();
    }
  }
  await expect(page.getByRole('heading', { name: 'نتيجة الاختبار' })).toBeVisible();
  await page.getByRole('button', { name: 'خلصت' }).click();
  await expect(page.getByRole('heading', { name: 'خلصت درس اليوم' })).toBeVisible();
  await page.getByRole('link', { name: 'رجوع للرئيسية' }).click();
  await expect(page.getByRole('link', { name: 'خلصت درس اليوم' })).toBeVisible();
  // Progress survives a reload (IndexedDB)
  await page.reload();
  await expect(page.getByRole('link', { name: 'خلصت درس اليوم' })).toBeVisible();
});
