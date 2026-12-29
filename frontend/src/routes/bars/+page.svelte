<script lang="ts">
    // Only for choosing: the three versions of the top bar, one below the other. Goes once one is picked.
    import AnnouncementBanner from '$lib/ui/AnnouncementBanner.svelte'
    const looks = [
        { look: 'pale', name: 'Pale cloth' },
        { look: 'bits', name: 'Settling bits' },
        { look: 'deep', name: 'Quiet blue' }
    ] as const
    let again = $state(0)
</script>

<div class="pb-16 pt-12">
    <div class="wrap"><button type="button" class="button small quiet cursor-pointer" onclick={() => again++}>Play again</button></div>
    {#key again}
        {#each looks as { look, name }, i (look)}
            <div class="mt-12">
                <p class="wrap mb-3 flex gap-4 text-ink">{i + 1}. {name} <a class="link" href="/?bar={i + 1}" data-sveltekit-reload>See it on the home page</a></p>
                <AnnouncementBanner {look} />
            </div>
        {/each}
    {/key}
</div>
