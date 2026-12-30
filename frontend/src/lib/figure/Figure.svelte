<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import type { FigureName } from './figures'
    import { FigureScene } from './scene'

    let { name, class: extraClass = '' }: { name: FigureName; class?: string } = $props()

    let canvas: HTMLCanvasElement
    let scene: FigureScene | null = $state.raw(null)

    onMount(() => {
        scene = FigureScene.create(canvas, name)
        return () => scene?.destroy()
    })
    $effect(() => {
        const [themeName, moving, figure] = [theme.name, motion.on, name]
        if (!scene) return
        scene.theme = themeName
        scene.moving = moving
        scene.figure = figure
    })
</script>

<canvas bind:this={canvas} class={extraClass} aria-hidden="true"></canvas>

<style>
    canvas { touch-action: pan-y; cursor: grab; }
    canvas:active { cursor: grabbing; }
</style>
