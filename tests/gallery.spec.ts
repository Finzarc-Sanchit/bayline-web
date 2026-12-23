import { test,expect } from "@playwright/test";

test("editorial gallery opens, navigates and returns focus to the viewed study",async({page})=>{
  await page.goto("/#gallery");
  const section=page.locator("#gallery"), frames=section.locator(".folio-frame");
  await expect(frames).toHaveCount(5);
  await expect(section.locator("video")).toHaveCount(0);
  await section.getByLabel("Next study").click();
  await expect(section.locator(".folio-index")).toContainText("02 / 05");
  await frames.nth(1).click();
  const viewer=section.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await expect(viewer.locator("img")).toHaveAttribute("src",/wheel.webp/);
  await page.keyboard.press("ArrowRight");
  await expect(viewer.locator("img")).toHaveAttribute("src",/cabin.webp/);
  await page.keyboard.press("Escape");
  await expect(frames.nth(2)).toBeFocused();
  await page.keyboard.press("End");
  await expect(frames.last()).toBeFocused();
  await page.keyboard.press("Enter");
  const player=viewer.locator("video");
  await expect(player).toHaveAttribute("src","/assets/video/grand-tourer-motion.mp4");
  await expect(player).toHaveAttribute("poster","/assets/posters/grand-tourer-motion.webp");
  await expect(player).toHaveJSProperty("controls",true);
  await expect(player).toHaveJSProperty("muted",true);
  await expect(player).toHaveJSProperty("paused",true);
  await viewer.getByLabel("Next study").click();
  await expect(viewer.locator("video")).toHaveCount(0);
  await expect(viewer.locator("img")).toHaveAttribute("src",/hall.webp/);
  await viewer.getByLabel("Close full-screen gallery").click();
  await expect(frames.first()).toBeFocused();
});

test("mobile rail accepts horizontal swipes and permits vertical page scrolling",async({browser})=>{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  await page.goto("/#gallery");
  await expect(page.locator(".entry")).toHaveCount(0);
  const rail=page.locator(".folio");
  await rail.scrollIntoViewIfNeeded();
  const box=(await rail.boundingBox())!;
  const session=await page.context().newCDPSession(page);
  async function swipe(horizontal:boolean){
    for(let i=0;i<=10;i++){
      const x=horizontal?310-i*23:180,y=box.y+220-(horizontal?0:i*18);
      await session.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x,y}]});
      await page.waitForTimeout(35);
    }
    await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }
  await swipe(true);
  await expect.poll(()=>rail.evaluate(el=>el.scrollLeft)).toBeGreaterThan(290);
  await page.waitForTimeout(500);
  const y=await page.evaluate(()=>scrollY);
  await swipe(false);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(y+90);
  await page.close();
});

test("editorial film failure retains the matching still preview",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.route("**/assets/video/grand-tourer-motion.mp4",route=>route.abort());
  await page.goto("/#gallery");
  await page.getByRole("button",{name:"Play Grand Tourer in motion"}).click();
  const viewer=page.getByRole("dialog",{name:"Full-screen gallery"});
  await expect(viewer.getByRole("status")).toContainText("Film unavailable");
  await expect(viewer.locator("img")).toHaveAttribute("src",/grand-tourer-motion.webp/);
  await expect(viewer.locator("video")).toHaveCount(0);
});

test("motion study is fetched only after opening and can play",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  const requests:string[]=[];
  page.on("request",request=>{
    if(request.url().endsWith("/grand-tourer-motion.mp4")) requests.push(request.url());
  });
  await page.goto("/#gallery");
  await expect(page.getByRole("button",{name:"Play Grand Tourer in motion"})).toHaveCount(1);
  expect(requests).toEqual([]);
  await page.getByRole("button",{name:"Play Grand Tourer in motion"}).click();
  const viewer=page.getByRole("dialog",{name:"Full-screen gallery"});
  const video=viewer.locator("video");
  await expect.poll(()=>video.evaluate((node:HTMLVideoElement)=>node.readyState)).toBeGreaterThanOrEqual(1);
  expect(requests.length).toBeGreaterThan(0);
  await video.evaluate((node:HTMLVideoElement)=>node.play());
  await expect.poll(()=>video.evaluate((node:HTMLVideoElement)=>node.currentTime)).toBeGreaterThan(.1);
  await viewer.getByRole("button",{name:"Close full-screen gallery"}).click();
  await expect(viewer.locator("video")).toHaveCount(0);
});
