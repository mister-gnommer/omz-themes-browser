import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Theme } from "../site/src/catalog.ts";

test("production resources stay under the project path", async ({ page, request, baseURL }) => {
  expect((await request.get("/themes.json")).status()).toBe(404);
  const outside: string[] = [];
  page.on("request", req => {
    if (!req.url().startsWith(baseURL!)) outside.push(req.url());
  });
  const manifest = page.waitForResponse("**/previews/manifest.json");
  await page.goto("./");
  expect((await manifest).ok()).toBe(true);
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("main").getByRole("img").first()).toHaveJSProperty("complete", true);
  await expect.poll(() => page.locator("main img").first().evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(outside).toEqual([]);
});

const themes: Theme[] = JSON.parse(readFileSync("data/themes.json", "utf8")).themes;
themes.sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1);

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

function tile(page: Page, name: string) {
  return page.locator("li").filter({ has: page.getByRole("heading", { name, exact: true }) });
}

async function results(page: Page, expected: Theme[]) {
  await expect(page.locator("main [aria-live=polite]")).toHaveText(expected.length + " of " + themes.length + " themes");
  await expect(page.locator("li:visible h3")).toHaveText(expected.map(t => t.name));
}

test("catalog, credit and stable anchors", async ({ page }) => {
  await page.goto("./");
  await results(page, themes);
  await expect(page.getByRole("contentinfo")).toContainText("Oh My Zsh");
  for (const name of ["NOTICE", "LICENSE"]) {
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute("href", new RegExp(name + "$"));
  }
  await page.getByRole("searchbox").fill(" WEZM+ ");
  await expect(page.getByRole("link", { name: "Wiki" })).toHaveAttribute("href", /#wezm-1$/);
});

test("invalid catalog announces an error", async ({ page }) => {
  await page.route("**/themes.json", route => route.fulfill({ json: {} }));
  await page.goto("./");
  await expect(page.getByRole("alert")).toContainText("Couldn't load");
  await expect(page.getByRole("main")).toBeHidden();
});

test("neutral rows, combined matching, URL restoration and keyboard reset", async ({ page }) => {
  await page.goto("./?keep=1&show=time&hide=time#top");
  await results(page, themes);
  const length = await page.evaluate(() => history.length);

  // Adding a neutral row leaves the URL and results unchanged.
  const choose = page.getByText("Choose your filters", { exact: true });
  await choose.press("Enter");
  await button(page, "Clock").press("Space");
  await expect(page.getByText("Choose Yes or No", { exact: true })).toBeVisible();
  await expect(page.locator("input:checked")).toHaveCount(0);
  await expect(page).toHaveURL(/\?keep=1#top$/);
  await results(page, themes);

  // Combine a required and an excluded fact in one history entry.
  await page.getByRole("radio", { name: "Yes" }).press("Space");
  await results(page, themes.filter(t => t.tags.time));
  await button(page, "Two lines").click();
  await page.getByRole("group", { name: "Two lines" }).getByText("No", { exact: true }).click();
  const matches = themes.filter(t => t.tags.time && !t.tags["two-line"]);
  await results(page, matches);
  await expect(page).toHaveURL(/\?keep=1&show=time&hide=two-line#top$/);
  expect(await page.evaluate(() => history.length)).toBe(length);

  // Restored rows retain keyboard navigation and reset behavior.
  await page.reload();
  await results(page, matches);
  await button(page, "Remove Clock").press("Enter");
  await expect(page.getByRole("group", { name: "Two lines" })).toBeFocused();
  await page.getByRole("searchbox").fill("no-such-theme");
  await results(page, []);
  await button(page, "Reset filters").press("Enter");
  await results(page, themes);
  await expect(page.getByRole("heading", { name: /of .* themes/ })).toBeFocused();
  await expect(page).toHaveURL(/\?keep=1#top$/);
});

test("transfer reveals only on arrival and tolerates interruption", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 980 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Hold real animations midway so even a slow runner can inspect the in-flight state.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const flight = animate.apply(this, args);
      flight.pause();
      flight.currentTime = Number(flight.effect!.getTiming().duration) / 2;
      return flight;
    };
  });
  await page.goto("./");
  await page.getByText("Choose your filters", { exact: true }).click();

  // An incoming row stays hidden until its animation finishes.
  const chip = page.getByRole("button", { name: /^(✓ )?Clock$/ });
  const row = page.locator("fieldset");
  const flights = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === "paused").length);
  await chip.click();
  await expect.poll(flights).toBe(1);
  await expect(row).toHaveCount(1);
  await expect(row).toBeHidden();
  await page.evaluate(() => scrollBy(0, 20));
  await page.setViewportSize({ width: 1300, height: 940 });
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  await expect(row).toBeVisible();

  // The return trip follows the chip when the page moves.
  await button(page, "Remove Clock").click();
  await expect.poll(flights).toBe(1);
  await expect(row).toHaveCount(0);
  await page.evaluate(() => scrollBy(0, 40));
  await expect.poll(() => chip.evaluate(el => {
    const effect = document.getAnimations().find(a => a.playState === "paused")?.effect;
    if (!(effect instanceof KeyframeEffect)) return false;
    const end = effect.getKeyframes().at(-1)?.transform;
    return Math.abs(new DOMMatrix(String(end)).m42 - el.getBoundingClientRect().top) < 1;
  })).toBe(true);

  // Re-selecting during the return trip replaces it with one incoming animation.
  await chip.click();
  await expect.poll(flights).toBe(1);
  await expect(row).toHaveCount(1);
  await expect(row).toBeHidden();
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  await expect(row).toBeVisible();
  await button(page, "Remove Clock").click();
  await page.evaluate(() => document.getAnimations().forEach(a => a.finish()));

  // Removing a row mid-flight cancels its pending arrival.
  await chip.click();
  await chip.click();
  await expect.poll(flights).toBe(0);
  await expect(row).toHaveCount(0);
});

