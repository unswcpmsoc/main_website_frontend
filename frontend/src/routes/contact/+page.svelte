<script lang="ts">
    import PageHead from '$lib/ui/PageHead.svelte'
    import Reading from '$lib/ui/Reading.svelte'
    import CPMSocGroupPhoto from '$lib/assets/events/CPMSocGroupPhotoSmall.webp'
</script>

<PageHead title="Contact" figure="mobius" />

<Reading wide>
    <!-- the photo stands beside the words where there is room, and below them on a phone -->
    <div class="grid items-start gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
            <p>
                The best ways to contact us are the following.
            </p>

            <ul>
                <li>Email us at <a href="https://outlook.office.com/mail/deeplink/compose?mailtouri=mailto%3Acpmsoc%40unswcpmsoc.com" target="_blank" rel="noreferrer">cpmsoc@unswcpmsoc.com</a>.</li>
                <li>Send a message on our <a href="https://discord.com/invite/9uxgxHY3pP" target="_blank" rel="noreferrer">Discord server</a>.</li>
                <li>Message our <a href="https://www.facebook.com/CPMSoc" target="_blank" rel="noreferrer">Facebook page</a>.</li>
            </ul>

            <h2>
                Socials
            </h2>

            <p>
                Here are some other places you can find us.
            </p>

            <ul>
                <li><a href="https://www.instagram.com/cpmsoc_unsw/" target="_blank" rel="noreferrer">Instagram</a></li>
                <li><a href="https://campus.hellorubric.com/?s=12497" target="_blank" rel="noreferrer">Rubric</a></li>
                <li><a href="https://www.linkedin.com/company/cpmsoc/" target="_blank" rel="noreferrer">LinkedIn</a></li>
                <li><a href="https://www.facebook.com/groups/cpmsoc" target="_blank" rel="noreferrer">Facebook group</a></li>
            </ul>
        </div>
        <img src={CPMSocGroupPhoto} alt="CPMSoc members on a lawn with the society banner" width="3996" height="2265" class="h-auto w-full" />
    </div>
</Reading>
