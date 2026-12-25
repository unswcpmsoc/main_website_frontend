<script lang="ts">
    import type { Snippet } from 'svelte'
    import Picture from '$lib/scenes/Picture.svelte'
    import type { PictureName } from '$lib/scenes/shaders'
    import type { Values } from '$lib/scenes/gl'
    import type { Frame } from '$lib/scenes/stage'

    interface Props {
        title: string
        picture: PictureName
        values?: (frame: Frame) => Values
        still?: number
        tall?: boolean
        children?: Snippet
        art?: Snippet
    }

    let { title, picture, values, still, tall = false, children, art }: Props = $props()
</script>

<div class="head relative isolate flex w-full items-end overflow-hidden bg-night text-cream" class:tall>
    <Picture name={picture} {values} {still} class="-z-10" />
    {@render art?.()}
    <div class="shade absolute inset-0 -z-[5]"></div>
    <div class="relative w-full px-6 pb-9 pt-28 md:px-14 md:pb-12">
        <h1 class="max-w-[14ch] font-semibold" class:long={title.length > 16}>{title}</h1>
        {#if children}<div class="mt-5 max-w-2xl text-lg leading-relaxed text-cream/90">{@render children()}</div>{/if}
    </div>
</div>

<style>
    .head { min-height: clamp(330px, 52svh, 560px); }
    .tall { min-height: clamp(560px, 78svh, 820px); }
    .shade { background: linear-gradient(8deg, rgb(14 8 25 / .82) 4%, rgb(14 8 25 / .28) 42%, transparent 62%); }
    h1 { font-size: clamp(3rem, 10vw, 9.5rem); line-height: .9; letter-spacing: -.04em; }
    h1.long { font-size: clamp(2.6rem, 6vw, 5.75rem); line-height: .98; max-width: 17ch; }
</style>
