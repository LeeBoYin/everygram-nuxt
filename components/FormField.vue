<template>
    <div
        :class="[
            'form-field',
            isInline
                ? 'mb-2 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-2 items-start'
                : 'mb-4',
        ]"
    >
        <label
            :class="
                isInline
                    ? 'py-2.5 text-sm leading-5 text-color-light'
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
    /** The label on the left instead of on top */
    isInline?: boolean;
}>();
</script>
