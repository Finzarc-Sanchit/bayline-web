import { test, expect } from "@playwright/test";
import { heroModel } from "../studio/assets";

test("a single local GLB renders and the approach hands focus to the showroom", async ({page}) => {
  const requests: string[] = [];
  page.on("request", r => { if(r.url().endsWith(".glb")) requests.push(new URL(r.url()).pathname); });
  await page.goto("/");
  await expect(page.locator(".entry")).toHaveCount(0, {timeout:8500});
  await expect(page.locator(".hero [data-rendered]")).toHaveCount(1);
  expect(requests).toEqual([heroModel!.path]);
  await expect(page.locator(".hero img")).toBeHidden();
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.mouse.move(120,330);
  await page.getByRole("link",{name:"Explore the showroom"}).click();
  await expect(page.locator("#showroom")).toBeFocused();
  await expect(page).toHaveURL(/#showroom$/);
  await page.locator("header .brand").click();
  await page.getByRole("link",{name:"Discover the collection"}).click();
  await expect(page.locator("#collection h2")).toBeInViewport();
});

for (const reason of ["no WebGL", "failed GLB", "reduced motion"]) {
  test("poster and navigation survive "+reason, async ({page}) => {
    if (reason === "no WebGL") await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    if (reason === "failed GLB") await page.route("**/*.glb", r => r.abort());
    if (reason === "reduced motion") await page.emulateMedia({reducedMotion:"reduce"});
    await page.goto("/");
    await expect(page.locator(".entry")).toHaveCount(0, {timeout:5000});
    await expect(page.locator(".hero img")).toBeVisible();
    await expect(page.locator("canvas")).toBeHidden();
    await page.getByRole("link",{name:"Explore the showroom"}).click();
    await expect(page.locator("#showroom h2")).toBeInViewport();
  });
}
