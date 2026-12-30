<script lang="ts">
    import { onMount } from 'svelte'
    import { FULL_CANVAS_VERTEX, GRAIN_AND_COLOUR } from '$lib/cloth/shaders'
    import { glslFloat, pixelRatio, Program } from '$lib/gl'
    import { catchUp, clamp, MAX_STEP } from '$lib/maths'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'

    // The society's name set in a field of zeros and ones that keep flipping. The bits light up
    // round the pointer and in a slow swell.
    const NAME = 'CPMSoc'
    const FONT = '"Instrument Sans"'
    const DIGIT_SHAPE = 1.45 // height of a digit's place beside its width
    const POINTER_REACH = 9000 // the square of how far the pointer lights the bits, in pixels

    const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uName; uniform vec2 uSize, uGrid, uPointer; uniform float uTime, uPointerStrength; out vec4 fragColour; // uGrid: how many digits across and down
${GRAIN_AND_COLOUR}
// how far a point is from the lines of a digit; less than 0 is on them
float digit(vec2 p, float isOne){ // p from -1 to 1, y upwards
	vec2 q = p * vec2(1., ${glslFloat(DIGIT_SHAPE)});
	float zero = abs(length(vec2(q.x, max(abs(q.y) - .5, 0.))) - .56) - .13;
	float bar = max(abs(p.x - .06) - .13, abs(q.y) - 1.18), foot = max(abs(p.x) - .5, abs(q.y + 1.06) - .13);
	vec2 tip = p - vec2(-.17, .58); float flag = max(abs(dot(tip, normalize(vec2(-.8, 1.)))) - .1, abs(tip.x) - .27);
	return mix(zero, min(min(bar, foot), flag), isOne);
}
void main(){
	vec2 s = gl_FragCoord.xy / uPixelRatio, cell = uSize / uGrid, id = floor(s / cell);
	vec2 row = vec2(id.x, uGrid.y - 1. - id.y), middle = (id + .5) * cell;
	float inName = smoothstep(.2, .6, texelFetch(uName, ivec2(row), 0).a);
	// every bit flips at its own pace
	float own = hash(id + 3.), flips = uTime * (.25 + own * .9) + own * 17., isOne = step(.5, hash(id + floor(flips) * 7.31));
	const float ZOOM = 2.35; // from a place in the grid to the measures of a digit
	float blur = 1.2 / (cell.x * .5 * uPixelRatio), toLine = digit((s / cell - id - .5) * ZOOM, isOne), ink = smoothstep(blur * ZOOM, -blur, toLine);
	float swell = .5 + .5 * sin(middle.x * .009 - uTime * .7 + sin(middle.y * .03 + uTime * .4));
	vec2 toPointer = middle - vec2(uPointer.x, uSize.y - uPointer.y); float lit = uPointerStrength * exp(-dot(toPointer, toPointer) / ${glslFloat(POINTER_REACH)});
	float justFlipped = 1. - smoothstep(0., .35, fract(flips));
	float strength = mix(.10 + .16 * swell * own, .72 + .28 * swell, inName) + .7 * lit + .14 * justFlipped * (1. - inName);
	strength *= smoothstep(0., .12, s.x / uSize.x + .02) * smoothstep(0., .12, 1.02 - s.x / uSize.x); // fainter towards both ends
	float brightness = mix(mix(.40, .62 + .2 * swell, inName) + .3 * lit, mix(.60, .10 + .30 * swell, inName) - .3 * lit, uLightMode);
	float alpha = ink * clamp(strength + grain() * .08 * strength, 0., 1.);
	fragColour = vec4(ramp(brightness + grain() * .04), 1.) * alpha;
}`

    let canvas: HTMLCanvasElement
    let wake = () => {}

    onMount(() => {
        const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
        if (!gl) return
        const program = new Program(gl, FULL_CANVAS_VERTEX, FRAGMENT)
        const sharpness = pixelRatio()
        gl.bindVertexArray(gl.createVertexArray())
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
        for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
        for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE)
        let [grid, width, height] = [[1, 1], 1, 1]
        let [time, lastFrame, request, onScreen, pointerStrength] = [20, 0, 0, false, 0]
        let pointer = [-999, -999] // far away, until there is one

        // measures the canvas, and writes the name into a small picture with one dot for every digit
        const layOut = () => {
            [width, height] = [canvas.clientWidth, canvas.clientHeight]
            if (!width || !height) return
            canvas.width = Math.round(width * sharpness)
            canvas.height = Math.round(height * sharpness)
            const digitWidth = clamp(width / 120, 6, 11)
            grid = [Math.round(width / digitWidth), Math.round(height / (digitWidth * DIGIT_SHAPE))]
            const [columns, rows] = grid
            const nameCanvas = document.createElement('canvas')
            ;[nameCanvas.width, nameCanvas.height] = grid
            const pen = nameCanvas.getContext('2d')!
            pen.textAlign = 'center'
            pen.textBaseline = 'middle'
            pen.scale(1, 1 / DIGIT_SHAPE)
            const setFontSize = (size: number) => (pen.font = `600 ${size}px ${FONT}, sans-serif`)
            // as large as fits: 84% of the width, or the whole height
            setFontSize(100)
            const fontSize = Math.min((100 * columns * 0.84) / pen.measureText(NAME).width, rows * DIGIT_SHAPE * 1.08)
            setFontSize(fontSize)
            pen.fillText(NAME, columns / 2, (rows * DIGIT_SHAPE) / 2 + fontSize * 0.03)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, nameCanvas)
            wake()
        }
        const draw = (now: number) => {
            request = 0
            if (!onScreen || document.hidden) return void (lastFrame = 0)
            const dt = lastFrame ? Math.min(MAX_STEP, (now - lastFrame) / 1000) : 0
            lastFrame = now
            if (motion.on) time += dt
            const inside = pointer[0] > 0 && pointer[1] > 0 && pointer[0] < width && pointer[1] < height
            pointerStrength += ((inside ? 1 : 0) - pointerStrength) * catchUp(dt, 5)
            gl.viewport(0, 0, canvas.width, canvas.height)
            program.set({ uPixelRatio: sharpness, uLightMode: theme.name === 'light' ? 1 : 0, uSize: [width, height], uGrid: grid, uPointer: pointer, uTime: time, uPointerStrength: pointerStrength, uName: [0] })
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (motion.on) wake()
        }
        wake = () => { if (!request) request = requestAnimationFrame(draw) }
        const followPointer = (e: PointerEvent) => {
            if (!onScreen) return
            const { left, top } = canvas.getBoundingClientRect()
            pointer = [e.clientX - left, e.clientY - top]
        }
        addEventListener('pointermove', followPointer, { passive: true })
        const wakeAgain = () => wake()
        document.addEventListener('visibilitychange', wakeAgain)
        const resizes = new ResizeObserver(layOut)
        resizes.observe(canvas)
        const visibility = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; wake() })
        visibility.observe(canvas)
        document.fonts.load(`600 40px ${FONT}`).then(layOut)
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
        void [theme.name, motion.on]
        wake()
    })
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
    canvas { display: block; width: 100%; height: clamp(104px, 21vw, 300px); }
</style>
