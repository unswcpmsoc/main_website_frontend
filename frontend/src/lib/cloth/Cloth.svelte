<script lang="ts">
    import { onMount } from 'svelte'
    import { motion } from '$lib/motion.svelte'
    import { theme } from '$lib/theme.svelte'
    import { ClothScene, type Ball, type Stop } from './scene'

    interface Props {
        stops: Stop[]
        balls?: Ball[]
        lift?: number
        class?: string
    }
    let { stops, balls = [], lift = 0, class: name = '' }: Props = $props()

    let canvas: HTMLCanvasElement
    let scene: ClothScene | null = $state.raw(null)

    onMount(() => {
        scene = ClothScene.create(canvas, stops)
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
        const [now, up] = [balls, lift]
        if (!scene) return
        scene.balls = now
        scene.lift = up
        scene.wake()
    })
</script>

<canvas bind:this={canvas} class="pointer-events-none {name}" aria-hidden="true"></canvas>
