// Measured against the current desktop and mobile sofa and merged architecture:
// sofa ends at y=1.437; wall trim reaches x=-6.580. The screen is above the
// sofa and its casing sits in front of the trim, with a thin mounting bracket.
export const SHOWROOM = {
  position: [-6.50, 3.07, -1.10],
  angle: Math.PI / 2,
  width: 3.62,
  height: 3.62 * 9 / 16,
  frameWidth: 3.78,
  frameHeight: 2.20,
  surface: .065,
  htmlSurface: .074,
};

export const SHOWROOM_CAMERA = {
  position: [-2.20, 3.12, -.58],
  target: [-6.43, 3.15, -1.10],
  fov: 42,
};

// Keep the complete display inside the canvas on landscape and portrait
// screens, leaving room for the office's header. Small screens use a wider
// lens rather than cropping the sides of the physical display.
export function showroomView(aspect, viewport) {
  const ratio = Math.max(.25, aspect || 1);
  const distance = SHOWROOM_CAMERA.position[0] - SHOWROOM_CAMERA.target[0] - .25;
  const available = viewport?.height
    ? Math.max(.48, Math.min(.68, 1 - 2 * Math.max(0, 80 - (viewport.top || 0)) / viewport.height))
    : .68;
  const slope = Math.max(
    SHOWROOM.frameWidth / (2 * distance * ratio * .89),
    SHOWROOM.frameHeight / (2 * distance * available),
  );
  return { ...SHOWROOM_CAMERA, fov: Math.max(SHOWROOM_CAMERA.fov, 2 * Math.atan(slope) * 180 / Math.PI) };
}

// Match the HTML's logical size to the projected display. The screen becomes
// a scrollable, touch-friendly gallery on narrow devices, not tiny desktop UI.
export function showroomLogicalWidth(width, height, fov) {
  const distance = SHOWROOM_CAMERA.position[0] - (SHOWROOM.position[0] + SHOWROOM.htmlSurface);
  const projected = SHOWROOM.width * height / (2 * Math.tan(fov * Math.PI / 360) * distance);
  return Math.round(Math.max(300, Math.min(900, width * .9, projected)));
}
