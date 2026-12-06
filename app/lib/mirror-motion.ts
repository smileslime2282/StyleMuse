import type {HairAnchor} from "./hair-projection";
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function smoothAnchor(previous:HairAnchor|null,next:HairAnchor,elapsed:number):HairAnchor{
 if(!previous||elapsed>180||elapsed<=0)return next;
 // Stronger smoothing for small jitter; responsive when the head actually moves.
 const distance=Math.hypot(next.x-previous.x,next.y-previous.y)/Math.max(next.width,1);
 const alpha=1-Math.exp(-elapsed/(distance>.12?35:85));
 const angle=Math.atan2(Math.sin(next.roll-previous.roll),Math.cos(next.roll-previous.roll));
 return {x:mix(previous.x,next.x,alpha),y:mix(previous.y,next.y,alpha),width:mix(previous.width,next.width,alpha),height:mix(previous.height,next.height,alpha),roll:previous.roll+angle*alpha,yaw:mix(previous.yaw,next.yaw,alpha),pitch:mix(previous.pitch,next.pitch,alpha)};
}
