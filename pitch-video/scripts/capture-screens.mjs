import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/screens');
const BASE_URL = process.env.KOMPASS_URL || 'http://localhost:5173';

// Monday 7 December 2026 at 07:32 CET — a real morning school day right before 08:15 class.
const FIXED_TIMESTAMP = new Date('2026-12-07T07:32:00+01:00').getTime();
const FIXED_ISO_DATE = '2026-12-07';

async function settle(page, ms = 900) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      locale: 'nb-NO',
      timezoneId: 'Europe/Oslo',
      colorScheme: 'light',
    });

    const page = await context.newPage();

    // Shift ONLY Date (leaving performance.now / requestAnimationFrame real so motion/react finishes cleanly).
    await page.addInitScript((fixedTs) => {
      const RealDate = Date;
      const bootReal = RealDate.now();
      class ShiftedDate extends RealDate {
        constructor(...args) {
          if (args.length === 0) {
            super(fixedTs + (RealDate.now() - bootReal));
          } else {
            super(...args);
          }
        }
        static now() {
          return fixedTs + (RealDate.now() - bootReal);
        }
      }
      // Preserve static methods
      ShiftedDate.UTC = RealDate.UTC;
      ShiftedDate.parse = RealDate.parse;
      window.Date = ShiftedDate;

      if (!sessionStorage.getItem('__capture_init')) {
        localStorage.clear();
        sessionStorage.setItem('__capture_init', '1');
      }
    }, FIXED_TIMESTAMP);

    // 1. Home screen (Hjem)
    console.log('Capturing home.png ...');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => !document.body.innerText.includes('Henter reise'),
      null,
      { timeout: 15000 },
    ).catch(() => {});
    await settle(page, 1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'home.png') });

    // 2. Timetable (Timeplan — Day view)
    console.log('Capturing timetable.png ...');
    await page.goto(`${BASE_URL}/timeplan`, { waitUntil: 'networkidle' });
    await settle(page, 900);
    await page.screenshot({ path: path.join(OUT_DIR, 'timetable.png') });

    // 3. Travel (Reise — live Ruter/Entur morning trip to school)
    console.log('Capturing travel.png ...');
    await page.goto(`${BASE_URL}/reise?dag=${FIXED_ISO_DATE}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => document.body.innerText.includes('Gå hjemmefra') || document.body.innerText.includes('Fikk ikke hentet'),
      null,
      { timeout: 20000 },
    ).catch(() => {});
    await settle(page, 1100);
    await page.screenshot({ path: path.join(OUT_DIR, 'travel.png') });
    await page.screenshot({ path: path.join(OUT_DIR, 'travel-full.png'), fullPage: true });

    // 4. Absence report sheet (Meld fravær med reisen som grunn)
    console.log('Capturing absence-report.png ...');
    await page.goto(`${BASE_URL}/meldinger?fravaer=${FIXED_ISO_DATE}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Meld fravær', { timeout: 10000 });
    await settle(page, 600);

    const chooseClassesBtn = page.getByRole('radio', { name: 'Velg timer' });
    if (await chooseClassesBtn.count()) {
      await chooseClassesBtn.click();
      await settle(page, 400);
      const firstCheckbox = page.locator('input[type="checkbox"]').first();
      if (await firstCheckbox.count()) {
        await firstCheckbox.check();
      }
    }

    const transportChip = page.getByRole('button', { name: 'Transport' });
    if (await transportChip.count()) {
      await transportChip.click();
    }

    const noteBox = page.locator('textarea').first();
    if (await noteBox.count()) {
      await noteBox.fill('Bussen er forsinket på vei til skolen, mister første økt.');
    }
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      // Scroll inside the sheet body slightly so Transport + Note + Recipient info are all visible.
      const scroller = document.querySelector('[role="dialog"] .overflow-y-auto');
      if (scroller) scroller.scrollTop = 140;
    });
    await settle(page, 700);
    await page.screenshot({ path: path.join(OUT_DIR, 'absence-report.png') });

    // 5. Assessments — Fravær tab (Red 10% + "Legg til dokumentasjon" AND Yellow 8%)
    console.log('Capturing assessments-absence.png ...');
    await page.goto(`${BASE_URL}/vurderinger?vis=fravaer`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Legg til dokumentasjon', { timeout: 10000 });
    await settle(page, 1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'assessments-absence.png') });
    await page.screenshot({ path: path.join(OUT_DIR, 'assessments-absence-full.png'), fullPage: true });

    // 6. Portfolio grid + full entry page with competence goals
    console.log('Capturing portfolio-grid.png ...');
    await page.goto(`${BASE_URL}/portefolje`, { waitUntil: 'networkidle' });
    await settle(page, 1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'portfolio-grid.png') });

    console.log('Capturing portfolio-entry.png (fullPage) ...');
    await page.goto(`${BASE_URL}/portefolje/pe-weld`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Kompetansemål det kan passe til', { timeout: 10000 });
    await settle(page, 1000);
    await page.screenshot({ path: path.join(OUT_DIR, 'portfolio-entry.png'), fullPage: true });
    await page.evaluate(() => {
      const heading = Array.from(document.querySelectorAll('h3')).find((el) =>
        el.textContent?.includes('Dette viser du'),
      );
      if (heading) {
        const rect = heading.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + rect.top - 24, behavior: 'instant' });
      }
    });
    await settle(page, 500);
    await page.screenshot({ path: path.join(OUT_DIR, 'portfolio-competence.png') });

    console.log('All screenshots captured to:', OUT_DIR);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
