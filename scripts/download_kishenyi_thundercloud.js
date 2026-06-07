const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const HISTORY_URL = "https://equ-idjwi-site01.sparkmeter.cloud/history";
const SITE_KEY = "equ_kishenyi";
const MONTHS = [
  ["Jan", 1],
  ["Feb", 2],
  ["Mar", 3],
  ["Apr", 4],
  ["May", 5],
  ["June", 6],
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

async function main() {
  const email = process.env.SPARKMETER_EMAIL;
  const password = process.env.SPARKMETER_PASSWORD;
  if (!email || !password) throw new Error("Missing SPARKMETER_EMAIL or SPARKMETER_PASSWORD.");

  const drcRoot = process.env.DRC_ROOT || "C:\\Users\\Daudi\\Desktop\\DRC Data";
  for (const [monthName] of MONTHS) {
    ensureDir(path.join(drcRoot, "Kishenyi", "2026", monthName));
  }

  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1200 }, acceptDownloads: true });
  await page.goto(HISTORY_URL, { waitUntil: "networkidle", timeout: 60000 });

  await page.locator('input[name="email"], input[type="text"]').first().fill(email);
  await page.locator('input[type="password"]').first().fill(password);
  await Promise.all([
    page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}),
    page.getByRole("button", { name: /login/i }).first().click(),
  ]);
  await page.waitForTimeout(3000);

  const body = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  if (/Invalid password|Please log in|Login/i.test(body) && !/History/i.test(body)) {
    await browser.close();
    throw new Error("ThunderCloud login did not reach History. The tenant recognized the email but rejected the password.");
  }

  console.log(`Logged in to ThunderCloud. Site key target: ${SITE_KEY}`);
  console.log("History page reached; implement site/date control selection once authenticated controls are visible.");
  await browser.close();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
