import { test,expect } from "@playwright/test";
import { dusk } from "../studio/pavilion";

test("daylight fades to evening while the car is still visible",()=>{
  for(const aspect of [1.38,3]){
    expect(dusk(.4,aspect)).toBe(0);
    expect(dusk(.56,aspect)).toBeGreaterThan(0);
    expect(dusk(.56,aspect)).toBeLessThan(1);
    expect(dusk(.70,aspect)).toBe(1);
  }
});

test("exhibition uses one shared model and preserves the chosen finish",async({page})=>{
  let models=0;
  page.on("request",r=>{if(r.url().endsWith(".glb"))models++;});
  await page.goto("/#collection");
  await expect(page.locator(".entry")).toHaveCount(0);
  const bay=page.locator(".pavilion");
  await bay.scrollIntoViewIfNeeded();
  await expect(bay.locator("[data-rendered]")).toHaveCount(1,{timeout:10000});
  await page.getByLabel("Juniper collection paint").check();
  await bay.click();
  await expect(page.locator("#configurator h2")).toBeInViewport();
  await expect(page.getByLabel("Juniper bodywork")).toBeChecked();
  await page.getByLabel("Copper bodywork").check();
  await page.locator('header a[href="#collection"]').click();
  await expect(page.getByLabel("Copper collection paint")).toBeChecked();
  await expect(page.locator("canvas")).toHaveCount(1);
  expect(models).toBe(1);
});

test("mobile collection uses matching posters and opens each profile",async({browser})=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await page.goto("/#collection");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.getByLabel("Garnet collection paint").check();
  await expect(page.locator(".pavilion img")).toHaveAttribute("src",/gt-garnet/);
  const profiles=page.locator(".profile-link");
  for(const [i,name] of ["911 GT3 RS","SF90 Stradale","Revuelto"].entries()){
    await profiles.nth(i).tap();
    await expect(page.locator("#configurator h2")).toHaveText(name);
    await expect(page.locator("#configurator h2")).toBeInViewport();
    await expect(page.locator(".profile-note")).toContainText("unavailable");
  }
  await page.locator("#collection .button").tap();
  await expect(page.locator("#configurator h2")).toHaveText("Grand Tourer");
  await expect(page.getByLabel("Garnet bodywork")).toBeChecked();
  await page.close();
});