test("reduced motion and desktop sidebar reachability", async ({ page }) => {
  await page.addInitScript(() => { Reflect.deleteProperty(Map, "groupBy"); });
  await page.goto("./");
  await page.getByText("Choose your filters", { exact: true }).click();
  const chips = page.locator("#groups button");
  await expect(chips).toHaveCount(16);
  for (const chip of await chips.all()) await chip.click();
  await expect(chips.last()).toBeFocused();
  await expect(page.locator("fieldset").last()).toBeInViewport();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.evaluate(() => scrollBy(0, 1000));
  await expect(page.locator("fieldset").last()).toBeInViewport();
});

test("phone jump and collapsible filters", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("./");
  const choose = page.getByText("Choose your filters", { exact: true });
  await choose.click();
  await button(page, "Two lines").click();
  await expect(page.getByRole("button", { name: "✓ Two lines" })).toBeFocused();
  await page.getByRole("link", { name: /Jump to selected/ }).click();
  await expect(page.locator("fieldset")).toBeFocused();
  await choose.click();
  await button(page, "Selected filters").click();
  await expect(page.locator("fieldset")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await button(page, "Selected filters").click();
  await expect(button(page, "Remove Two lines")).toBeVisible();
});

test("favorites sync without sharing filters, and dialog recovers focus", async ({ page, context }) => {
  const other = await context.newPage();
  await page.goto("./?hide=time");
  await other.goto("./?show=two-line");
  await page.getByRole("searchbox").fill("agn");
  await other.getByRole("searchbox").fill("3de");
  await button(page, "Favorite agnoster").click();
  await button(other, "Favorite 3den").click();
  await expect(page.getByRole("searchbox")).toHaveValue("agn");
  await expect(other.getByRole("searchbox")).toHaveValue("3de");
  await expect(page).toHaveURL(/hide=time$/);
  await expect(other).toHaveURL(/show=two-line$/);

  // Both tabs restore the union of saved stars.
  for (const tab of [page, other]) {
    await tab.reload();
    await tab.locator("#reset").click();
    await button(tab, "Favorites only").click();
    await results(tab, themes.filter(t => ["3den", "agnoster"].includes(t.name)));
  }

  // Remote removal hides the opener while the dialog is open.
  await button(page, "Enlarge agnoster · dark terminal preview").click();
  await button(other, "Favorite agnoster").click();
  await expect(button(page, "Favorite agnoster")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(button(page, "Favorite 3den")).toBeFocused();
});

test("blocked storage keeps page-local stars", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
  });
  await page.goto("./");
  await button(page, "Favorite agnoster").click();
  await button(page, "Favorites only").click();
  await results(page, themes.filter(t => t.name === "agnoster"));
  await expect(page.getByText(/can’t be saved/)).toBeVisible();
});

test("wide preview reaches the right edge and reopens fitted", async ({ page }) => {
  await page.goto("./");
  const trigger = button(page, "Enlarge agnoster · dark terminal preview");
  await trigger.click();
  const dialog = page.getByRole("dialog");
  const viewport = dialog.locator(".viewport");
  const imageWidth = () => dialog.getByRole("img").evaluate(el => (el as HTMLImageElement).naturalWidth);
  await button(page, "Full size").click();
  await expect(button(page, "Fit")).toBeVisible();
  await expect.poll(imageWidth).toBeGreaterThan(0);
  expect(await viewport.evaluate(el => {
    el.scrollLeft = el.scrollWidth;
    return el.scrollLeft > 0 && el.scrollLeft + el.clientWidth === el.scrollWidth;
  })).toBe(true);

  // Reopening a zoomed preview starts fitted.
  await button(page, "Fit").click();
  await button(page, "Full size").click();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(button(page, "Full size")).toBeVisible();
  await expect.poll(imageWidth).toBeGreaterThan(0);
  expect(await viewport.evaluate(el => el.scrollWidth === el.clientWidth)).toBe(true);
  await button(page, "Close").click();
  await expect(dialog).toBeHidden();
});

