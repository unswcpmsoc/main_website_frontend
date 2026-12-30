<script lang="ts">
    import { onMount } from 'svelte'
    import { FULL_CANVAS_VERTEX, GRAIN_AND_COLOUR } from '$lib/cloth/shaders'
    import { glslFloat, pixelRatio, Program } from '$lib/gl'
    import { catchUp, MAX_STEP } from '$lib/maths'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'

    // A strip of the cloth of the home page, drawn past the window. It is blue to the right of
    // the words, a lighter tint behind them, and ends in a clean line.
    let { wordsEnd }: { /** where the words end, in pixels */ wordsEnd: number } = $props()

    const POINTER_REACH = 9000 // the square of how far the pointer lights the cloth, in pixels

    const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize, uPointer; uniform float uTime, uPointerStrength, uWordsEnd; out vec4 fragColour;
${GRAIN_AND_COLOUR}
void main(){
	vec2 s = vec2(gl_FragCoord.x, uSize.y * uPixelRatio - gl_FragCoord.y) / uPixelRatio, p = s / 44.; // 44 is the height of the strip
	float t = uTime * .42, speck = grain();
	// the folds lean, and each one drifts at its own pace
	float lean = p.x * .78 + p.y * .7 + 1.5 * sin(p.x * .19 - t * .21) + .7 * sin(p.x * .43 + p.y * .8 + t * .29);
	float wideFold = sin(lean - t * .55), fineFold = sin(lean * 2.1 + p.y * .6 + t * .37 + 1.4 * wideFold), height = .5 + .5 * wideFold;
	vec2 toPointer = s - uPointer; float lit = uPointerStrength * exp(-dot(toPointer, toPointer) / ${glslFloat(POINTER_REACH)});
	// its threads: how far away the nearest one is, in dots of the screen
	vec2 weave = vec2(p.x * 1.6 + .55 * wideFold + p.y * .5, p.y * 2.6 + .7 * wideFold + .2 * fineFold), weavePerDot = max(fwidth(weave), vec2(1e-4));
	vec2 toThread = (.5 - abs(fract(weave) - .5)) / weavePerDot;
	float thread = clamp(1.1 - min(toThread.x, toThread.y), 0., 1.);
	// how much cloth there is: least behind the words, less again round the close button
	float amount = mix(.34, 1., smoothstep(uWordsEnd - 40., uWordsEnd + 260., s.x)) * (1. - smoothstep(uSize.x - 260., uSize.x - 90., s.x) * .35);
	float body = clamp(.22 + .78 * height * height * (.8 + .2 * fineFold) + .25 * lit, 0., 1.);
	float brightness = mix(.18 + .26 * body, .86 - .25 * body, uLightMode);
	float alpha = amount * clamp(.25 + .75 * body + speck * .06, 0., 1.) * mix(.70, .78, uLightMode);
	vec3 colour = mix(ramp(brightness + speck * .035), ramp(brightness + mix(.22, .30, uLightMode)), thread * .32);
	fragColour = vec4(colour, 1.) * alpha;
}`

    let canvas: HTMLCanvasElement
    let wake = () => {}

    onMount(() => {
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
        if (!gl) return
        const program = new Program(gl, FULL_CANVAS_VERTEX, FRAGMENT)
        const sharpness = pixelRatio()
        gl.bindVertexArray(gl.createVertexArray())
        let [time, lastFrame, request, onScreen, pointerStrength, pointerInside] = [8, 0, 0, true, 0, false]
        let pointer = [-999, 0] // far away, until there is one

        const draw = (now: number) => {
            request = 0
            const [width, height] = [canvas.clientWidth, canvas.clientHeight]
            if (!onScreen || document.hidden || !width || !height) return void (lastFrame = 0)
            const dt = lastFrame ? Math.min(MAX_STEP, (now - lastFrame) / 1000) : 0
            lastFrame = now
            if (motion.on) time += dt
            pointerStrength += ((pointerInside ? 1 : 0) - pointerStrength) * catchUp(dt, 6)
            const size = [Math.round(width * sharpness), Math.round(height * sharpness)]
            if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size
            gl.viewport(0, 0, size[0], size[1])
            program.set({ uPixelRatio: sharpness, uLightMode: theme.name === 'light' ? 1 : 0, uSize: [width, height], uPointer: pointer, uWordsEnd: wordsEnd, uTime: time, uPointerStrength: pointerStrength })
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (motion.on) wake()
        }
        wake = () => { if (!request) request = requestAnimationFrame(draw) }
        const followPointer = (e: PointerEvent) => {
            const { left, top, bottom } = canvas.getBoundingClientRect()
            pointerInside = onScreen && motion.on && e.clientY < bottom && e.clientY > top
            if (pointerInside) pointer = [e.clientX - left, e.clientY - top]
        }
        const wakeAgain = () => wake()
        addEventListener('pointermove', followPointer, { passive: true })
        document.addEventListener('visibilitychange', wakeAgain)
        const resizes = new ResizeObserver(wakeAgain)
        resizes.observe(canvas)
        const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake() })
        visibility.observe(canvas)
        return () => {
            removeEventListener('pointermove', followPointer)
            document.removeEventListener('visibilitychange', wakeAgain)
            resizes.disconnect()
            visibility.disconnect()
            cancelAnimationFrame(request)
            gl.getExtension('WEBGL_lose_context')?.loseContext()
        }
    })
    $effect(() => {
        void [theme.name, motion.on, wordsEnd]
        wake()
    })
</script>

<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
