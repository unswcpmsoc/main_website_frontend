<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import type { FigureName } from './figures'
    import { FigureScene } from './scene'

    let { name, glow = 0.7, class: extra = '' }: { name: FigureName; glow?: number; class?: string } = $props()

    let canvas: HTMLCanvasElement
    let scene: FigureScene | null = $state.raw(null)

    onMount(() => {
        scene = FigureScene.create(canvas, name, glow)
        return () => scene?.destroy()
    })
    $effect(() => {
        const [day, on, figure] = [theme.name, motion.on, name]
        if (!scene) return
        scene.theme = day
        scene.moving = on
        scene.figure = figure
    })
</script>

<canvas bind:this={canvas} class={extra} aria-hidden="true"></canvas>

<style>
    canvas { touch-action: pan-y; cursor: grab; }
    canvas:active { cursor: grabbing; }
</style>
