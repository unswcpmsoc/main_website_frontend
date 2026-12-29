import { FULL_VERTEX, COMMON } from '$lib/cloth/shaders';
import { Program } from '$lib/gl';

// Night comes out of the button in the header and goes back into it. A ring of the society's
// cloth runs along the border between the two, so that one theme is pulled over the other.
const LASTS = 1000;
const WIDE = 170;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uAt; uniform float uTime, uR; out vec4 o;
${COMMON}
void main(){
	vec2 s = vec2(gl_FragCoord.x, uRes.y * uDot - gl_FragCoord.y) / uDot, v = s - uAt;
	float d = length(v), a = atan(v.y, v.x), wide = min(${WIDE}., uR * .8), t = uTime;
	float grown = smoothstep(60., 900., uR), sway = wide * mix(.03, .13, grown); // small rings swing little, or they turn to stars
	float u = d - uR;
	if (abs(u) > wide) discard;
	// both borders swing, but never so far that the plain circle below them shows
	float outer = wide * .5 + sway * (sin(a * 7. + t * 5.) + .6 * sin(a * 13. - t * 7. + 1.));
	float inner = -wide * .5 + sway * (sin(a * 9. - t * 4. + 2.) + .6 * sin(a * 16. + t * 6.));
	float edge = min(outer - u, u - inner), cover = clamp(edge + .5, 0., 1.);
	if (cover <= 0.) discard;
	float k = (u - inner) / max(outer - inner, 1.); // 0 at the inner border, 1 at the outer one
	float fold = sin(k * 7.5 + mix(.3, 1., grown) * (1.3 * sin(a * 6. + t * 3.) + .7 * sin(a * 11. - t * 4.)));
	vec2 weave = (s + normalize(v + 1e-3) * fold * 9.) / 24., w = max(fwidth(weave), vec2(1e-4));
	vec2 f = (.5 - abs(fract(weave) - .5)) / w; float thread = clamp(1.1 - min(f.x, f.y), 0., 1.);
	float b = .44 + .24 * fold + .10 * sin(a * 3. + t * 2.), g = grain();
	float lit = b + g * .08, rim = clamp(2.2 - edge, 0., 1.);
	o = vec4(mix(ramp(lit), ramp(lit + .28), max(thread * .45, rim * .8)), 1.) * cover;
}`;

let stop = () => {};

/** Changes the theme with `set`; night spreads from the point, or draws back into it. */
export function turn(set: () => void, dark: boolean, [x, y]: [number, number], button?: HTMLElement) {
	stop();
	const root = document.documentElement;
	const canvas = document.createElement('canvas');
	const dot = Math.min(1.5, devicePixelRatio || 1);
	const [W, H] = [root.clientWidth, innerHeight];
	const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, H - y)) + WIDE;
	[canvas.width, canvas.height] = [Math.round(W * dot), Math.round(H * dot)];
	canvas.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:100;pointer-events:none;view-transition-name:turn-ring`;
	const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
	const program = gl && new Program(gl, FULL_VERTEX, FRAGMENT);
	gl?.bindVertexArray(gl.createVertexArray());

	// how far night has spread: starts gently, then sweeps
	const radius = (p: number) => {
		const q = dark ? p : 1 - p;
		return far * (q * q * (3 - 2 * q)) ** 1.25;
	};
	const draw = (p: number) => {
		if (!gl || !program) return;
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		program.set({ uDot: dot, uDay: dark ? 0 : 1, uRes: [W, H], uAt: [x, y], uTime: p, uR: radius(p) });
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	};

	let request = 0;
	root.dataset.turning = dark ? 'night' : 'day';
	if (button) button.style.viewTransitionName = 'turn-button';
	const change = document.startViewTransition(() => {
		set();
		document.body.append(canvas);
		draw(0);
	});
	change.ready
		.then(() => {
			const steps = Array.from({ length: 41 }, (_, i) => `circle(${radius(i / 40)}px at ${x}px ${y}px)`);
			const run = root.animate({ clipPath: steps }, { duration: LASTS, fill: 'both', pseudoElement: `::view-transition-${dark ? 'new' : 'old'}(root)` });
			const frame = () => {
				draw(Math.min(1, Number(run.currentTime ?? 0) / LASTS));
				request = requestAnimationFrame(frame);
			};
			frame();
		})
		.catch(() => {}); // the change was skipped, the theme is set all the same
	let over = false;
	const end = () => {
		if (over) return;
		over = true;
		cancelAnimationFrame(request);
		canvas.remove();
		gl?.getExtension('WEBGL_lose_context')?.loseContext();
		if (button) button.style.viewTransitionName = '';
		delete root.dataset.turning;
	};
	stop = () => {
		change.skipTransition();
		end();
	};
	change.finished.finally(end);
}
