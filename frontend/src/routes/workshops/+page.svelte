<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'

    let { data } = $props()
</script>

<PageHead title="Workshops" figure="pile" />

<Reading>
    <div class="sessions">
        {@html data.html}
    </div>
</Reading>
