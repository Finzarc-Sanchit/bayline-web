import { test, expect } from "@playwright/test";

test("touch gallery reuses one compact car across chapters", async ({browser}) => {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:3});
  const models:string[]=[];
  page.on("request",request=>{
    if(request.url().endsWith(".glb"))models.push(new URL(request.url()).pathname);
  });
  try {
    await page.goto("/");
    for(const id of ["top","showroom","configurator","performance"]){
      await page.locator("#"+id).evaluate(el=>el.scrollIntoView({behavior:"instant"}));
      await expect(page.locator("#"+id+" [data-rendered]")).toHaveCount(1,{timeout:15000});
    }
    expect(models).toEqual(["/assets/models/low/monolith-gt.glb"]);
    expect(await page.locator("canvas").evaluate(el=>(el as HTMLCanvasElement).width)).toBeLessThanOrEqual(488);
  }finally{await page.close()}
});
