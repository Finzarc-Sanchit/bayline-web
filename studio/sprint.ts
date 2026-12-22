export type Lane = { time:number; color:string };
export type Sprint = { lanes:Lane[]; elapsed:number };

// Linear illustration only. Coast at 100 after reaching the published time.
export function sample(seconds:number, time:number) {
  const ramp=Math.min(seconds,time);
  return {
    speed:seconds>=time ? 100 : Math.floor(100*seconds/time),
    metres:(100/3.6)*(ramp*ramp/(2*time)+seconds-ramp),
  };
}
