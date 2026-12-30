<script lang="ts">
    // The colour of a blog post's topic: red for mathematics, blue for computer science.
    let { topic, class: extraClass = 'w-8' }: { topic: string; class?: string } = $props()
</script>

<span class="bar {extraClass}" class:maths={topic === 'Mathematics'} class:code={topic === 'Computer Science'} aria-hidden="true"></span>

<style>
    .bar { display: inline-block; flex: none; height: 4px; background: var(--ink-3); }
    .maths { background: #e5484d; }
    .code { background: #2b7fd4; }
    :global(:root[data-theme='dark']) .maths { background: #f0686b; }
    :global(:root[data-theme='dark']) .code { background: #559fe8; }
</style>
