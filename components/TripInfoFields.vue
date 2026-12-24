<!-- Fields to create or edit a trip, in the dialog and the sheet -->
<template>
    <div class="grid grid-cols-12 gap-4">
        <!-- primary data: left column -->
        <div class="col-span-12 lg:col-span-5">
            <TripTitleAndDateFields
                v-model:title="form.title"
                v-model:date-mode="form.dateMode"
                v-model:start-date="form.startDate"
                v-model:end-date="form.endDate"
                :title-errors="vuelidate.title.$errors"
                :title-invalid="vuelidate.title.$error"
                :autofocus="autofocus"
                @submit="$emit('submit')"
            />
        </div>
        <!-- secondary data: right column -->
        <div class="col-span-12 lg:col-span-7">
            <!-- textarea form field for trip description -->
            <FormField
                :label="$t('LABEL_DESCRIPTION')"
                :errors="vuelidate.description.$errors"
            >
                <UTextarea
                    v-model="form.description"
                    class="w-full"
                    :rows="6"
                    autoresize
                    :highlight="vuelidate.description.$error"
                    :color="vuelidate.description.$error ? 'error' : 'primary'"
                    :maxlength="constants.LIMIT.maxTripDescriptionLength"
                />
                <HintInfo
                    :description="$t('INFO_MARKDOWN_SUPPORTED')"
                    size="xs"
                    class="mt-1"
                />
            </FormField>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { Validation } from '@vuelidate/core';

defineProps<{
    form: {
        title: string;
        description: string;
        dateMode?: TripDateMode;
        startDate?: Date;
        endDate?: Date;
    };
    vuelidate: Validation;
    autofocus?: boolean;
}>();
defineEmits<{ submit: [] }>();
</script>
