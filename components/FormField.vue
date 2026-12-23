<template>
    <div
        :class="[
            'form-field',
            isInline
                ? 'mb-4 lg:mb-2 lg:grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2 items-start'
                : 'mb-4',
        ]"
    >
        <label
            :class="
                isInline
                    ? 'block mb-0.5 lg:mb-0 lg:py-2.5 text-sm leading-5 text-color-light'
                    : 'inline-block mb-2'
            "
        >
            {{ label }}
            <span v-if="required" class="text-danger">*</span>
        </label>
        <div :class="isInline ? 'min-w-0' : 'contents'">
            <slot />
            <small
                v-for="error in errors"
                :key="error.$uid"
                class="block text-danger"
                >{{ error.$message }}</small
            >
        </div>
    </div>
</template>

<script setup lang="ts">
import type { ErrorObject } from '@vuelidate/core';

const props = defineProps<{
    label: string;
    required?: boolean;
    errors?: ErrorObject[];
    /** For showing values: a small label, on the left on desktop */
    isInline?: boolean;
}>();
</script>
