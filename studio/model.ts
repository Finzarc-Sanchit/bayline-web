export type ModelSource = { main:string; low?:string };

// Pick once per visit, so a resize cannot load a second copy of the same car.
let compact:boolean|undefined;
export function compactDevice(){
  return compact ??= matchMedia("(pointer:coarse), (max-width:700px)").matches;
}

export function modelURL(source:ModelSource){
  return compactDevice() && source.low ? source.low : source.main;
}
