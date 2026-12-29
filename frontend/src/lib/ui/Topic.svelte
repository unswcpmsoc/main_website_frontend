<script lang="ts">
    // The topic of a blog post, written in its colour: red for mathematics, blue for computer science.
    let { name }: { name: string } = $props()
</script>

<span class="topic" data-topic={name}>{name}</span>

<style>
    .topic { font-weight: 500; color: var(--topic, var(--ink-2)); }
</style>
