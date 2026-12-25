<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
</script>

<PageHead title="Contact" picture="hole" values={({ w, h, px }) => ({ uAt: [w / h > 1 ? 0.74 : 0.6, 0.55], uRing: [Math.min(h / px * 0.36, w / px * 0.3), Math.min(h / px * 0.27, w / px * 0.24)] })} />

<Reading>

    <p class="text-xl leading-relaxed">
        The best ways to contact us are the following.
    </p>

    <ul class="list-disc list-outside pl-5 text-xl leading-relaxed ml-5 mb-5">
        <li>Email us at <a href="https://outlook.office.com/mail/deeplink/compose?mailtouri=mailto%3Acpmsoc%40unswcpmsoc.com" target="_blank" rel="noreferrer" class="text-link hover:underline">cpmsoc@unswcpmsoc.com</a>.</li>
        <li>Send a message on our <a href="https://discord.com/invite/9uxgxHY3pP" target="_blank" rel="noreferrer" class="text-link hover:underline">Discord server</a>.</li>
        <li>Message our <a href="https://www.facebook.com/CPMSoc" target="_blank" rel="noreferrer" class="text-link hover:underline">Facebook page</a>.</li>
    </ul>

    <h1 class="text-5xl font-bold text-head">
        Socials
    </h1>

    <p class="text-xl leading-relaxed mb-2">
        Here are some other places you can find us.
    </p>

    <ul class="list-disc list-outside pl-5 text-xl leading-relaxed ml-5 mb-5">
        <li><a href="https://www.instagram.com/cpmsoc_unsw/" target="_blank" rel="noreferrer" class="text-link hover:underline">Instagram</a></li>
        <li><a href="https://campus.hellorubric.com/?s=12497" target="_blank" rel="noreferrer" class="text-link hover:underline">Rubric</a></li>
        <li><a href="https://www.linkedin.com/company/cpmsoc/" target="_blank" rel="noreferrer" class="text-link hover:underline">LinkedIn</a></li>
        <li><a href="https://www.facebook.com/groups/cpmsoc" target="_blank" rel="noreferrer" class="text-link hover:underline">Facebook group</a></li>
    </ul>

</Reading>
