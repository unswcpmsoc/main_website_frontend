import type { Draw, Frame } from './stage';
import { COMMON } from './shaders';

export type Values = Record<string, number | number[]>;

export function open(canvas: HTMLCanvasElement) {
	return canvas.getContext('webgl2', {
		alpha: false,
		antialias: true,
		powerPreference: 'low-power'
	});
}

export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
	const p = gl.createProgram()!;
	for (const [kind, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment]
	] as const) {
		const s = gl.createShader(kind)!;
		gl.shaderSource(s, source);
		gl.compileShader(s);
		gl.attachShader(p, s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) {
			console.error(gl.getShaderInfoLog(s));
			return null;
		}
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
	const places = new Map<string, WebGLUniformLocation | null>();
	return {
		p,
		set(values: Values) {
			gl.useProgram(p);
			for (const [name, v] of Object.entries(values)) {
				if (!places.has(name)) places.set(name, gl.getUniformLocation(p, name));
				const at = places.get(name)!;
				if (at === null) continue;
				if (typeof v === 'number') gl.uniform1f(at, v);
				else if (v.length === 2) gl.uniform2fv(at, v);
				else if (v.length === 3) gl.uniform3fv(at, v);
				else if (v.length === 16) gl.uniformMatrix4fv(at, false, v);
				else gl.uniform4fv(at, v);
			}
		}
	};
}

export const FULL = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

/** A picture that is one shader over the whole canvas. */
export function painting(
	canvas: HTMLCanvasElement,
	body: string,
	values: (frame: Frame) => Values = () => ({})
): () => Draw | null {
	return () => {
		const gl = open(canvas);
		const s = gl && program(gl, FULL, COMMON + body);
		if (!gl || !s) return null;
		const vao = gl.createVertexArray();
		return (f) => {
			gl.viewport(0, 0, f.w, f.h);
			gl.bindVertexArray(vao);
			s.set({
				uRes: [f.w, f.h],
				uT: f.t,
				uPx: f.px,
				uPtr: [f.pointer.x, f.pointer.y, f.pointer.inside],
				...values(f)
			});
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		};
	};
}
