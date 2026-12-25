<script lang="ts">
    import { onMount } from 'svelte';
    import { run, type Draw } from './stage';
    import { motion } from './motion.svelte';

    interface Props {
        make: (canvas: HTMLCanvasElement) => () => Draw | null;
        still?: number;
        sharp?: number;
        area?: HTMLElement;
        class?: string;
        label?: string;
    }

    let { make, still = 6, sharp = 2, area, class: className = '', label }: Props = $props();

    let canvas: HTMLCanvasElement;
    let stage: ReturnType<typeof run> | undefined;

    onMount(() => {
        stage = run(canvas, make(canvas), { area, still, sharp, moving: () => motion.on });
        return () => stage?.destroy();
    });

    $effect(() => {
        void motion.on;
        stage?.refresh();
    });
</script>

<canvas bind:this={canvas} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} class={className}></canvas>
