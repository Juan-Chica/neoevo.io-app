// The physical receptionist is EVO. Frame the robot at its actual parked
// position, leaving room on the left for the conversation panel.
import {OFFICE_EVO_HEIGHT,OFFICE_EVO_SCALE,officeGuideRoute} from './officeEvoJourney.js';

export function receptionDisplay(width,height){
 return {compact:width<900||height<700};
}

export function receptionView(aspect,viewport={}){
 const [x,,z]=viewport.evoPosition||officeGuideRoute('overview').at(-1);
 const ratio=Math.max(.18,aspect||1);
 const compact=viewport.compact??receptionDisplay(viewport.width||1440,(viewport.height||680)+220).compact;
 const distance=3.75;
 const offset=compact?0:Math.min(1.65,ratio*distance*.26);
 const position=[x,OFFICE_EVO_HEIGHT*.68,z+distance];
 const target=[x-offset,OFFICE_EVO_HEIGHT*.52,z];
 // The full robot stays in view on narrow screens, including its feet.
 const width=OFFICE_EVO_SCALE*.78;
 const slope=Math.max((OFFICE_EVO_HEIGHT*.62)/(distance-.45), compact?width/(2*(distance-.45)*ratio*.78):(width*.5+offset)/((distance-.45)*ratio*.86));
 return {position,target,fov:Math.max(compact?58:68,2*Math.atan(slope)*180/Math.PI)};
}
export const RECEPTION_CAMERA=receptionView(1.8,{compact:false});
