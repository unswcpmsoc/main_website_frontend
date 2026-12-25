<script lang="ts">
    import { onMount } from 'svelte'
    import { FULL_VERTEX, COMMON } from '$lib/cloth/shaders'
    import { Program } from '$lib/gl'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'

    // The society's name set in a field of zeros and ones that keep flipping. The bits light up
    // round the pointer and in a slow swell.
    const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uName; uniform vec2 uRes, uGrid, uPointer; uniform float uTime, uWarm; out vec4 o;
${COMMON}
float digit(vec2 p, float one){ // p from -1 to 1, y upwards
	vec2 q = p * vec2(1., 1.45);
	float ring = abs(length(vec2(q.x, max(abs(q.y) - .5, 0.))) - .56) - .13;
	float bar = max(abs(p.x - .06) - .13, abs(q.y) - 1.18), foot = max(abs(p.x) - .5, abs(q.y + 1.06) - .13);
	vec2 f = p - vec2(-.17, .58); float flag = max(abs(dot(f, normalize(vec2(-.8, 1.)))) - .1, abs(f.x) - .27);
	return mix(ring, min(min(bar, foot), flag), one);
}
void main(){
	vec2 s = vec2(gl_FragCoord.x, gl_FragCoord.y) / uDot, cell = uRes / uGrid, id = floor(s / cell);
	vec2 at = vec2(id.x, uGrid.y - 1. - id.y), mid = (id + .5) * cell;
	float name = smoothstep(.2, .6, texelFetch(uName, ivec2(at), 0).a);
	float own = hash(id + 3.), beat = floor(uTime * (.25 + own * .9) + own * 17.), one = step(.5, hash(id + beat * 7.31));
	float px = 1.2 / (cell.x * .5 * uDot), d = digit((s / cell - id - .5) * 2.35, one), ink = smoothstep(px * 2.35, -px, d);
	float swell = .5 + .5 * sin(mid.x * .009 - uTime * .7 + sin(mid.y * .03 + uTime * .4));
	vec2 far = mid - vec2(uPointer.x, uRes.y - uPointer.y); float warm = uWarm * exp(-dot(far, far) / 9000.);
	float fresh = 1. - smoothstep(0., .35, fract(uTime * (.25 + own * .9) + own * 17.));
	float strong = mix(.10 + .16 * swell * own, .72 + .28 * swell, name) + .7 * warm + .14 * fresh * (1. - name);
	strong *= smoothstep(0., .12, s.x / uRes.x + .02) * smoothstep(0., .12, 1.02 - s.x / uRes.x);
	float b = mix(mix(.40, .62 + .2 * swell, name) + .3 * warm, mix(.60, .10 + .30 * swell, name) - .3 * warm, uDay);
	float a = ink * clamp(strong + grain() * .12 * strong, 0., 1.);
	o = vec4(ramp(b + grain() * .06), 1.) * a;
}`

    let canvas: HTMLCanvasElement
    let wake = () => {}

    onMount(() => {
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
        if (!gl) return
        const program = new Program(gl, FULL_VERTEX, FRAGMENT)
        const dot = Math.min(2, devicePixelRatio || 1)
        gl.bindVertexArray(gl.createVertexArray())
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
        for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE)
        let [grid, W, H] = [[1, 1], 1, 1]
        let [time, last, request, seen, warm] = [20, 0, 0, false, 0]
        let pointer = [-999, -999]

        const write = () => {
            [W, H] = [canvas.clientWidth, canvas.clientHeight]
            if (!W || !H) return
            canvas.width = Math.round(W * dot)
            canvas.height = Math.round(H * dot)
            const cell = Math.max(6, Math.min(11, W / 120))
            grid = [Math.round(W / cell), Math.round(H / (cell * 1.45))]
            // the name, one dot for every bit
            const page = document.createElement('canvas')
            ;[page.width, page.height] = grid
            const pen = page.getContext('2d')!
            pen.textAlign = 'center'
            pen.textBaseline = 'middle'
            pen.scale(1, 1 / 1.45)
            let size = 100
            const face = () => (pen.font = `600 ${size}px "Instrument Sans", sans-serif`)
            face()
            size = Math.min((100 * grid[0] * 0.84) / pen.measureText('CPMSoc').width, grid[1] * 1.45 * 1.08)
            face()
            pen.fillText('CPMSoc', grid[0] / 2, (grid[1] * 1.45) / 2 + size * 0.03)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page)
            wake()
        }
        const draw = (now: number) => {
            request = 0
            if (!seen || document.hidden) return void (last = 0)
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            if (motion.on) time += dt
            const inside = pointer[0] > 0 && pointer[1] > 0 && pointer[0] < W && pointer[1] < H
            warm += ((inside ? 1 : 0) - warm) * (1 - Math.exp(-dt * 5))
            gl.viewport(0, 0, canvas.width, canvas.height)
            program.set({ uDot: dot, uDay: theme.name === 'light' ? 1 : 0, uRes: [W, H], uGrid: grid, uPointer: pointer, uTime: time, uWarm: warm, uName: [0] })
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (motion.on) wake()
        }
        wake = () => { if (!request) request = requestAnimationFrame(draw) }
        const point = (e: PointerEvent) => {
            if (!seen) return
            const b = canvas.getBoundingClientRect()
            pointer = [e.clientX - b.left, e.clientY - b.top]
        }
        addEventListener('pointermove', point, { passive: true })
        const show = () => wake()
        document.addEventListener('visibilitychange', show)
        const size = new ResizeObserver(write)
        size.observe(canvas)
        const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake() })
        sight.observe(canvas)
        document.fonts.load('600 40px "Instrument Sans"').then(write)
        return () => {
            removeEventListener('pointermove', point)
            document.removeEventListener('visibilitychange', show)
            size.disconnect()
            sight.disconnect()
            cancelAnimationFrame(request)
            gl.getExtension('WEBGL_lose_context')?.loseContext()
        }
    })
    $effect(() => {
        void [theme.name, motion.on]
        wake()
    })
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
    canvas { display: block; width: 100%; height: clamp(104px, 21vw, 300px); }
</style>
