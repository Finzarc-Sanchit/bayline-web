import { test,expect } from "@playwright/test";

test("miniature shares the canvas and responds to drag and keyboard",async({page})=>{
  await page.goto("/#enquiry");
  const footer=page.getByRole("contentinfo");
  await footer.scrollIntoViewIfNeeded();
  const control=footer.getByRole("slider");
  await expect(control).toBeVisible({timeout:10000});
  await expect(page.locator("canvas")).toHaveCount(1);
  const box=(await control.boundingBox())!;
  const y=box.y+box.height/2;
  await page.mouse.move(box.x+box.width/2,y);
  await page.mouse.down();
  await page.mouse.move(box.x+.75*box.width,y,{steps:5});
  await page.mouse.up();
  expect(Number(await control.inputValue())).toBeGreaterThan(70);
  await control.press("Home");
  await expect(control).toHaveValue("0");
  await control.press("ArrowRight");
  await expect(control).toHaveValue("1");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(footer.locator(".scene-viewport")).toHaveCount(0);
  await expect(footer.locator(".finale-profile")).toBeVisible();
  await footer.locator('a[href="#collection"]').click();
  await expect(page.locator("#collection h2")).toBeInViewport();
});

for(const mode of ["mobile","no WebGL"]){
  test(mode+" retains static footer, chapter links and keyboard-accessible credits",async({page})=>{
    if(mode==="mobile") await page.setViewportSize({width:360,height:780});
    else await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null;});
    await page.goto("/#enquiry");
    const footer=page.getByRole("contentinfo");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator(".finale-profile")).toBeVisible();
    await expect(footer.getByRole("slider")).toHaveCount(0);
    const open=footer.getByRole("button",{name:/Asset credits/});
    await open.click();
    const dialog=footer.getByRole("dialog");
    await expect(dialog).toContainText("OpenAI");
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    await open.click();
    await dialog.getByRole("link").click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#performance h2")).toBeInViewport();
    await footer.locator('a[href="#enquiry"]').click();
    await expect(page.locator("#enquiry h2")).toBeInViewport();
    expect(await footer.evaluate(el=>el.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  });
}
