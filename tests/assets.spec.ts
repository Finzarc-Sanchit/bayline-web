import { test, expect } from "@playwright/test";
import { poster, resolveAsset, views, editorialItems } from "../studio/assets";
import { vehicles, selectModel } from "../studio/vehicles";

test("inventory and missing model resolution", () => {
  expect(poster).not.toBeNull();
  expect(views.every(view => view.image)).toBe(true);
  expect(vehicles).toHaveLength(3);
  expect(new Set(vehicles.map(v => v.id)).size).toBe(3);
  for (const vehicle of vehicles) {
    expect(selectModel(vehicle)).toBeNull();
    expect(selectModel(vehicle, true)).toBeNull();
    expect(vehicle.poster).toBeNull();
  }
  expect(resolveAsset(null)).toBeNull();
  expect(resolveAsset<"gallery">({ ...views[0].image!, path: "/assets/gallery/missing-test.webp" })).toBeNull();
});

test("unavailable media leaves a usable, text-only collection", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.route("**/assets/posters/tourer.webp", route => route.abort());
  await page.goto("/");
  await expect(page.locator(".hero .missing-image")).toBeVisible();
  await expect(page.getByText("3D model unavailable")).toHaveCount(3);
  await expect(page.locator(".targets img")).toHaveCount(0);
  await expect(page.locator(".specification a")).toHaveCount(3);
  await page.locator(".targets").scrollIntoViewIfNeeded();
  expect(requests.some(url => /\.glb|references\/bayline/.test(url))).toBe(false);
});


test("original concept film has a matching registered poster",()=>{
  expect(editorialItems).toHaveLength(5);
  expect(editorialItems.filter(item=>item.clip)).toEqual([{
    key:"studio-motion",
    name:"Grand Tourer in motion",
    alt:"Silent camera study around the champagne Grand Tourer in a sculpted studio",
    still:"/assets/posters/grand-tourer-motion.webp",
    clip:"/assets/video/grand-tourer-motion.mp4",
  }]);
});
