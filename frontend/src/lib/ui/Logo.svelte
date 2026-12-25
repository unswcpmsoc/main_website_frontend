<script lang="ts">
    import dark from '$lib/assets/CPMSoc_Logo_With_Text_Baked.svg'
    import light from '$lib/assets/CPMSoc_Logo_With_Text_Light.svg'
</script>

<img src={dark} alt="CPMSoc, home" width="680" height="220" class="on-light h-12 w-auto" />
<img src={light} alt="CPMSoc, home" width="680" height="220" class="on-dark h-12 w-auto" />

<style>
    :global([data-theme='dark']) .on-light, :global(:root:not([data-theme='dark'])) .on-dark { display: none; }
</style>
