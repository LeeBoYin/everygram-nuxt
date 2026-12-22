<template>
    <div class="section-panel flex flex-col bg-surface-card rounded-xl">
        <slot name="header" />
        <div v-if="$slots.default" class="flex flex-col gap-12 p-3 lg:p-4">
            <slot />
        </div>
    </div>
</template>
