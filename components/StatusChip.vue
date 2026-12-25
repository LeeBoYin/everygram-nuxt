<!-- A capsule at the top of the screen or a panel, for a short status -->
<template>
    <!-- in the body: a full screen panel or a dialog would cover it -->
    <ClientOnly>
        <Teleport to="body" :disabled="inPanel">
            <Transition name="status-chip">
                <div
                    v-if="open"
                    role="status"
                    aria-live="polite"
                    class="status-chip left-1/2 -translate-x-1/2 z-[1300] w-max max-w-[calc(100%-2rem)] pointer-events-none"
                    :class="
                        inPanel
                            ? 'absolute top-3'
                            : // on desktop below the header of the app
                              'fixed top-3 lg:top-[calc(var(--app-header-height)+0.75rem)]'
                    "
                >
                    <div
                        :class="
                            size === 'lg'
                                ? 'gap-2.5 px-5 py-3 text-base'
                                : 'gap-2 px-4 py-2 text-sm'
                        "
                        class="flex items-center rounded-full bg-surface-900 text-surface-0 dark:bg-surface-card dark:text-color border border-surface-border shadow-lg"
                    >
                        <UIcon
                            :name="icon"
                            :class="[
                                size === 'lg' ? 'size-6' : 'size-4',
                                'shrink-0',
                                iconClass,
                            ]"
                        />
                        <span class="min-w-0 line-clamp-2 wrap-anywhere">
                            <slot />
                        </span>
                        <!-- keeps the focus where it is -->
                        <button
                            v-if="actionLabel"
                            type="button"
                            class="shrink-0 whitespace-nowrap -my-2 -mr-2 px-2 py-2 rounded-full font-semibold underline underline-offset-4 cursor-pointer pointer-events-auto outline-none focus-visible:ring-2 focus-visible:ring-current hover:opacity-80"
                            @mousedown.prevent
                            @click="$emit('action')"
                        >
                            {{ actionLabel }}
                        </button>
                    </div>
                </div>
            </Transition>
        </Teleport>
    </ClientOnly>
</template>

<script setup lang="ts">
defineProps<{
    open: boolean;
    icon: string;
    iconClass?: string;
    size?: 'md' | 'lg';
    /** Centered in the panel around it, and moves along with it */
    inPanel?: boolean;
    /** Shows a button, e.g. to undo */
    actionLabel?: string;
}>();

defineEmits<{ action: [] }>();
</script>

<style scoped>
.status-chip-enter-active,
.status-chip-leave-active {
    transition:
        opacity 180ms ease,
        transform 180ms ease,
        translate 180ms ease;
}
.status-chip-enter-from,
.status-chip-leave-to {
    opacity: 0;
    translate: -50% -8px;
}
</style>
