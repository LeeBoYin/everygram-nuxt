<template>
    <div class="flex flex-row flex-wrap gap-1.5 justify-end">
        <UTooltip
            v-for="(action, index) in props.actions"
            :key="index"
            :text="action.label"
            :disabled="type !== 'icon'"
            :content="{ side: 'top' }"
        >
            <UButton
                :color="buttonColor"
                :variant="buttonVariant"
                :size="size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'md'"
                :label="type === 'text' ? action.label : undefined"
                :icon="action.icon"
                :aria-label="action.label"
                :square="type === 'icon'"
                @click="action.onClick"
            />
        </UTooltip>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    actions: {
        icon?: string;
        label: string;
        onClick: () => void;
    }[];
    type: 'icon' | 'text';
    text?: boolean;
    outlined?: boolean;
    raised?: boolean;
    severity?: string;
    size?: 'small' | 'medium' | 'large';
}>();

const buttonColor = computed(() => {
    if (props.severity === 'secondary') return 'secondary';
    if (props.severity === 'danger') return 'error';
    if (props.severity === 'contrast') return 'neutral';
    return 'neutral';
});

const buttonVariant = computed(() => {
    if (props.text) return 'ghost';
    if (props.outlined) return 'outline';
    return 'solid';
});
</script>
