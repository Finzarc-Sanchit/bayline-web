import { test, expect, type Page } from "@playwright/test";
import { Mesh, MeshStandardMaterial } from "three";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { heroModel } from "../studio/assets";
import { isolate } from "../studio/configurator";
import { tourer } from "../studio/finishes";

test("actual GLB permits independent paint and front lamps only",async()=>{
  const bytes=await readFile("public"+heroModel!.path);
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
  const car=scene.clone();
  const originals=new Map<string,MeshStandardMaterial>();
  car.traverse(node=>{if(node instanceof Mesh) originals.set(node.name,node.material);});
  const body=isolate(car,tourer.paint)!;
  expect(body).not.toBe(originals.get("bodyPaint"));
  body.color.setHex(0x00ff00);
  body.roughness=.7;
  body.metalness=.12;
  expect(originals.get("bodyPaint")?.color.getHex()).not.toBe(0x00ff00);
  expect(isolate(car,{mesh:"glass",material:"bodyPaint"})).toBeNull();
  for(const [name,original] of originals){
    if(name==="bodyPaint") continue;
    expect((car.getObjectByName(name) as Mesh).material).toBe(original);
  }
  const lamp=isolate(car,tourer.headlights)!;
  lamp.emissiveIntensity=0;
  expect(originals.get("lights_front")!.emissiveIntensity).toBeGreaterThan(0);
  expect((car.getObjectByName("lights_rear") as Mesh).material).toBe(originals.get("lights_rear"));
});

async function enter(page:Page){
  await page.goto("/#configurator");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.locator("#configurator").evaluate(el=>el.scrollIntoView());
  await expect(page.locator("#configurator [data-rendered]")).toHaveCount(1,{timeout:10000});
}

test("studio orbits, zooms, switches materials and restores saved configuration",async({page})=>{
  test.setTimeout(60000);
  await enter(page);
  const stage=page.locator(".studio-view");
  const box=(await stage.boundingBox())!;
  const x=box.x+box.width/2, y=box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+160,y+38,{steps:5});
  await page.mouse.up();
  await expect(page.locator(".angles [aria-pressed=true]")).toHaveCount(0);
  for(const name of ["Front","Rear","Side","Top","Three-quarter"]){
    const button=page.getByRole("button",{name,exact:true});
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed","true");
  }
  const plus=page.getByLabel("Zoom in"), minus=page.getByLabel("Zoom out");
  for(let i=0;i<5;i++) await plus.click();
  await expect(plus).toBeDisabled();
  await page.getByText("Reset camera").click();
  for(let i=0;i<2;i++) await minus.click();
  await expect(minus).toBeDisabled();
  await page.getByText("Reset camera").click();
  await expect(page.locator(".lens output")).toHaveText("100%");
  await page.getByLabel("Juniper bodywork").check();
  await page.getByLabel("metallic",{exact:true}).press("Home");
  await page.getByLabel("roughness",{exact:true}).press("End");
  await page.getByRole("switch").click();
  await expect(page.locator("#aerodynamics figcaption")).toContainText("Juniper");
  await enter(page);
  await expect(page.getByLabel("Juniper bodywork")).toBeChecked();
  await expect(page.getByLabel("metallic",{exact:true})).toHaveValue("0");
  await expect(page.getByLabel("roughness",{exact:true})).toHaveValue("0.85");
  await expect(page.getByRole("switch")).toHaveAttribute("aria-checked","false");
  await page.getByLabel("Next model").click();
  await expect(page.locator("#configurator h2")).toHaveText("911 GT3 RS");
  await expect(page.locator("#configurator")).toContainText("525 PS");
  await expect(page.locator(".swatches")).toHaveCount(0);
  await page.getByLabel("Previous model").click();
  await expect(page.getByLabel("Juniper bodywork")).toBeChecked();
});

test("touch orbit and pinch work on the shared viewport",async({browser})=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await enter(page);
  const stage=(await page.locator(".studio-view").boundingBox())!;
  const y=stage.y+stage.height/2;
  const session=await page.context().newCDPSession(page);
  async function gesture(type:"touchStart"|"touchMove"|"touchEnd",xs:number[]){
    await session.send("Input.dispatchTouchEvent",{type,touchPoints:xs.map((x,id)=>({x,y,id}))});
  }
  await gesture("touchStart",[115]);
  await gesture("touchMove",[190]);
  await gesture("touchEnd",[]);
  await expect(page.locator(".angles [aria-pressed=true]")).toHaveCount(0);
  await gesture("touchStart",[145,245]);
  await gesture("touchMove",[105,285]);
  await gesture("touchEnd",[]);
  await expect(page.locator(".lens output")).toHaveText("168%");
  await page.close();
});

test("static studio previews saved paint without presenting unsupported controls",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#configurator");
  await expect(page.locator(".entry")).toHaveCount(0);
  await page.getByLabel("Copper bodywork").check();
  await page.reload();
  await expect(page.getByLabel("Copper bodywork")).toBeChecked();
  const poster=page.locator(".studio-view img");
  await poster.scrollIntoViewIfNeeded();
  await expect(poster).toHaveAttribute("src",/gt-copper/);
  await expect.poll(()=>poster.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBe(1280);
  await expect(page.locator(".studio-tools")).toBeHidden();
  await expect(page.locator(".properties")).toBeHidden();
  await expect(page.locator(".headlights")).toHaveCount(0);
});
