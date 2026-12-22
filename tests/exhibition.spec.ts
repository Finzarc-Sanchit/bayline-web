import { test, expect } from "@playwright/test";
import { cameraStop } from "../studio/exhibition";

test("both routes stay in the open aisle",()=>{
  for(const narrow of [true,false]) for(let i=0;i<=200;i++){
    const p=cameraStop(i/100,narrow);
    expect(p.z).toBeGreaterThan(3);
    expect(p.y).toBeGreaterThan(0);
    expect(p.y).toBeLessThan(5);
  }
});

test("gallery shares the hero asset and carries the selected study into the configurator", async ({page})=>{
  const models:string[]=[];
  page.on("request",r=>{if(r.url().endsWith(".glb")) models.push(r.url());});
  await page.goto("/");
  await page.locator("header a[href='#showroom']").click();
  await expect(page.locator("#showroom [data-rendered]")).toHaveCount(1);
  expect(models).toHaveLength(1);
  await expect(page.locator("canvas")).toHaveCount(1);
  const details=page.locator(".tour-details");
  await page.getByLabel("Next vehicle").click();
  await expect(details).toContainText("Glacier");
  await page.keyboard.press("ArrowRight");
  await expect(details).toContainText("Garnet");
  await page.getByLabel("Previous vehicle").click();
  await expect(details).toContainText("Glacier");
  await page.getByRole("button",{name:"Garnet",exact:true}).click();
  await page.getByText("View in configurator").click();
  await expect(page.getByLabel("Garnet bodywork")).toBeChecked();
  await expect(page.locator(".studio-view img")).toHaveAttribute("src",/gt-garnet/);
});

test("vertical scrolling reaches each stop and reverses", async ({page})=>{
  await page.goto("/#showroom");
  await expect(page.locator("#showroom h2")).toBeInViewport();
  for(const [fraction,name] of [[.5,"Glacier"],[1,"Garnet"],[0,"Champagne"]] as const){
    await page.locator("#showroom").evaluate((section,t)=>{
      const top=section.getBoundingClientRect().top-document.querySelector("header")!.offsetHeight;
      scrollBy(0,top+(section.getBoundingClientRect().height-section.firstElementChild!.clientHeight)*t);
    },fraction);
    await expect(page.locator(".tour-details h3")).toHaveText(name);
  }
});

test("touch swipe, profiles and reduced-motion posters", async ({browser})=>{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await page.goto("/#showroom");
  await expect(page.locator(".entry")).toHaveCount(0);
  const stage=page.locator(".tour-stage");
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("img")).toBeVisible();
  const box=await stage.boundingBox();
  const y=box!.y+box!.height/2;
  const session=await page.context().newCDPSession(page);
  for(const [type,x] of [["touchStart",300],["touchMove",220],["touchMove",150],["touchMove",120],["touchMove",119],["touchEnd",0]] as const){
    // End at walking finger speed so Chromium does not suppress the next tap as a fling.
    await page.waitForTimeout(70);
    await session.send("Input.dispatchTouchEvent",{type,touchPoints:x?[{x,y}]:[]});
  }
  await expect(stage.locator("img")).toHaveAttribute("src",/study-glacier/);
  await page.getByText("Vehicle profiles").tap();
  await expect(page.locator(".tour-details h2")).toHaveText("SF90 Stradale");
  for(const [name,power] of [["Porsche","525 PS"],["Ferrari","1000 CV"],["Lamborghini","1015 CV"]]){
    await page.getByRole("button",{name:new RegExp(name)}).tap();
    await expect(page.locator(".tour-details")).toContainText(power);
    await expect(stage.locator("img")).toHaveCount(0);
    await expect(page.locator(".tour-details .source")).toHaveAttribute("href",/^https:/);
  }
  await page.getByText("View in configurator").tap();
  await expect(page.locator("#configurator h2")).toHaveText("Revuelto");
  await expect(page.locator(".profile-note")).toContainText("unavailable");
  await page.close();
});





