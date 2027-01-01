// Takes the PWA store-listing screenshots from a running production build.
//   npm run build && npm run start      (in one terminal)
//   npm run screenshots                  (in another)
// Re-run it whenever the home page or the catalog change a lot.
import { chromium } from "playwright";

const base = process.env.SCREENSHOT_URL ?? "http://localhost:3000";
const out = "public/screenshots";

const targets = [
  { name: "home", path: "/" },
  { name: "catalogo", path: "/tienda" },
];

const devices = [
  {
    form: "wide",
    options: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  },
  {
    form: "narrow",
    options: {
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    },
  },
];

const browser = await chromium.launch();
try {
  for (const { form, options } of devices) {
    const context = await browser.newContext({
      ...options,
      locale: "es-DO",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    for (const { name, path } of targets) {
      await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        await Promise.all(
          [...document.images].map((img) =>
            img.complete ? null : new Promise((r) => (img.onload = img.onerror = r)),
          ),
        );
      });
      const file = `${out}/${name}-${form}.jpg`;
      await page.screenshot({ path: file, type: "jpeg", quality: 82 });
      console.log("listo:", file);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
