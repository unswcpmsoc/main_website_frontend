<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRight'

    const APPLY_URL = 'https://forms.gle/7kfwtajHtwkcbbak8'

    let { data } = $props()
</script>

<svelte:head>
    <title>Weekly Talks Speaker Applications | UNSW CPMSoc</title>
    <meta
        name="description"
        content="CPMSoc is running weekly undergraduate mathematics talks in Term 1 2027. Speaker applications are open to anyone with a piece of maths to share."
    />
</svelte:head>

<PageHead title="Undergraduate Mathematics Weekly Talks" figure="ripple">
    <p>
        Thirty to forty-five minutes of mathematics, every week of term presented to primarily undergraduate audiences. We are looking for speakers now.
    </p>
    <a href={APPLY_URL} target="_blank" rel="noreferrer noopener" class="button mt-8 gap-2">
        Apply to speak
        <ArrowUpRight size={16} />
    </a>
</PageHead>

<Reading>
    <div class="talk">
        {@html data.html}
    </div>

    <div class="mt-10 flex w-full  flex-col items-start justify-between gap-4  sm:flex-row sm:items-center">
        <p class="text-ink">
            Speaker applications — Term 1 2027
        </p>
        <a
            href={APPLY_URL}
            target="_blank"
            rel="noreferrer noopener"
            class="button gap-2 shrink-0"
        >
            Open application form
            <ArrowUpRight size={16} />
        </a>
    </div>
</Reading>
