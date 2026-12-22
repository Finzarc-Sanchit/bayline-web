// Local production audit only. Never imported by the application.
import {chromium} from "playwright";
import {writeFile} from "node:fs/promises";
const b=await chromium.launch({channel:"chrome"});
const result={chrome:b.version()};
function observe(){
  const gl=WebGL2RenderingContext.prototype;
  const m=window.metrics={calls:0,tris:0,textures:0,commits:0,shifts:0,bytes:0};
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__={supportsFiber:true,inject:()=>1,onCommitFiberRoot(){m.commits++},onCommitFiberUnmount(){}};
  function watch(name,callback){
    const original=gl[name];
    gl[name]=function(...args){callback(...args);return original.apply(this,args)};
  }
  for(const name of ["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced"]){
    watch(name,(mode,...args)=>{
      m.calls++;
      if(mode===4)m.tris+=args[name.includes("Arrays")?1:0]/3*(name.includes("Instanced")?args.at(-1):1);
    });
  }
  const bound=new Map(),sizes=new Map();
  watch("bindBuffer",(target,obj)=>bound.set(target,obj));
  watch("bufferData",(target,data)=>{
    const key=bound.get(target);
    if(!key)return;
    const size=typeof data==="number"?data:data?.byteLength||0;
    m.bytes+=size-(sizes.get(key)||0);
    sizes.set(key,size);
  });
  watch("deleteBuffer",key=>{m.bytes-=sizes.get(key)||0;sizes.delete(key)});
  watch("createTexture",()=>m.textures++);
  watch("deleteTexture",t=>{if(t)m.textures--});
  new PerformanceObserver(list=>{
    for(const e of list.getEntries())if(!e.hadRecentInput)m.shifts+=e.value;
  }).observe({type:"layout-shift",buffered:true});
}
function resources(){
  const files=performance.getEntriesByType("resource");
  const js=files.filter(r=>r.name.split("?")[0].endsWith(".js"));
  return {scripts:js.length,decoded:js.reduce((s,e)=>s+e.decodedBodySize,0),
    encoded:js.reduce((s,e)=>s+e.encodedBodySize,0),
    models:files.filter(r=>r.name.endsWith(".glb")).map(e=>[new URL(e.name).pathname,e.decodedBodySize,Math.round(e.startTime)]),
    shiftSum:+metrics.shifts.toFixed(4)};
}
async function sample(ms){
  const times=[],calls=[],tris=[],m=window.metrics;
  let last=await new Promise(requestAnimationFrame),start=last,commits=m.commits;
  while(last-start<ms){
    const c=m.calls,t=m.tris;
    const now=await new Promise(requestAnimationFrame);
    times.push(now-last);last=now;
    calls.push(m.calls-c);tris.push(m.tris-t);
  }
  const q=(a,p=.5)=>+a.sort((a,b)=>a-b)[Math.floor(a.length*p)].toFixed(1);
  return {frames:times.length,medianMs:q(times),p95Ms:q(times,.95),calls:q(calls),triangles:q(tris),
    drawn:calls.filter(Boolean).length,bytes:m.bytes,textures:m.textures,commits:m.commits-commits,width:document.querySelector("canvas").width};
}
try{
  for(const mode of ["desktop","mobile","reduced","fallback"]){
    const mobile=mode==="mobile",out=result[mode]={errors:[]};
    const page=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},
      deviceScaleFactor:mobile?3:1,hasTouch:mobile,isMobile:mobile,reducedMotion:mode==="reduced"?"reduce":"no-preference"});
    page.on("pageerror",e=>out.errors.push(e.message));
    await page.addInitScript(observe);
    if(mode==="fallback")await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=()=>null});
    await page.goto("http://127.0.0.1:3197/");
    await page.locator(".entry").waitFor({state:"hidden"});
    await page.waitForTimeout(1200);
    out.start=await page.evaluate(resources);
    const chapters=["showroom","configurator","performance","aerodynamics","gallery","collection","enquiry"];
    if(mode==="fallback"||mode==="reduced"){
      for(const id of chapters){
        await page.locator("header button").click();
        await page.locator('#menu [href="#'+id+'"]').click();
        await page.waitForFunction(id=>{const r=document.querySelector("#"+id+" h2").getBoundingClientRect();return r.bottom>0&&r.top<innerHeight},id);
      }
    }else{
      out.device=await page.evaluate(()=>{
        const gl=document.querySelector("canvas").getContext("webgl2");
        return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL);
      });
      for(const id of ["top",...chapters,...mobile?[]:["footer"]]){
        const selector=id==="footer"?"footer":"#"+id;
        await page.locator(selector).evaluate(el=>el.scrollIntoView({behavior:"instant"}));
        if(!["gallery","enquiry"].includes(id))await page.locator(selector+" [data-rendered]").first().waitFor({timeout:12000});
        await page.waitForTimeout(950);
        out[id]=await page.evaluate(sample,1250);
        if(id==="top"&&!mobile){
          await page.evaluate(()=>{
            addEventListener("wheel",()=>{const t=performance.now();addEventListener("scroll",()=>window.lag=performance.now()-t,{once:true})},{once:true,passive:true});
          });
          await page.mouse.wheel(0,360);
          await page.waitForTimeout(1250);
          out.wheelMs=await page.evaluate(()=>window.lag);
        }
        if(id==="performance"&&!mobile){
          await page.locator("#performance button").click();
          await page.waitForFunction(()=>document.querySelector(".race-time").textContent!=="0.00 s");
          out.race=await page.evaluate(sample,1800);
          await page.waitForTimeout(1800);
        }
      }
    }
    out.end=await page.evaluate(resources);
    console.log(mode,out.start,out.end);
    await page.close();
  }
}finally{
  await b.close();
  await writeFile(process.argv[2]||"audit.json",JSON.stringify(result,null,2)+"\n");
}
