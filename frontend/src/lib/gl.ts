/** A pair of shaders with its values. */
export type Values = Record<string, number | number[] | Float32Array>;
export class Program {
	#gl: WebGL2RenderingContext;
	#program: WebGLProgram;
	#locations = new Map<string, WebGLUniformLocation | null>();
	constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string, attributes: string[] = []) {
		this.#gl = gl;
		this.#program = gl.createProgram();
		for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const shader = gl.createShader(type)!;
			gl.shaderSource(shader, source);
			gl.compileShader(shader);
			gl.attachShader(this.#program, shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
		}
		attributes.forEach((name, i) => gl.bindAttribLocation(this.#program, i, name));
		gl.linkProgram(this.#program);
		if (!gl.getProgramParameter(this.#program, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(this.#program));
	}
	set(values: Values) {
		const gl = this.#gl;
		gl.useProgram(this.#program);
		for (const [name, value] of Object.entries(values)) {
			if (!this.#locations.has(name)) this.#locations.set(name, gl.getUniformLocation(this.#program, name));
			const location = this.#locations.get(name)!;
			if (typeof value === 'number') gl.uniform1f(location, value);
			else if (value instanceof Float32Array || value.length === 4) gl.uniform4fv(location, value);
			else if (value.length === 3) gl.uniform3fv(location, value);
			else if (value.length === 2) gl.uniform2fv(location, value);
			else gl.uniform1i(location, value[0]);
		}
	}
}

/** The sharpness to draw at: dots of the screen per CSS pixel. More than 2 costs a lot and shows little. */
export const pixelRatio = () => Math.min(2, devicePixelRatio || 1);

/** A number as shaders write it, always with a decimal point. */
export const glslFloat = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
