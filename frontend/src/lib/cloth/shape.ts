// The shape of the cloth and of what moves it. The shaders draw it and the script lets the balls roll on it,
// so the numbers stand here once, for both.

import { glslFloat } from '$lib/gl';

/** Pixels from the viewer to the page; what stands out from the page looks larger. */
export const CAMERA_DISTANCE = 1700;
/** Pixels that count as nearer or farther, both ways, when it is settled what hides what. */
export const DEPTH_RANGE = 4000;

/** The most hills there can be. */
export const MAX_HILLS = 6;

/** Rings that run out from where the pointer touches the cloth. */
export const MAX_RIPPLES = 6;
export const RIPPLE_SPEED = 380; // pixels a second
export const RIPPLE_WIDTH = 9000; // of the band of waves: the square of its half width in pixels
export const RIPPLE_WAVELENGTH = 42; // pixels for one radian of a wave
export const RIPPLE_DECAY = 1.7; // how fast they fade
export const RIPPLE_RISE = 0.75; // how far a ripple moves the cloth up the page for every pixel towards the viewer

/** The folds of the cloth: waves that lie across one another, each with its height, direction and speed. */
const CLOTH_WAVES = [
	{ height: 0.085, x: 6.4, y: 2.3, speed: 0.52, start: 0 },
	{ height: 0.062, x: -2.1, y: 7.6, speed: -0.43, start: 1.2 },
	{ height: 0.036, x: 11.5, y: 11.5, speed: 0.67, start: 0 },
	{ height: 0.02, x: 15, y: -9, speed: -0.5, start: 0 }
];
/** How high the cloth hangs at a point; x and y run from -0.5 to 0.5. */
export const clothHeight = (x: number, y: number, time: number) =>
	CLOTH_WAVES.reduce((sum, wave) => sum + wave.height * Math.sin(x * wave.x + y * wave.y + time * wave.speed + wave.start), 0);
/** The same for the shader. */
export const CLOTH_HEIGHT = `float clothHeight(vec2 p, float time){
	return ${CLOTH_WAVES.map((wave) => `${glslFloat(wave.height)} * sin(p.x * ${glslFloat(wave.x)} + p.y * ${glslFloat(wave.y)} + time * ${glslFloat(wave.speed)} + ${glslFloat(wave.start)})`).join('\n\t\t+ ')};
}`;

/** From where the cloth is seen: how far it is turned and tipped, in radians, and its size beside its place on the page. */
export const CLOTH_YAW = 0.74;
export const CLOTH_YAW_SWAY = 0.05;
export const CLOTH_YAW_SPEED = 0.13;
export const CLOTH_PITCH = 0.68;
export const CLOTH_SCALE = 0.86;
