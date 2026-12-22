import { test,expect } from "@playwright/test";

test("wind tunnel shares the canvas, settings and vehicle selection",async({page})=>{
  const errors:string[]=[];
  page.on("console",msg=>{if(msg.type()==="error")errors.push(msg.text());});
  await page.goto("/#aerodynamics");
  const tunnel=page.locator("#aerodynamics");
  await tunnel.scrollIntoViewIfNeeded();
  await expect(tunnel.locator("[data-rendered]")).toHaveCount(1,{timeout:12000});
  await expect(page.locator("canvas")).toHaveCount(1);
  for(const camera of ["Front","Side","Perspective"]){
    const button=tunnel.getByLabel(camera+" tunnel view");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed","true");
  }
  const slider=tunnel.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect(slider).toHaveValue("100");
  await tunnel.getByRole("combobox").selectOption("ferrari-sf90-stradale");
  await expect(tunnel.locator(".scene-viewport")).toHaveCount(0);
  await tunnel.getByText("Load Grand Tourer").click();
  await expect(tunnel.locator("[data-rendered]")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("static conceptual profile with reduced motion or no WebGL",async({page})=>{
  await page.setViewportSize({width:375,height:812});
  await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
  await page.goto("/#aerodynamics");
  const tunnel=page.locator("#aerodynamics");
  for(const reducedMotion of ["no-preference","reduce"] as const){
    await page.emulateMedia({reducedMotion});
    await expect(tunnel.locator(".coupe")).toBeVisible();
    await expect(tunnel.locator("figcaption")).toContainText("Conceptual airflow");
    await expect(tunnel.locator(".tunnel-controls")).toBeHidden();
  }
});
