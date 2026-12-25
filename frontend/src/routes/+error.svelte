<script lang="ts">
    import MacGraphicError from '$lib/assets/error/MacGraphicError.jpg'
    import Picture from '$lib/scenes/Picture.svelte'
    import { onMount } from 'svelte';

    // Jokes taken from https://github.com/hotheadhacker/no-as-a-service/blob/main/reasons.json
    const reasons = [
        "This request is above my computational pay grade.",
        "My power supply filed for bankruptcy, so I can't give you a response.",
        "I'll spare you a half-hearted yes and give you an honest no.",
        "I'm on sleep mode, don't disturb me please",
        "Effort is currently not supported by my operating system.",
        "I'm still recovering from the last time I said yes.",
        "My answer is like Schrödinger's cat: it's both yes and no until you realize it's just no.",
        "Is it Opposite Day? Because otherwise my answer is no.",
        "I'm still running on DDR4 ram, sorry.",
        "I can't, I have an important meeting to stare at a spreadsheet and contemplate life.",
        "I forgot how to say yes.",
        "Pretend I gave you a clever excuse and just take the 'no' as implied."
    ];

    let randomReason = $state(reasons[0])

    onMount(() => {
        randomReason = reasons[Math.floor(Math.random() * reasons.length)]
    })
</script>

<div class="relative isolate flex min-h-[80svh] w-full flex-col items-center justify-center gap-5 overflow-hidden bg-night px-6 text-center text-cream">
    <Picture name="hole" class="-z-10" values={({ w, px }) => ({ uAt: [0.5, 0.5], uRing: [Math.min((w / px) * 0.42, 330), Math.min((w / px) * 0.42, 270)] })} />
    <img src={MacGraphicError} alt="" class="max-w-24 select-none pointer-events-none" />
    <h1 class="text-8xl font-semibold leading-none tracking-tighter">404</h1>
    <p class="max-w-[17rem] text-cream/90">{randomReason}</p>
    <a href="/" class="key">Back home</a>
</div>
