import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { createServer } from "vite-plus";
import type { Portrait } from "./studio.ts";

const executablePath = process.env["CHROMIUM"];
if (!executablePath) throw new Error("Set CHROMIUM to a Chromium executable");

const web = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({ root: web, server: { port: 4409, host: "127.0.0.1" } });
await server.listen();
const browser = await chromium.launch({ executablePath, args: ["--ignore-gpu-blocklist"] });

try {
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:4409/portraits/index.html");
  await page.waitForFunction(() => "ready" in window);
  const portraits = await page.evaluate(
    () => (window as unknown as { portraits: ReadonlyArray<Portrait> }).portraits,
  );
  for (const { name, image } of portraits) {
    const file = `${web}/public/portraits/${name}.webp`;
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(image.slice(image.indexOf(",") + 1), "base64"));
  }
} finally {
  await browser.close();
  await server.close();
}
