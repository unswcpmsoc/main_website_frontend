<script lang="ts">
    import { onMount } from 'svelte';
    import { slide } from 'svelte/transition';
    import X from 'phosphor-svelte/lib/X';
    import { announcement } from '$lib/announcement';
    import { motion } from '$lib/motion.svelte';
    import Silk from './Silk.svelte';

    // pale: a breath of the cloth beside the words. bits: the message settles out of zeros and
    // ones. deep: a strip of blue with slow light in it.
    let { look = 'pale' }: { look?: 'pale' | 'bits' | 'deep' } = $props();

    // Closing it is not remembered: it is back on every load of the page.
    let dismissed = $state(false);

    const letters = [...(announcement?.message ?? '')];
    const AHEAD = 90; // how far the zeros and ones run ahead of the words, in pixels
    let phase = $state<'waiting' | 'writing' | 'written'>('waiting');
    let front = $state(0);
    let beat = $state(0);
    let places = $state.raw<{ x: number; y: number; w: number; h: number; turn: number }[]>([]);
    let end = $state(9999);
    let bar = $state<HTMLElement>();
    let link = $state<HTMLElement>();
    let words = $state<HTMLElement>();

    const bit = (i: number) => ((i * 7919 + beat * 104729 + ((i * beat) % 13)) >> 2) & 1;

    onMount(() => {
        if (!bar || !link || !words) return;
        const [strip, line, text] = [bar, link, words];
        const size = new ResizeObserver(() => (end = line.getBoundingClientRect().right - strip.getBoundingClientRect().left));
        size.observe(strip);
        size.observe(line);
        let request = 0;
        let gone = false;

        // every letter is written exactly where the finished line has it
        const write = () => {
            const own = line.getBoundingClientRect();
            const range = document.createRange();
            let at = 0;
            places = letters.map((letter, i) => {
                range.setStart(text.firstChild!, at);
                range.setEnd(text.firstChild!, (at += letter.length));
                const b = range.getBoundingClientRect();
                return { x: b.left - own.left, y: b.top - own.top, w: b.width, h: b.height, turn: b.left - own.left + ((i * 37) % 11) * 5 };
            });
            const last = Math.max(...places.map((p) => p.turn));
            let start = 0;
            phase = 'writing';
            const run = (now: number) => {
                start ||= now;
                const t = (now - start) / 1000;
                front = last * Math.min(1, t / 1.2) + 1;
                beat = Math.floor(t * 14);
                if (t < 1.2) request = requestAnimationFrame(run);
                else phase = 'written';
            };
            request = requestAnimationFrame(run);
        };
        if (look !== 'bits' || !motion.on) phase = 'written';
        else document.fonts.load('400 14px "Instrument Sans"').finally(() => { if (!gone) write(); });
        return () => {
            gone = true;
            size.disconnect();
            cancelAnimationFrame(request);
        };
    });
</script>

{#if announcement && !dismissed}
    <div bind:this={bar} class="bar {look}" out:slide={{ duration: motion.on ? 320 : 0 }}>
        {#if look !== 'bits'}<Silk {look} words={end} />{/if}
        <div class="wrap relative flex min-h-11 items-center justify-between gap-4 text-sm">
            <a bind:this={link} href={announcement.href} class="message {phase}" aria-label="{announcement.message} {announcement.cta}">
                <span bind:this={words} class="words">{announcement.message}</span>
                <span class="apply">{announcement.cta}</span>
                {#if phase === 'writing'}
                    {#each places as { x, y, w, h, turn }, i (i)}
                        {#if front > turn - AHEAD && letters[i] !== ' '}
                            <span class="letter" class:bit={front < turn} style="left: {x}px; top: {y}px; width: {w}px; line-height: {h}px">{front < turn ? bit(i) : letters[i]}</span>
                        {/if}
                    {/each}
                {/if}
            </a>
            <button type="button" onclick={() => (dismissed = true)} aria-label="Dismiss announcement" class="close">
                <X size={16} />
            </button>
        </div>
    </div>
{/if}

<style>
    .bar { --words: var(--ink-2); --call: var(--accent); --quiet: var(--ink-3); --plate: var(--raised); position: relative; z-index: 30; overflow: hidden; }
    .deep { --words: #fff; --call: #fff; --quiet: rgb(255 255 255 / .8); --plate: rgb(255 255 255 / .14); background: #185f80; }
    :global(:root[data-theme='dark']) .deep { background: #0a2a39; }
    .deep :focus-visible { outline-color: #fff; outline-offset: 2px; }

    .message { position: relative; padding-block: 10px; color: var(--words); transition: opacity .6s var(--ease); }
    .waiting { opacity: 0; animation: late 0s 3s forwards; } /* there even if no script ever runs */
    @keyframes late { to { opacity: 1; } }
    .writing { transition: none; }
    .writing .words, .writing .apply { opacity: 0; }
    .letter { position: absolute; white-space: pre; }
    .bit { display: flex; justify-content: center; font-family: var(--font-mono); font-size: .75rem; color: var(--call); opacity: .6; }

    .apply { margin-left: 8px; padding-bottom: 2px; color: var(--call); white-space: nowrap; background: linear-gradient(currentcolor, currentcolor) 0 100% / 100% 1px no-repeat; transition: opacity .4s var(--ease); }
    .message:hover .apply { animation: draw .5s var(--ease); }
    @keyframes draw { from { background-size: 0 1px; } }

    .close { display: grid; place-items: center; flex: none; width: 32px; height: 32px; margin-right: -8px; border-radius: 8px; color: var(--quiet); cursor: pointer; transition: background-color .16s var(--ease), color .16s var(--ease); }
    .close:hover { background: var(--plate); color: var(--words); }
    .close :global(svg) { display: block; }
    @media (prefers-reduced-motion: reduce) { .message:hover .apply { animation: none; } }
</style>
