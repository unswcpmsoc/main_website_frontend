<script lang="ts">
    import { onMount } from 'svelte'
    import axios from 'axios'
    import { env } from '$env/dynamic/public'

    import Picture from '$lib/scenes/Picture.svelte'
    import { motion } from '$lib/scenes/motion.svelte'
    import { rise } from '$lib/scenes/rise'
    import Paper_Swan from '$lib/assets/stayupdated/PaperSwan.webp'
    import Paper_Swan_Background from '$lib/assets/stayupdated/PaperSwanBackground.webp'

    const API_BASE = env.PUBLIC_API_BASE_URL

    let googleCalendarUrl = $state('')
    let x = $state(0)
    let y = $state(0)

    function lean(e: PointerEvent) {
        if (e.pointerType === 'touch' || !motion.on) return
        const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
        x = (e.clientX - box.left) / box.width - 0.5
        y = (e.clientY - box.top) / box.height - 0.5
    }

    onMount(async () => {
        if (!API_BASE) return
        try {
            const response = await axios.get(`${API_BASE}/api/events/upcoming/`)
            googleCalendarUrl = response.data?.subscribe?.google ?? ''
        } catch {
            googleCalendarUrl = ''
        }
    })
</script>

<section
        class="relative isolate w-full overflow-hidden bg-[#5a35b0] text-cream"
        class:still={!motion.on}
        role="presentation"
        onpointermove={lean}
        onpointerleave={() => (x = y = 0)}
>
    <Picture name="silk" class="-z-10" still={20} values={() => ({ uWaves: 1, uDeep: 1 })} />

    <div class="mx-auto grid min-h-[860px] max-w-[1500px] items-center gap-6 px-6 py-20 md:grid-cols-2 md:px-14">
        <div class="relative z-10 flex flex-col">
            <h2 class="text-6xl font-semibold tracking-[-.035em] md:text-8xl" use:rise>Stay Updated</h2>
            <p class="mt-6 max-w-[32rem] text-lg leading-relaxed" use:rise={0.1}>
                Follow us on Facebook and subscribe to our Google
                Calendar to hear about all our exciting events. On our
                Discord server, you can receive event updates as well as chat
                with other members!
            </p>
            <div class="mt-8 flex flex-wrap gap-3" use:rise={0.2}>
                <a href="https://discord.com/invite/9uxgxHY3pP" target="_blank" rel="noreferrer noopener" class="key">Discord</a>
                <a href="https://www.facebook.com/CPMSoc/" target="_blank" rel="noreferrer noopener" class="key">Facebook</a>
                <a href="https://www.instagram.com/cpmsoc_unsw/?hl=en" target="_blank" rel="noreferrer noopener" class="key">Instagram</a>
                {#if googleCalendarUrl}
                    <a href={googleCalendarUrl} target="_blank" rel="noreferrer noopener" class="key">Google Calendar</a>
                {/if}
            </div>
            <p class="mt-10 font-mono text-xs text-cream/75 md:text-sm">float Q_rsqrt(void) &#123; i = 0x5f3759df - ( i &gt;&gt; 1 ); &#125;</p>
        </div>

        <div class="sky" aria-hidden="true" style="--x: {x}; --y: {y}">
            <svg
 aria-hidden="true"
                            class="absolute inset-0 w-full h-full pointer-events-none z-0  "
                            viewBox="0 0 500 500"
                    >
                        <defs>
                            

                            <path id="innerCircle" d="M 250, 250 m -135, 0 a 135,135 0 1,1 270,0 a 135,135 0 1,1 -270,0" />
                            <path id="outerCircle" d="M 250, 250 m -180, 0 a 180,180 0 1,1 360,0 a 180,180 0 1,1 -360,0" />
                        </defs>

                        <g class="spin">
                            <text class="font-mono font-bold text-[10px] tracking-[2px]" fill="#fff3e2">
                                <textPath href="#innerCircle">
                                    f(x)=x^2∫_a^bf(t)dt=F(b)-F(a)σ_x^2=E[(X-μ)^2]∑_[n=0]^∞(x^n)/n!=e^x∇⋅E=ρ/ε(ε&gt;0,δ&gt;0)|x-c|&lt;δ→|f(x)-L|&lt;εlim_(h→0)(f(x+h)-f(x))/h=f'(x)e^(iπ)+1=0sin^2θ+cos^2θ=1x=(-b±√(b^2-4ac))/2a∮E⋅dA=Q/ε_0∇×B=μ_0J+μ_0ε_0∂E/∂tiℏ∂ψ/∂t=HψF=dp/dtE=mc^2S=k_blnΩPV=nRTa^2+b^2=c^2
                                </textPath>
                            </text>
                        </g>

                        <g class="spin back">
                            <text class="font-mono font-bold text-[11px] tracking-[3px]" fill="#fff3e2" opacity="0.6">
                                <textPath href="#outerCircle">
                                    εlim_(h→0)(f(x+h)-f(x))/h=f'(x)e^(iπ)+1=0sin^2θ+cos^2θ=1x=(-b±√(b^2-4ac))/2a∮E⋅dA=Q/ε_0∇×B=μ_0J+μ_0ε_0∂E/∂tiℏ∂ψ/∂t=HψF=dp/dtE=mc^2S=k_blnΩPV=nRTa^2+b^2=c^2f(x)=x^2∫_a^bf(t)dt=F(b)-F(a)σ_x^2=E[(X-μ)^2]∑_[n=0]^∞(x^n)/n!=e^x∇⋅E=ρ/ε(ε&gt;0,δ&gt;0)|x-c|&lt;δ→|f(x)-L|&lt;
                                </textPath>
                            </text>
                        </g>

                        
                    </svg>
            <div class="crane">
                <div class="glide">
                    <img src={Paper_Swan_Background} alt="" class="under" />
                    <img src={Paper_Swan} alt="" />
                </div>
            </div>
        </div>
    </div>
</section>

<style>
    .sky { position: relative; aspect-ratio: 1; width: min(100%, 680px); justify-self: center; perspective: 900px; }
    .sky svg { overflow: visible; }
    .spin { transform-origin: 250px 250px; animation: spin 80s linear infinite; }
    .back { animation-duration: 110s; animation-direction: reverse; }
    .crane { position: absolute; inset: 9%; transform: translate(calc(var(--x) * 46px), calc(var(--y) * 34px)) rotateY(calc(var(--x) * 16deg)) rotateX(calc(var(--y) * -12deg)); transition: transform 1s cubic-bezier(.2, .7, .2, 1); }
    .crane img { position: relative; width: 100%; height: auto; filter: drop-shadow(0 34px 26px rgb(38 10 84 / .42)); }
    .crane .under { position: absolute; inset: 0; translate: 7px 8px; filter: none; }
    .glide { animation: glide 9s ease-in-out infinite; }
    .still .glide, .still .spin { animation: none; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes glide {
        0%, 100% { transform: translate(0, 0) rotate(-2deg); }
        30% { transform: translate(14px, -26px) rotate(2.5deg); }
        62% { transform: translate(-6px, 10px) rotate(-4deg); }
    }
</style>
