<!-- Result of saving a form, shown under its title -->
<template>
    <div
        :role="type === 'error' ? 'alert' : 'status'"
        :class="[
            'form-status flex items-center gap-2 mt-1 mb-1 px-3 py-2 rounded-lg text-sm text-color',
            type === 'error' ? 'bg-error/10' : 'bg-success/12',
        ]"
    >
        <UIcon
            :name="
                type === 'error'
                    ? 'i-material-symbols-light-error-outline-rounded'
                    : 'i-material-symbols-light-check-circle-outline-rounded'
            "
            :class="[
                'size-5 shrink-0',
                type === 'error' ? 'text-danger' : 'text-success',
            ]"
        />
        <span class="min-w-0 truncate"><slot /></span>
    </div>
</template>

<script setup lang="ts">
defineProps<{ type: 'success' | 'error' }>();
</script>

<style scoped>
@keyframes form-status-in {
    from {
        opacity: 0;
        transform: scale(0.96);
    }
}

.form-status {
    animation: form-status-in 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
</style>
