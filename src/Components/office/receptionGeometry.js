// A freestanding terminal in the gap between the shelf and workstation.
// Face toward +Z, using world coordinates like the existing office monitors.
export const RECEPTION = Object.freeze({
  position: [-.35,2.15,-4.65],
  width: 1.50,
  height: 1.18,
  frameWidth: 1.62,
  frameHeight: 1.30,
  surface: .071,
  htmlSurface: .080,
});
export const RECEPTION_CAMERA = {
  position: [-.35,2.15,-2.45],
  target: [-.35,2.15,-4.57],
  fov: 42,
};
export function receptionView(aspect, viewport) {
  const ratio=Math.max(.18,aspect||1);
  const distance=RECEPTION_CAMERA.position[2]-(RECEPTION.position[2]+RECEPTION.surface);
  const available=viewport?.height
    ? Math.max(.35,Math.min(.82,1-2*Math.max(0,80-(viewport.top||0))/viewport.height))
    : .82;
  const slope=Math.max(RECEPTION.frameWidth/(2*distance*ratio*.90),RECEPTION.frameHeight/(2*distance*available));
  return {...RECEPTION_CAMERA,fov:Math.max(RECEPTION_CAMERA.fov,2*Math.atan(slope)*180/Math.PI)};
}
export function receptionDisplay(width,height,top=0) {
  const camera=receptionView(width/Math.max(1,height),{height,top});
  const distance=RECEPTION_CAMERA.position[2]-(RECEPTION.position[2]+RECEPTION.htmlSurface);
  const projected=RECEPTION.width*height/(2*Math.tan(camera.fov*Math.PI/360)*distance);
  // The conversation needs room for its header, scrollable transcript and composer.
 const logicalWidth=Math.max(320,Math.min(660,Math.round(projected)));
  return {width:logicalWidth,height:logicalWidth*RECEPTION.height/RECEPTION.width,compact:projected<320||projected*RECEPTION.height/RECEPTION.width<385};
}
