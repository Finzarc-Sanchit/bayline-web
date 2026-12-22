import { test, expect } from "@playwright/test";
import { Resolution } from "../studio/quality";

test("resolution steps down under sustained load and recovers", () => {
  const quality = new Resolution();
  for (let i = 0; i < 20; i++) quality.sample(2, 32);
  expect(quality.sample(2, 0)).toBe(1.75);
  for (let i = 0; i < 240; i++) quality.sample(2, 16);
  expect(quality.sample(2, 0)).toBe(2);
  expect(quality.sample(1.5, 16)).toBe(1.5);
});

test("one WebGL surface handles visibility, resizing, loss and scene teardown", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElements;
    const remove = gl.deleteBuffer;
    const counts = { draws: 0, released: 0 };
    Object.assign(window, { counts });
    gl.drawElements = function (...args) {
      counts.draws++;
      return draw.apply(this, args);
    };
    gl.deleteBuffer = function (buffer) {
      counts.released++;
      return remove.call(this, buffer);
    };
  });
  const counts = () => page.evaluate(() =>
    (window as unknown as Window & { counts: { draws: number; released: number } }).counts);
  await page.setViewportSize({width:800,height:640});
  await page.goto("/render-test");
  const rendered = page.locator("[data-rendered]");
  const canvas = page.locator("canvas");
  await expect(canvas).toHaveCount(1);
  await expect(rendered).toHaveCount(2);
  await expect.poll(async () => (await counts()).draws).toBeGreaterThan(4);
  await page.setViewportSize({width:560,height:720});
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width / el.height))
    .toBeCloseTo(560 / 720, 2);
  await page.evaluate(() => scrollTo(0, 370));
  await expect(rendered).toHaveCount(1);
  await page.evaluate(() => scrollTo(0, 1100));
  await expect(rendered).toHaveCount(0);
  const stopped = await counts();
  await page.waitForTimeout(200);
  expect((await counts()).draws).toBe(stopped.draws);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(rendered).toHaveCount(2);

  await canvas.evaluate((el: HTMLCanvasElement) => {
    const extension = el.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    Object.assign(window, { restore: () => extension.restoreContext() });
    extension.loseContext();
  });
  await expect(canvas).toBeHidden();
  await expect(page.locator(".scene-poster").first()).toBeVisible();
  await page.evaluate(() => (window as unknown as Window & {restore: () => void}).restore());
  await expect(rendered).toHaveCount(2);
  const before = await counts();
  await page.getByText("Unmount test scenes", {exact:true}).click();
  await expect(canvas).toBeHidden();
  await expect.poll(async () => (await counts()).released).toBeGreaterThan(before.released);
  await page.getByText("Mount test scenes", {exact:true}).click();
  await expect(rendered).toHaveCount(2);
  expect(errors).toEqual([]);
});

test("motion preference switches posters and scrolling together", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/render-test");
  await expect(page.locator(".scene-poster").first()).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await expect(page.locator("[data-rendered]")).toHaveCount(2);
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator("canvas")).toBeHidden();
  await expect(page.locator("[data-rendered]")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("missing WebGL retains both posters", async ({page}) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto("/render-test");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(page.locator(".scene-poster:visible")).toHaveCount(2);
  await expect(page.locator("canvas")).toBeHidden();
});


test("distant panes preload only on approach and draw only on entry", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/render-test");
  // Exercise the hydrated registry before changing the OS preference.
  await page.getByRole("button",{name:"Unmount test scenes"}).click();
  await page.getByRole("button",{name:"Mount test scenes",exact:true}).click();
  await expect(page.locator(".scene-poster:visible")).toHaveCount(2);
  await page.addStyleTag({ content: "[data-pane=overhead] { margin-top: 160vh }" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("[data-pane=front][data-rendered]")).toHaveCount(1);
  const distant = page.locator("[data-pane=overhead]");
  await expect(distant).not.toHaveAttribute("data-scene-state", /.+/);
  await distant.evaluate(node => scrollBy(0, node.getBoundingClientRect().top - innerHeight * 1.25));
  await expect(distant).toHaveAttribute("data-scene-state", "built");
  await expect(page.locator("canvas")).toBeHidden();
  await distant.scrollIntoViewIfNeeded();
  await expect(distant).toHaveAttribute("data-rendered", "");
});
