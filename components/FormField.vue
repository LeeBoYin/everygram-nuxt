<template>
    <div
        :class="[
            'form-field',
            isInline
                ? [
                      'mb-4 lg:mb-2 gap-x-2 items-start grid-cols-[7rem_minmax(0,1fr)]',
                      { grid: !isStacked },
                  ]
                : 'mb-4',
        ]"
    >
        <label
            :class="
                isInline
                    ? [
                          'block text-sm leading-5 text-color-light',
                          isStacked ? 'mb-0.5' : 'pt-0.5 lg:py-2.5',
                      ]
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
    /** For showing values: a small label, on the left */
    isInline?: boolean;
    /** With `isInline`: the label above the value */
    isStacked?: boolean;
}>();
</script>
