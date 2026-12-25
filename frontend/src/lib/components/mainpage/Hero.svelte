<script lang="ts">
    import Chip from '$lib/assets/hero/Chip.webp'
    import Chip_Inverted from '$lib/assets/hero/Chip_Inverted.webp'
    import Queen_Card from '$lib/assets/hero/Queen_Card.webp'
    import Coin from '$lib/assets/hero/Coin.webp'
    import Drawing from '$lib/scenes/Drawing.svelte'
    import { cloth } from '$lib/scenes/cloth'
    import { motion } from '$lib/scenes/motion.svelte'

    let section: HTMLElement | undefined = $state()
    let x = $state(0)
    let y = $state(0)

    function lean(e: PointerEvent) {
        if (e.pointerType === 'touch' || !motion.on || !section) return
        const box = section.getBoundingClientRect()
        x = (e.clientX - box.left) / box.width - 0.5
        y = (e.clientY - box.top) / box.height - 0.5
    }

    const BITS = '1011101010101010101010101110101010001010101010100101000010100101010101010101010101010100101010101010101010101010010101001010101010101010110101010101010101011010100101010010101001010101101010100101010101'
    const SUMS = "f(x)=x²  ∫ₐᵇf(t)dt=F(b)−F(a)  σ²=E[(X−μ)²]  ∑xⁿ/n!=eˣ  ∇⋅E=ρ/ε  e^(iπ)+1=0  |x−c|<δ → |f(x)−L|<ε  lim (f(x+h)−f(x))/h=f′(x)  sin²θ+cos²θ=1  "
</script>

<section
        bind:this={section}
        class="hero relative isolate w-full overflow-hidden bg-night text-cream"
        class:still={!motion.on}
        onpointermove={lean}
        onpointerleave={() => (x = y = 0)}
>
    <Drawing make={cloth} area={section} still={9} sharp={1.5} class="absolute inset-0 h-full w-full" />

    <div class="collage" aria-hidden="true" style="--x: {x}; --y: {y}">
        <svg class="stream" viewBox="0 0 1000 1000">
            <path id="bits" fill="none" d="M-60,160 C180,-40 420,120 470,330 C520,560 300,640 420,800 C520,930 820,900 1090,700" />
            <path id="sums" fill="none" d="M-80,560 C120,420 260,200 520,190 C800,180 900,420 760,600 C640,760 700,900 1080,960" />
            <text class="font-mono" font-weight="700" font-size="17" letter-spacing="1.5">
                <textPath href="#bits" startOffset="0">{BITS}{#if motion.on}<animate attributeName="startOffset" values="0;-690" dur="80s" repeatCount="indefinite" />{/if}</textPath>
            </text>
            <text class="font-mono" font-weight="700" font-size="17" letter-spacing="1.5">
                <textPath href="#sums" startOffset="0">{SUMS}{SUMS}{#if motion.on}<animate attributeName="startOffset" values="-900;0" dur="95s" repeatCount="indefinite" />{/if}</textPath>
            </text>
        </svg>

        <div class="thing chip">
            <div class="float" style="--d: 0s">
                <img src={Chip_Inverted} alt="" class="under" />
                <img src={Chip} alt="" />
            </div>
        </div>
        <div class="thing card"><div class="float" style="--d: -2.6s"><img src={Queen_Card} alt="" /></div></div>
        <div class="thing coin"><div class="float" style="--d: -4.4s"><img src={Coin} alt="" /></div></div>
    </div>

    <div class="words">
        <p class="mb-5 font-mono text-sm md:text-base">#include &lt;math.h&gt;</p>
        <h1 class="font-semibold">UNSW <br />CPMSoc</h1>
        <p class="mt-7 max-w-[34rem] text-base leading-relaxed md:text-lg">
            Hi! We're the UNSW Competitive Programming and Mathematics Society,
            a student society run by and for people who love problem solving.
        </p>
        <p class="mt-4 max-w-[34rem] text-base leading-relaxed text-cream/80 md:text-lg">
            We run regular workshops and competitions, as well as social and
            professional events. Everyone is welcome, regardless of prior
            experience!
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
            <a href="#get-started" class="key">Get started</a>
            <a href="#upcoming-events" class="key key-line">Upcoming events</a>
        </div>
    </div>
</section>

<style>
    .hero { min-height: max(calc(100svh - 72px), 640px); display: flex; align-items: center; }
    .words { position: relative; z-index: 2; padding: 3rem clamp(1.5rem, 6vw, 7rem); }
    h1 { font-size: clamp(4rem, 10.2vw, 11.5rem); line-height: .86; letter-spacing: -.045em; margin-left: -.04em; }

    .collage { position: absolute; z-index: 1; pointer-events: none; left: 72%; top: 48%; width: min(56vw, 100svh); aspect-ratio: 1; transform: translate(-50%, -50%); }
    .stream { position: absolute; inset: -4%; width: 108%; height: 108%; overflow: visible; fill: #ffe9dc; opacity: .62;
        mask-image: linear-gradient(100deg, transparent 4%, #000 26%, #000 76%, transparent 97%); }
    .thing { position: absolute; transition: transform .9s cubic-bezier(.2, .7, .2, 1); }
    .thing img { width: 100%; height: auto; display: block; }
    .chip { width: 31%; left: 54%; top: 11%; transform: translate(calc(var(--x) * -26px), calc(var(--y) * -20px)) rotate(-15deg); }
    .chip .under { position: absolute; inset: 0; translate: 9px 10px; }
    .card { width: 23%; left: 14%; top: 17%; transform: translate(calc(var(--x) * -48px), calc(var(--y) * -36px)) rotate(-16deg); }
    .coin { width: 27%; left: 58%; top: 62%; transform: translate(calc(var(--x) * -70px), calc(var(--y) * -52px)) rotate(4deg); }
    .chip img:last-child { position: relative; filter: brightness(1.12); }
    .card img, .coin img { filter: drop-shadow(0 26px 22px rgb(20 4 44 / .55)); }
    /* moves in twelve drawings a second, like the films */
    .float { animation: float 7s infinite steps(84); animation-delay: var(--d); }
    .still .float { animation: none; }
    @keyframes float {
        0%, 100% { transform: translateY(0) rotate(0); animation-timing-function: steps(42); }
        25% { transform: translateY(-9px) rotate(1.1deg); }
        50% { transform: translateY(-14px) rotate(0); }
        75% { transform: translateY(-6px) rotate(-1.2deg); }
    }

    @media (max-width: 860px), (max-aspect-ratio: 21/20) {
        .hero { min-height: max(calc(100svh - 72px), 780px); align-items: flex-end; }
        .words { padding: 0 1.5rem 2.5rem; }
        .hero::after { content: ''; position: absolute; inset: 42% 0 0; background: linear-gradient(transparent, rgb(14 8 25 / .82) 38%); z-index: 1; }
        h1 { font-size: clamp(4rem, 20vw, 9rem); }
        .collage { left: 50%; top: 26%; width: min(100vw, 52svh); }
    }
</style>
