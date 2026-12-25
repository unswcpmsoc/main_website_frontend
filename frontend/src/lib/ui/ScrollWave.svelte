<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'

    // The lower edge of the header: a line that shows how far down the page you are.
    // Scrolling plucks it like a string.
    let canvas: HTMLCanvasElement

    onMount(() => {
        const pen = canvas.getContext('2d')!
        let [loud, time, last, before, request] = [0, 0, 0, scrollY, 0]
        const draw = (now: number) => {
            request = 0
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
            last = now
            time += dt
            loud = motion.on ? loud * Math.exp(-dt * 2.6) : 0
            const [w, h, dot] = [canvas.clientWidth, canvas.clientHeight, Math.min(2, devicePixelRatio || 1)]
            if (canvas.width !== Math.round(w * dot)) (canvas.width = Math.round(w * dot)), (canvas.height = Math.round(h * dot))
            const style = getComputedStyle(canvas)
            const long = document.documentElement.scrollHeight - innerHeight
            const at = long > 0 ? Math.max(0, Math.min(1, scrollY / long)) * w : 0
            const y = (x: number) => h / 2 + loud * (h / 2 - 4) * Math.exp(-(((x - at) / 210) ** 2)) * Math.sin((x - at) / 17 - time * 16)
            pen.setTransform(dot, 0, 0, dot, 0, 0)
            pen.clearRect(0, 0, w, h)
            const line = (from: number, to: number, color: string, thick: number) => {
                pen.beginPath()
                for (let x = from; x <= to; x += 3) pen.lineTo(x, y(x))
                pen.lineTo(to, y(to))
                pen.strokeStyle = color
                pen.lineWidth = thick
                pen.stroke()
            }
            line(at, w, style.getPropertyValue('--hair'), 1)
            if (at > 1) {
                line(0, at, style.getPropertyValue('--accent'), 1.75)
                pen.beginPath()
                pen.arc(at, y(at), 4, 0, 7)
                pen.fillStyle = style.getPropertyValue('--accent')
                pen.fill()
            }
            if (loud > 0.01) wake()
            else last = 0
        }
        const wake = () => { if (!request) request = requestAnimationFrame(draw) }
        const scroll = () => {
            loud = Math.min(1, loud + Math.abs(scrollY - before) / 420)
            before = scrollY
            wake()
        }
        addEventListener('scroll', scroll, { passive: true })
        const size = new ResizeObserver(wake)
        size.observe(canvas)
        size.observe(document.body)
        const look = new MutationObserver(wake)
        look.observe(document.documentElement, { attributeFilter: ['data-theme'] })
        return () => {
            removeEventListener('scroll', scroll)
            size.disconnect()
            look.disconnect()
            cancelAnimationFrame(request)
        }
    })
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
    canvas { position: absolute; left: 0; bottom: -12px; width: 100%; height: 24px; pointer-events: none; }
</style>
