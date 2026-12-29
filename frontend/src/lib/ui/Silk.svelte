<script lang="ts">
    import { onMount } from 'svelte'
    import { FULL_VERTEX, COMMON } from '$lib/cloth/shaders'
    import { Program } from '$lib/gl'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'

    // A strip of the cloth of the home page, drawn past the window. It is blue to the right of
    // the words, a mere tint behind them, and crumbles into the page below.
    let { words }: { /** where the words end, in pixels */ words: number } = $props()

    const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer; uniform float uTime, uWarm, uWords; out vec4 o;
${COMMON}
void main(){
	vec2 s = vec2(gl_FragCoord.x, uRes.y * uDot - gl_FragCoord.y) / uDot, p = s / 44.;
	float t = uTime * .6, g = grain();
	// the folds lean, and each one drifts at its own pace
	float lean = p.x * .78 + p.y * .7 + 1.5 * sin(p.x * .19 - t * .21) + .7 * sin(p.x * .43 + p.y * .8 + t * .29);
	float wide = sin(lean - t * .55), fine = sin(lean * 2.1 + p.y * .6 + t * .37 + 1.4 * wide), high = .5 + .5 * wide;
	vec2 far = s - uPointer; float warm = uWarm * exp(-dot(far, far) / 9000.);
	vec2 weave = vec2(p.x * 1.6 + .55 * wide + p.y * .5, p.y * 2.6 + .7 * wide + .2 * fine), w = max(fwidth(weave), vec2(1e-4));
	vec2 f = (.5 - abs(fract(weave) - .5)) / w;
	float thread = clamp(1.1 - min(f.x, f.y), 0., 1.);
	// how much cloth there is: least behind the words, less again round the close button
	float room = mix(.26, 1., smoothstep(uWords - 40., uWords + 260., s.x)) * (1. - smoothstep(uRes.x - 260., uRes.x - 90., s.x) * .35);
	float body = clamp(.22 + .78 * high * high * (.8 + .2 * fine) + .4 * warm, 0., 1.);
	float b = mix(.20 + .42 * body, .84 - .40 * body, uDay);
	float a = room * clamp(.25 + .75 * body + g * .16, 0., 1.) * mix(.85, .95, uDay);
	a *= smoothstep(1.02, .45, s.y / uRes.y + g * .12);
	vec3 c = mix(ramp(b + g * .07), ramp(b + mix(.22, .30, uDay)), thread * .5);
	o = vec4(c, 1.) * a;
}`

    let canvas: HTMLCanvasElement
    let wake = () => {}

    onMount(() => {
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
        if (!gl) return
        const program = new Program(gl, FULL_VERTEX, FRAGMENT)
        const dot = Math.min(2, devicePixelRatio || 1)
        gl.bindVertexArray(gl.createVertexArray())
        let [time, last, request, seen, warm, over] = [8, 0, 0, true, 0, false]
        let pointer = [-999, 0]

        const draw = (now: number) => {
            request = 0
            const [W, H] = [canvas.clientWidth, canvas.clientHeight]
            if (!seen || document.hidden || !W || !H) return void (last = 0)
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            if (motion.on) time += dt
            warm += ((over ? 1 : 0) - warm) * (1 - Math.exp(-dt * 6))
            const size = [Math.round(W * dot), Math.round(H * dot)]
            if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size
            gl.viewport(0, 0, size[0], size[1])
            program.set({ uDot: dot, uDay: theme.name === 'light' ? 1 : 0, uRes: [W, H], uPointer: pointer, uWords: words, uTime: time, uWarm: warm })
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (motion.on) wake()
        }
        wake = () => { if (!request) request = requestAnimationFrame(draw) }
        const point = (e: PointerEvent) => {
            const b = canvas.getBoundingClientRect()
            over = seen && motion.on && e.clientY < b.bottom && e.clientY > b.top
            if (over) pointer = [e.clientX - b.left, e.clientY - b.top]
        }
        const show = () => wake()
        addEventListener('pointermove', point, { passive: true })
        document.addEventListener('visibilitychange', show)
        const size = new ResizeObserver(show)
        size.observe(canvas)
        const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake() })
        sight.observe(canvas)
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
        void [theme.name, motion.on, words]
        wake()
    })
</script>

<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
