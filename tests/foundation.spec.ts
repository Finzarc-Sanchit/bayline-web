import { test, expect } from "@playwright/test";

for (const [width,height] of [[1440,900],[820,1180],[390,844],[844,390]]) {
  test(`studio at ${width} x ${height}`, async ({page}) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.setViewportSize({width,height});
    if (width === 390) {
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    }
    await page.goto("/");
    await expect(page.locator("canvas")).toHaveCount(1);
    await expect(page.locator("article section")).toHaveCount(7);
    await expect(page.locator(".entry")).toHaveCount(0, { timeout: 8500 });
    if (width === 390) await expect(page.locator(".hero img")).toBeVisible();
    else await expect(page.locator(".hero [data-rendered]")).toHaveCount(1);
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByText("Explore the showroom").click();
    await expect(page.locator("#showroom h2")).toBeInViewport();
    await page.getByText("View in configurator").click();
    if(width===390) await expect(page.locator(".studio-fallback")).toBeVisible();
    else await expect(page.locator("#configurator [data-rendered]")).toHaveCount(1);
    await page.getByRole("button",{name:"Studio index"}).click();
    await page.locator("#menu a[href=\"#gallery\"]").click();
    await expect(page.locator("#gallery h2")).toBeInViewport();
    await page.getByText("Back to top").click();
    await expect(page.locator("header")).toBeInViewport();
    if (width === 390) await expect(page.locator("html")).not.toHaveClass(/lenis/);
    expect(errors).toEqual([]);
  });
}



