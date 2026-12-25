<script lang="ts">
    import 'katex/dist/katex.min.css'
    import katex from 'katex'
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'

    // The formulas of the society's first website, floating by on a swell. Decoration only.
    const formulas = [
        'f(x)=x^2', '\\int_a^b f(t)\\,dt=F(b)-F(a)', '\\sigma_x^2=E[(X-\\mu)^2]', '\\sum_{n=0}^{\\infty}\\frac{x^n}{n!}=e^x', '\\nabla\\cdot E=\\frac{\\rho}{\\varepsilon}',
        '\\forall\\varepsilon>0,\\ \\exists\\delta>0,\\ |x-c|<\\delta\\to|f(x)-L|<\\varepsilon', '\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}=f\'(x)', 'e^{i\\pi}+1=0',
        '\\sin^2\\theta+\\cos^2\\theta=1', 'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}', '\\oint E\\cdot dA=\\frac{Q}{\\varepsilon_0}', 'i\\hbar\\frac{\\partial\\psi}{\\partial t}=H\\psi', 'E=mc^2', 'S=k_b\\ln\\Omega', 'a^2+b^2=c^2'
    ].map((tex) => katex.renderToString(tex, { output: 'html', throwOnError: false }))

    let band: HTMLElement
    onMount(() => {
        const items = [...band.children] as HTMLElement[]
        let [time, last, request, seen, offset] = [0, 0, 0, false, 0]
        let widths: number[] = []
        let [total, wide] = [1, 1]
        const measure = () => {
            widths = items.map((item) => item.offsetWidth + 72)
            total = widths.reduce((a, b) => a + b, 0)
            wide = band.clientWidth
            place()
        }
        const place = () => {
            let x = -offset
            items.forEach((item, i) => {
                // each one goes round to the far end once it has left
                let at = ((((x + widths[i]) % total) + total) % total) - widths[i]
                x += widths[i]
                const middle = at + widths[i] / 2
                const swell = Math.sin(middle / 190 + time * 0.55)
                const slope = Math.cos(middle / 190 + time * 0.55)
                item.style.transform = `translate(${at.toFixed(1)}px, calc(-50% + ${(swell * 20).toFixed(1)}px)) rotate(${(slope * 5).toFixed(2)}deg)`
                item.style.visibility = at > wide ? 'hidden' : 'visible'
            })
        }
        const step = (now: number) => {
            request = 0
            if (!seen || !motion.on) return void (last = 0)
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
            last = now
            time += dt
            offset = (offset + dt * 26) % total
            place()
            request = requestAnimationFrame(step)
        }
        const wake = () => { if (!request) request = requestAnimationFrame(step) }
        const sight = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake() })
        const size = new ResizeObserver(measure)
        sight.observe(band)
        size.observe(band)
        document.fonts.ready.then(measure)
        const stop = $effect.root(() => { $effect(() => { if (motion.on) wake() }) })
        return () => { sight.disconnect(); size.disconnect(); stop(); cancelAnimationFrame(request) }
    })
</script>

<div bind:this={band} class="band" aria-hidden="true">
    {#each formulas as formula, i (i)}<span>{@html formula}</span>{/each}
</div>

<style>
    .band { position: relative; height: 136px; overflow: hidden; color: var(--accent); font-size: 1.25rem; user-select: none; mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent); }
    span { white-space: nowrap; }
    .band > span { position: absolute; left: 0; top: 50%; visibility: hidden; will-change: transform; }
    .band > span:nth-child(3n + 1) { opacity: .5; }
    .band > span:nth-child(3n + 2) { opacity: .75; }
</style>
