<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import type { FigureName } from './figures'
    import { FigureScene } from './scene'

    // `word` is what the figure unwinds into while `writes` is on
    let { name, word = '', writes = false, class: extra = '' }: { name: FigureName; word?: string; writes?: boolean; class?: string } = $props()

    let canvas: HTMLCanvasElement
    let scene: FigureScene | null = $state.raw(null)

    onMount(() => {
        scene = FigureScene.create(canvas, name, word)
        return () => scene?.destroy()
    })
    $effect(() => {
        const [day, on, figure] = [theme.name, motion.on, name]
        if (!scene) return
        scene.theme = day
        scene.moving = on
        scene.figure = figure
    })
    $effect(() => {
        const on = writes
        if (scene) scene.writes = on
    })
</script>

<canvas bind:this={canvas} class={extra} aria-hidden="true"></canvas>

<style>
    canvas { touch-action: pan-y; cursor: grab; }
    canvas:active { cursor: grabbing; }
</style>
