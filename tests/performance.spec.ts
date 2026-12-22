import { test,expect } from "@playwright/test";
import { sample } from "../studio/sprint";

test("linear display reaches 100 on time and coasts",()=>{
  for(const time of [2.5,3.2]){
    expect(sample(time/2,time).speed).toBe(50);
    expect(sample(time-.001,time).speed).toBe(99);
    expect(sample(time,time).speed).toBe(100);
    expect(sample(time+1,time).metres-sample(time,time).metres).toBeCloseTo(100/3.6);
  }
});

test("track counts down, runs, ranks ties and replays",async({page})=>{
  await page.goto("/#performance");
  const section=page.locator("#performance");
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator("[data-rendered]")).toHaveCount(1,{timeout:12000});
  await section.getByText("Start comparison").click();
  await expect(section.getByRole("status")).toHaveText("3");
  await expect(section.locator(".race-value").first()).toHaveText(/^[1-9]\d? km\/h/,{timeout:8000});
  await expect(section.getByRole("timer")).toHaveText("3.20 s",{timeout:8000});
  await expect(section.locator(".race-value")).toHaveText(["+0.70 s","Joint fastest","Joint fastest"]);
  await section.getByText("Replay").click();
  await expect(section.getByRole("timer")).toHaveText("0.00 s");
  await section.getByText("Skip to results").click();
  await expect(section.getByText("Replay")).toBeVisible();
  await section.getByLabel("Include Ferrari").uncheck();
  await expect(section.getByLabel("Include Porsche")).toBeDisabled();
  await section.getByText("Start comparison").click();
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(section.locator(".race-value")).toHaveText(["+0.70 s","Excluded","Fastest"]);
});

test("mobile reduced motion presents published results immediately",async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#performance");
  const section=page.locator("#performance");
  await expect(section.locator(".race-track, button")).toHaveCount(0);
  await expect(section.getByText("Joint fastest")).toHaveCount(2);
  await expect(section.getByText("> 350 km/h")).toBeVisible();
  expect(await section.evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
});

test("touch fallback retains moving silhouettes for the active lanes",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
  await page.goto("/#performance");
  const track=page.locator("#performance");
  const cars=track.locator(".race-plan i svg");
  await expect(cars).toHaveCount(3);
  await track.getByLabel("Include Ferrari").uncheck();
  await expect(cars).toHaveCount(2);
  await expect(cars.first()).toBeVisible();
  const start=(await cars.first().boundingBox())!;
  await track.getByText("Start comparison").click();
  await expect.poll(async()=> (await cars.first().boundingBox())!.x,{timeout:8500}).toBeLessThan(start.x-15);
  await expect(track.getByText("Replay")).toBeVisible({timeout:8000});
  const finish=(await cars.first().boundingBox())!;
  expect(finish.x).toBeGreaterThanOrEqual(0);
  expect(finish.width).toBeGreaterThan(30);
});