test("appearance, equal tiles, variant and Details survive filtering", async ({ page }) => {
  await page.goto("./");
  await results(page, themes);
  const heights = await page.locator("#themes > li").evaluateAll(items => items.map(el => el.clientHeight));
  expect(new Set(heights).size).toBe(1);
  const entry = tile(page, "agnoster");
  const images = entry.getByRole("img");
  await expect(images).toHaveCount(2);
  await expect(images.first()).toHaveAttribute("src", /dark.png$/);
  const box = (await images.first().boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(1584 / 623, 2);
  await entry.getByText("Configured light").click();

  // Filtering out a tile preserves its local display choices.
  await entry.getByText("Details").click();
  await button(page, "Dark").click();
  await page.getByRole("searchbox").fill("3den");
  await page.getByRole("searchbox").clear();
  await button(page, "Light").click();
  await button(page, "Dark site appearance").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await results(page, themes);
  await expect(images).toHaveCount(1);
  await expect(images).toHaveAttribute("src", /light-variant.png$/);
  await expect(entry.getByText("SOLARIZED_THEME=light")).toBeVisible();
  await expect(entry.getByText('ZSH_THEME="agnoster"')).toBeVisible();
});

test("reselecting configured light retries a transient image failure", async ({ page }) => {
  await page.route("**/agnoster/light-variant.png", route => route.abort(), { times: 1 });
  await page.goto("./");
  await page.getByRole("searchbox").fill("agnoster");
  const toggle = button(page, "Configured light");
  await toggle.click();
  await expect(page.getByText(/configured light terminal preview unavailable/)).toBeVisible();

  await toggle.click();
  await toggle.click();
  const image = page.getByRole("img", { name: /configured light/ });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test("a delayed close event cannot clear the next preview", async ({ page }) => {
  await page.goto("./");
  await button(page, "Enlarge agnoster · dark terminal preview").click();
  await button(page, "Full size").click();

  // Reopen in the same frame, before the queued native close event.
  await page.evaluate(async () => {
    const dialog = document.querySelector("dialog")!;
    const closed = new Promise(resolve => dialog.addEventListener("close", resolve, { once: true }));
    dialog.close();
    document.querySelector<HTMLButtonElement>('[aria-label="Enlarge agnoster · light terminal preview"]')!.click();
    await closed;
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img")).toHaveAttribute("src", /agnoster\/light.png$/);
  await expect(button(page, "Full size")).toBeVisible();
});

test("missing manifest and broken dark capture leave configured light usable", async ({ page }) => {
  await page.route("**/manifest.json", route => route.abort());
  await page.route("**/agnoster/dark.png", route => route.abort());
  await page.goto("./");
  await page.getByRole("searchbox").fill("agnoster");
  const entry = tile(page, "agnoster");
  await entry.getByText("Configured light").click();
  await expect(entry.getByText("Setting unavailable")).toBeVisible();
  await expect(entry.getByText(/dark terminal preview unavailable/)).toBeVisible();
  await entry.getByRole("button", { name: /Enlarge/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("copy uses exact config and ignores stale clipboard replies", async ({ page }) => {
  await page.addInitScript(() => {
    let count = 0;
    Object.defineProperty(navigator, "clipboard", { value: {
      async writeText(value: string) {
        document.body.dataset.copied = value;
        const attempt = ++count;
        if (attempt === 1) await new Promise(resolve => window.addEventListener("release", resolve));
        if (attempt <= 2) throw new Error("denied");
      },
    } });
  });
  await page.goto("./");
  const entry = tile(page, "agnoster");
  await entry.getByText("Configured light").click();

  // The second attempt fails while the first is pending.
  const copy = entry.getByRole("button", { name: "Copy", exact: true });
  await copy.click();
  await copy.click();
  await expect(entry.getByRole("status")).toContainText("manually");
  const line = 'ZSH_THEME="agnoster"';
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(line);

  // A late failure must not undo the third attempt’s success.
  await page.evaluate(() => getSelection()?.removeAllRanges());
  await copy.click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", line);
  await page.evaluate(() => window.dispatchEvent(new Event("release")));
  await expect(entry.getByRole("status")).toHaveText("Copied");
  expect(await page.evaluate(() => getSelection()?.toString())).not.toBe(line);
});
