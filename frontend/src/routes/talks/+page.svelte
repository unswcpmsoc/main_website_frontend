<script lang="ts">
    import type { Frame } from '$lib/scenes/stage'
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import ArrowUpRight from 'phosphor-svelte/lib/ArrowUpRight'

    const APPLY_URL = 'https://forms.gle/7kfwtajHtwkcbbak8'

    let { data } = $props()

    // the curtain opens when the page does; if nothing may move it is open from the start
    let began = -1
    const values = ({ t, dt }: Frame) => {
        if (began < 0) began = dt === 0 ? t - 9 : t
        return { uOpen: Math.min(1, Math.max(0, (t - began - 0.5) / 3.6)) }
    }
</script>

<svelte:head>
    <title>Weekly Talks Speaker Applications | UNSW CPMSoc</title>
    <meta
        name="description"
        content="CPMSoc is running weekly undergraduate mathematics talks in Term 1 2027. Speaker applications are open to anyone with a piece of maths to share."
    />
</svelte:head>

<PageHead title="Undergraduate Mathematics Weekly Talks" picture="theatre" tall {values} still={6}>
    <p>
        Thirty to forty-five minutes of mathematics, every week of term presented to primarily undergraduate audiences. We are looking for speakers now.
    </p>
    <a href={APPLY_URL} target="_blank" rel="noreferrer noopener" class="key mt-7">
        Apply to speak
        <ArrowUpRight size={16} weight="bold" />
    </a>
</PageHead>

<Reading>
    <div class="max-w-3xl">
        {@html data.html}
    </div>

    <div class="mt-10 flex w-full max-w-3xl flex-col items-start justify-between gap-4 border-t border-black/10 pt-8 sm:flex-row sm:items-center">
        <p class="text-lg font-semibold text-ink/85">
            Speaker applications — Term 1 2027
        </p>
        <a
            href={APPLY_URL}
            target="_blank"
            rel="noreferrer noopener"
            class="key key-ink shrink-0"
        >
            Open application form
            <ArrowUpRight size={16} weight="bold" />
        </a>
    </div>
</Reading>
