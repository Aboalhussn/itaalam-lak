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
  // The stages path is the main page now; «اليوم» has the daily lesson.
  await expect(page.locator('.path-bubble')).toBeVisible();
  await page.getByRole('link', { name: 'اليوم' }).click();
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

test('stories, tap-a-word, notebook and writing offline', async ({ page, context }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'عندي كود مجموعة أصدقائي' }).click();
  await page.getByLabel('شسمك؟').fill('Test');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();
  await page.getByRole('link', { name: 'دفتري' }).click();
  await expect(page.getByText('دفترك بعده فارغ')).toBeVisible();
  await page.getByRole('link', { name: 'اليوم' }).click();
  await page.getByRole('link', { name: 'شوف كل القصص' }).click();
  await expect(page.getByText('قريت 0 من 16 قصة')).toBeVisible();
  await page.getByRole('link', { name: /My New Phone/ }).click();
  await page.locator('button.word', { hasText: 'battery' }).first().click();
  await expect(page.getByText('بطارية')).toBeVisible();
  await page.getByRole('button', { name: 'أضفها لدفتري' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'أسئلة القصة' }).click();
  for (let i = 0; i < 4; i++) {
    await page.locator('.option').first().click();
    await page.getByRole('button', { name: 'تأكيد' }).click();
    await page.getByRole('button', { name: 'التالي' }).click();
  }
  await expect(page.getByText('خلصت القصة!')).toBeVisible();
  await page.getByRole('link', { name: 'القصص' }).click();
  await expect(page.getByText('قريت 1 من 16 قصة')).toBeVisible();
  await page.getByRole('link', { name: 'دفتري' }).click();
  await expect(page.getByText('battery')).toBeVisible();
  await context.setOffline(true);
  await page.goto('./#/writing');
  await expect(page.getByRole('heading', { name: 'ماكو نت' })).toBeVisible();
});

test('profile, settings, leaderboard not connected and erase with «امسح»', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'عندي كود مجموعة أصدقائي' }).click();
  await page.getByLabel('شسمك؟').fill('Test');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();
  await page.getByRole('link', { name: 'المنافسة' }).click();
  await expect(page.getByText('المنافسة مو مربوطة بعد')).toBeVisible();
  await page.getByRole('link', { name: 'حسابي' }).click();
  await expect(page.getByText('الأوسمة')).toBeVisible();
  // Edit name, age and photo
  await page.getByRole('link', { name: 'عدّل حسابي' }).click();
  await page.getByLabel('شسمك؟').fill('علي');
  await page.getByLabel('عمرك').fill('200');
  await page.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByRole('alert')).toContainText('عمر صحيح');
  await page.getByLabel('عمرك').fill('٢٥');
  await page.locator('input[type=file]').setInputFiles({
    name: 'me.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEIGBkZGBgYGAAkBgP/0yWPZgAAAABJRU5ErkJggg==', 'base64'),
  });
  await expect(page.locator('img[src^="data:image/jpeg"]')).toBeVisible();
  await page.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByText('علي', { exact: true })).toBeVisible();
  await expect(page.getByText(/25 سنة/)).toBeVisible();
  await page.getByRole('link', { name: 'الإعدادات' }).click();
  await page.getByRole('button', { name: /المظهر/ }).click();
  await page.getByRole('button', { name: 'ليلي' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /امسح كل تقدمي/ }).click();
  const erase = page.locator('.sheet .btn-alert');
  await expect(erase).toBeDisabled();
  await page.locator('.sheet input').fill('امسح');
  await erase.click();
  await expect(page.getByRole('link', { name: 'يلا نبدي · اختبار المستوى' })).toBeVisible();
});

test('import a word file into the notebook, with and without Arabic', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'عندي كود مجموعة أصدقائي' }).click();
  await page.getByLabel('شسمك؟').fill('Test');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();
  await page.getByRole('link', { name: 'دفتري' }).click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'words.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('1. borrow\n2. kumquat\n3. commute, التنقل اليومي\nmeticulous\n'),
  });
  await expect(page.getByText('انضافت 4 كلمات لدفترك')).toBeVisible();
  await expect(page.getByText('2 لكينالها معنى من قاموس التطبيق')).toBeVisible();
  await page.getByRole('button', { name: 'كمّل' }).click();
  await expect(page.getByText('kumquat')).toBeVisible();
  await expect(page.getByText('يستعير')).toBeVisible(); // meaning filled from the app's dictionary
  await page.getByRole('button', { name: /بدون ترجمة/ }).first().click();
  await page.getByRole('textbox', { name: 'المعنى' }).fill('دقيق جداً');
  await page.getByRole('button', { name: 'حفظ' }).click();
  await expect(page.getByText('دقيق جداً', { exact: true })).toBeVisible();
  await expect(page.getByText('دقيق جداً بالتفاصيل')).toBeVisible(); // meticulous: meaning from the C1 dictionary
});

test('stages path: start a word set and take a level test', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'عندي كود مجموعة أصدقائي' }).click();
  await page.getByLabel('شسمك؟').fill('Test');
  await page.getByRole('button', { name: 'ثبّت وابدي' }).click();
  await page.getByRole('link', { name: 'المراحل' }).click();
  await expect(page.locator('.path-bubble')).toBeVisible();
  await page.locator('.path-btn.current').click();
  await page.getByRole('button', { name: 'ابدي', exact: true }).click();
  await expect(page.getByText('كلمة جديدة')).toBeVisible();
  // The A1 level test is open from the start (test out).
  await page.goto('./#/path');
  await page.getByRole('button', { name: /اختبار المستوى.*A1/ }).click();
  await page.getByRole('button', { name: 'ابدي الاختبار' }).click();
  await page.getByRole('button', { name: 'ابدي الاختبار' }).click();
  await expect(page.getByText('1 / 12')).toBeVisible();
});
