<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'

    // A line of code that is typed once. The whole line is in the page from the start and keeps its room.
    let { text }: { text: string } = $props()
    const MS_PER_LETTER = 62
    let shown = $state(-1) // how many letters; -1 is the whole line at once

    onMount(() => {
        if (!motion.on) return
        shown = 0
        const timer = setInterval(() => { if (++shown > text.length) clearInterval(timer) }, MS_PER_LETTER)
        return () => clearInterval(timer)
    })
</script>

<span class="line">{#if shown < 0}{text}{:else}{text.slice(0, shown)}<span class="cursor" aria-hidden="true"></span><span class="rest">{text.slice(shown)}</span>{/if}</span>

<style>
    .rest { opacity: 0; }
    .cursor { display: inline-block; width: .55em; height: 1.15em; margin-right: -.55em; vertical-align: -.2em; background: var(--accent); opacity: .75; animation: blink 1.1s steps(1) 5; animation-fill-mode: forwards; }
    @keyframes blink { 50%, 100% { opacity: 0; } }
</style>
