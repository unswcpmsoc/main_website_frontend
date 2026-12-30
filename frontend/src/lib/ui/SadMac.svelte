<script lang="ts">
    import { onMount } from 'svelte'

    // The sad Mac of the 404 page: it looks at the pointer and blinks now and then.
    let look = $state([0, 0]) // where it looks: -1, 0 or 1 to the right, and down
    const STRAIGHT_AHEAD = 60 // pixels; so near to its face the pointer does not turn its eyes
    let eyesShut = $state(false)
    let picture: SVGSVGElement

    onMount(() => {
        let timer: ReturnType<typeof setTimeout>
        const blink = () => {
            eyesShut = !eyesShut
            timer = setTimeout(blink, eyesShut ? 130 : 2200 + Math.random() * 3000)
        }
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setTimeout(blink, 1800)
        const lookAt = (e: PointerEvent) => {
            const face = picture.getBoundingClientRect()
            const direction = (d: number) => (Math.abs(d) < STRAIGHT_AHEAD ? 0 : Math.sign(d))
            look = [direction(e.clientX - face.left - face.width / 2), direction(e.clientY - face.top - face.height / 3)]
        }
        addEventListener('pointermove', lookAt, { passive: true })
        return () => (clearTimeout(timer), removeEventListener('pointermove', lookAt))
    })
</script>

<svg bind:this={picture} viewBox="0 0 24 32" width="96" height="128" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M2 0h20v1h-20zM1 1h1v1h-1zM22 1h1v1h-1zM0 2h1v1h-1zM23 2h1v1h-1zM0 3h1v1h-1zM4 3h16v1h-16zM23 3h1v1h-1zM0 4h1v1h-1zM3 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM0 5h1v1h-1zM3 5h1v1h-1zM20 5h1v1h-1zM23 5h1v1h-1zM0 6h1v1h-1zM3 6h1v1h-1zM20 6h1v1h-1zM23 6h1v1h-1zM0 7h1v1h-1zM3 7h1v1h-1zM20 7h1v1h-1zM23 7h1v1h-1zM0 8h1v1h-1zM3 8h1v1h-1zM20 8h1v1h-1zM23 8h1v1h-1zM0 9h1v1h-1zM3 9h1v1h-1zM20 9h1v1h-1zM23 9h1v1h-1zM0 10h1v1h-1zM3 10h1v1h-1zM20 10h1v1h-1zM23 10h1v1h-1zM0 11h1v1h-1zM3 11h1v1h-1zM20 11h1v1h-1zM23 11h1v1h-1zM0 12h1v1h-1zM3 12h1v1h-1zM20 12h1v1h-1zM23 12h1v1h-1zM0 13h1v1h-1zM3 13h1v1h-1zM20 13h1v1h-1zM23 13h1v1h-1zM0 14h1v1h-1zM3 14h1v1h-1zM20 14h1v1h-1zM23 14h1v1h-1zM0 15h1v1h-1zM3 15h1v1h-1zM20 15h1v1h-1zM23 15h1v1h-1zM0 16h1v1h-1zM3 16h1v1h-1zM20 16h1v1h-1zM23 16h1v1h-1zM0 17h1v1h-1zM3 17h1v1h-1zM20 17h1v1h-1zM23 17h1v1h-1zM0 18h1v1h-1zM4 18h16v1h-16zM23 18h1v1h-1zM0 19h1v1h-1zM23 19h1v1h-1zM0 20h1v1h-1zM23 20h1v1h-1zM0 21h1v1h-1zM23 21h1v1h-1zM0 22h1v1h-1zM23 22h1v1h-1zM0 23h1v1h-1zM14 23h6v1h-6zM23 23h1v1h-1zM0 24h1v1h-1zM3 24h2v1h-2zM23 24h1v1h-1zM0 25h1v1h-1zM23 25h1v1h-1zM0 26h1v1h-1zM23 26h1v1h-1zM0 27h1v1h-1zM23 27h1v1h-1zM1 28h22v1h-22zM1 29h1v1h-1zM22 29h1v1h-1zM1 30h1v1h-1zM22 30h1v1h-1zM1 31h22v1h-22z" />
    <g transform="translate({look[0]} {look[1]})">
        <path d={eyesShut ? 'M6 8h3v1h-3zM14 8h3v1h-3z' : 'M6 7h1v1h-1zM8 7h1v1h-1zM7 8h1v1h-1zM6 9h1v1h-1zM8 9h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM15 8h1v1h-1zM14 9h1v1h-1zM16 9h1v1h-1z'} />
        <path d="M9 11h1v1h-1zM12 11h1v1h-1zM10 12h2v1h-2zM9 14h5v1h-5zM8 15h1v1h-1zM14 15h2v1h-2zM16 16h1v1h-1z" />
    </g>
</svg>
