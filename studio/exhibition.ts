export const studies = [
  { name:"Champagne", paint:0x967e69, light:0xffd194, wall:0x725039,
    copy:"A fine band of gold traces the shoulder, from the tip of the bonnet to the rear lamp." },
  { name:"Glacier", paint:0x90b3cd, light:0xbadaff, wall:0x354f65,
    copy:"Cold light picks out the roofline. Below it, the blue turns almost silver across the doors." },
  { name:"Garnet", paint:0x982131, light:0xffad8e, wall:0x59262b,
    copy:"A deep red finish draws the eye to the rear haunches and the narrow blade of light above them." },
] as const;

export type Tour = { position:number; profiles:boolean };
export const spacing=10;

// Interpolate along the public aisle. Bays end at z=3, behind the camera rail.
export function cameraStop(position:number, narrow:boolean) {
  const p=Math.max(0,Math.min(2,position));
  const arc=Math.sin(Math.PI*p)**2;
  return {
    x:p*spacing+(narrow ? -.5 : -1.15)*Math.cos(p*Math.PI),
    y:(narrow ? 1.8 : 1.35)+.23*arc,
    z:(narrow ? 9.3 : 10.1)+1.08*arc,
    target:p*spacing+.42*Math.sin(2*Math.PI*p),
  };
}
