import { test, expect, type Page } from "@playwright/test";

async function holdPoster(page: Page) {
  await page.route("**/assets/posters/tourer.webp", () => {});
  await page.goto("/", {waitUntil:"domcontentloaded"});
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "75");
}

test("a delayed poster leaves the intro skippable", async ({page}) => {
  await holdPoster(page);
  await page.getByRole("button", {name:"Skip intro"}).click();
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.locator("header a[href='#gallery']").click();
  await expect(page.locator("#gallery h2")).toBeInViewport();
});

test("a stalled poster cannot block the page", async ({page}) => {
  await holdPoster(page);
  await expect(page.locator(".entry")).toHaveCount(0, {timeout:8000});
  await expect(page.locator("header button")).toBeEnabled();
});

test("header anchors, history and contrast follow section changes", async ({page}) => {
  await page.goto("/");
  await expect(page.locator(".entry")).toHaveCount(0);
  for (const id of ["showroom","collection","performance","gallery","enquiry","top"]) {
    const link = page.locator(`header a[href="#${id}"]`);
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(link).toHaveAttribute("aria-current","location");
    await expect(page.locator("header")).toHaveClass(["collection","performance"].includes(id) ? "light" : "dark");
    await expect(page.locator("#"+id)).toBeInViewport();
    await expect(page).toHaveURL(new RegExp("#"+id+"$"));
  }
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test.describe("touch navigation", () => {
  test.use({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:"reduce" });
  test("modal restores keyboard focus and reaches all chapters", async ({page}) => {
    await page.goto("/#performance");
    const trigger = page.locator("header button");
    await expect(page.locator(".entry")).toHaveCount(0);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#menu button")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    for (const id of ["showroom","configurator","performance","aerodynamics","gallery","collection","enquiry"]) {
      await trigger.tap();
      await page.locator(`#menu a[href="#${id}"]`).tap();
      await expect(page.locator("#menu")).toBeHidden();
      await expect(page.locator("#"+id+" h2")).toBeInViewport();
      await expect(page.locator(`#menu a[href="#${id}"]`)).toHaveAttribute("aria-current","location");
    }
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
  });
});

