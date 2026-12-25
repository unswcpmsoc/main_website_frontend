<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import { ClothScene, type Ball, type Pose } from './scene'

    interface Props {
        pose: Pose
        /** the element the picture fills; the canvas may be larger, to give the light room */
        at: () => HTMLElement | undefined
        glow?: number
        balls?: Ball[]
        hills?: number[]
        class?: string
    }
    let { pose, at, glow = 1, balls = [], hills, class: name = '' }: Props = $props()

    let canvas: HTMLCanvasElement
    let scene: ClothScene | null = $state.raw(null)

    onMount(() => {
        scene = ClothScene.create(canvas, pose, at, glow)
        return () => scene?.destroy()
    })
    $effect(() => {
        const day = theme.name
        if (scene) scene.theme = day
    })
    $effect(() => {
        const on = motion.on
        if (scene) scene.moving = on
    })
    $effect(() => {
        const [now, up] = [balls, hills]
        if (!scene) return
        scene.balls = now
        if (up) scene.hills = up
        scene.wake()
    })
</script>

<canvas bind:this={canvas} class="pointer-events-none {name}" aria-hidden="true"></canvas>
