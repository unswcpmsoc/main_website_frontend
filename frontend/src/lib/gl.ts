/** A pair of shaders with its values. */
export type Values = Record<string, number | number[] | Float32Array>;
export class Program {
	#gl: WebGL2RenderingContext;
	#p: WebGLProgram;
	#at = new Map<string, WebGLUniformLocation | null>();
	constructor(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: string[] = []) {
		this.#gl = gl;
		this.#p = gl.createProgram();
		for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const s = gl.createShader(kind)!;
			gl.shaderSource(s, text);
			gl.compileShader(s);
			gl.attachShader(this.#p, s);
			if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
		}
		names.forEach((name, i) => gl.bindAttribLocation(this.#p, i, name));
		gl.linkProgram(this.#p);
		if (!gl.getProgramParameter(this.#p, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(this.#p));
	}
	set(values: Values) {
		const gl = this.#gl;
		gl.useProgram(this.#p);
		for (const [name, v] of Object.entries(values)) {
			if (!this.#at.has(name)) this.#at.set(name, gl.getUniformLocation(this.#p, name));
			const at = this.#at.get(name)!;
			if (typeof v === 'number') gl.uniform1f(at, v);
			else if (v instanceof Float32Array || v.length === 4) gl.uniform4fv(at, v);
			else if (v.length === 3) gl.uniform3fv(at, v);
			else if (v.length === 2) gl.uniform2fv(at, v);
			else gl.uniform1i(at, v[0]);
		}
	}
}
