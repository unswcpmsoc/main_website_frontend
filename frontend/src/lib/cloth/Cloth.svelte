<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import { ClothScene, type Pose } from './scene'

    interface Props {
        pose: Pose
        /** the element the picture fills; the canvas may be larger, to give the light room */
        area: () => HTMLElement | undefined
        glow?: number
        hills?: number[]
        class?: string
    }
    let { pose, area, glow = 1, hills, class: extraClass = '' }: Props = $props()

    let canvas: HTMLCanvasElement
    let scene: ClothScene | null = $state.raw(null)

    onMount(() => {
        scene = ClothScene.create(canvas, pose, area, glow)
        return () => scene?.destroy()
    })
    $effect(() => {
        const name = theme.name
        if (scene) scene.theme = name
    })
    $effect(() => {
        const on = motion.on
        if (scene) scene.moving = on
    })
    $effect(() => {
        if (!scene || !hills) return
        scene.hills = hills
        scene.wake()
    })
</script>

<canvas bind:this={canvas} class="pointer-events-none {extraClass}" aria-hidden="true"></canvas>
