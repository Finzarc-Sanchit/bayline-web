import {test,expect} from "@playwright/test";

test("share cards and favicon resolve to local images",async({page,request})=>{
  await page.goto("/");
  for(const [selector,key] of [['meta[property="og:image"]','content'],['meta[name="twitter:image"]','content'],['link[rel="icon"]','href']]){
    const url=await page.locator(selector).first().getAttribute(key);
    expect(url).toBeTruthy();
    const response=await request.get(new URL(url!,page.url()).pathname);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toMatch(/^image\//);
  }
});

test("repeated exhibition visits keep WebGL resource counts stable",async({page})=>{
  test.setTimeout(90000);
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype;
    const live=new Set<WebGLBuffer|WebGLTexture>();
    Object.assign(window,{live});
    const create=gl.createBuffer,drop=gl.deleteBuffer,texture=gl.createTexture,free=gl.deleteTexture;
    gl.createBuffer=function(){const b=create.call(this);if(b)live.add(b);return b};
    gl.deleteBuffer=function(b){if(b)live.delete(b);drop.call(this,b)};
    gl.createTexture=function(){const t=texture.call(this);if(t)live.add(t);return t};
    gl.deleteTexture=function(t){if(t)live.delete(t);free.call(this,t)};
  });
  await page.goto("/");
  await expect(page.locator(".entry")).toHaveCount(0,{timeout:10000});
  const counts=[];
  for(let i=0;i<3;i++){
    for(const selector of ["#top","#showroom","#configurator","#performance","#aerodynamics","#collection","footer"]){
      const section=page.locator(selector);
      await section.evaluate(el=>el.scrollIntoView({behavior:"instant"}));
      await expect(section.locator("[data-rendered]")).toHaveCount(1,{timeout:12000});
    }
    counts.push(await page.evaluate(()=> (window as typeof window & {live:Set<unknown>}).live.size));
  }
  console.log("Live buffers and textures",counts);
  expect(counts[0]).toBeGreaterThan(0);
  expect(counts[2]).toBeLessThanOrEqual(counts[1]);
});
