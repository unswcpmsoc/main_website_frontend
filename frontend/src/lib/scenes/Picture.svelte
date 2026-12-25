<script lang="ts">
    import { onMount } from 'svelte';
    import { painting, type Values } from './gl';
    import { run, type Frame } from './stage';
    import { motion } from './motion.svelte';
    import { PICTURES, type PictureName } from './shaders';

    interface Props {
        name: PictureName;
        values?: (frame: Frame) => Values;
        still?: number;
        class?: string;
    }

    let { name, values = () => ({}), still = 6, class: className = '' }: Props = $props();

    let canvas: HTMLCanvasElement;
    let stage: ReturnType<typeof run> | undefined;

    onMount(() => {
        stage = run(canvas, painting(canvas, PICTURES[name], (f) => values(f)), {
            area: canvas.parentElement ?? canvas,
            still,
            moving: () => motion.on
        });
        return () => stage?.destroy();
    });

    $effect(() => {
        void motion.on;
        stage?.refresh();
    });
</script>

<canvas bind:this={canvas} aria-hidden="true" class="pointer-events-none absolute inset-0 h-full w-full {className}"></canvas>
