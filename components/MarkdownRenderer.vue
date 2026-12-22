<template>
    <div v-html="renderedHtml" class="markdown-content"></div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    content: string;
}>();

// sanitized, safe for `v-html`
const renderedHtml = computed(() => renderMarkdown(props.content));
</script>

<style lang="scss">
.markdown-content {
    font-size: 1rem;
    color: var(--text-color);
    line-height: 2;
    a {
        color: var(--secondary-color);
        text-decoration: underline;
    }
    a:hover {
        opacity: 0.8;
    }
    h1,
    h2,
    h3,
    h4 {
        margin-top: 1.5rem;
        font-weight: 600;
        color: var(--text-color);
        &:first-child {
            margin-top: 0;
        }
    }
    h2 {
        font-size: 1.25rem;
        line-height: 1.75rem;
    }
    h3 {
        font-size: 1.125rem;
        line-height: 1.75rem;
    }
    h4 {
        font-size: 1rem;
        line-height: 1.5rem;
    }
    hr {
        margin: 2.5rem 0;
        border: 0;
        border-top: 1px solid var(--surface-border);
    }
    ul,
    ol {
        padding-left: 1.5rem;
        margin: 0.5rem 0;
    }
    ul {
        list-style-type: disc;
    }
    ol {
        list-style-type: decimal;
    }
    li + li {
        margin-top: 0.25rem;
    }
}
</style>
