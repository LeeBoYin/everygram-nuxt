<!-- z-60: always above other panels and dialogs, whichever was mounted first -->
<template>
    <UModal
        :open="isOpen"
        :title="options?.header"
        :dismissible="!isAccepting"
        :ui="{ overlay: 'z-60', content: 'z-60 sm:max-w-md' }"
        @update:open="
            (value: boolean) => !value && !isAccepting && handleReject()
        "
    >
        <template #body>
            <div class="flex items-start gap-3">
                <UIcon
                    v-if="options?.icon"
                    :name="options.icon"
                    class="size-6 mt-0.5 shrink-0 text-color-light"
                />
                <p class="text-base text-color leading-relaxed">
                    {{ options?.message }}
                </p>
            </div>
        </template>
        <template #footer>
            <div class="flex justify-end gap-2.5 w-full">
                <UButton
                    v-if="!options?.hideReject"
                    color="neutral"
                    variant="ghost"
                    :disabled="isAccepting"
                    :label="options?.rejectLabel || $t('ACTION_CANCEL')"
                    @click="handleReject"
                />
                <UButton
                    :color="options?.acceptColor || 'secondary'"
                    :variant="options?.acceptVariant || 'solid'"
                    :loading="isAccepting"
                    :label="options?.acceptLabel || $t('ACTION_CONFIRM')"
                    @click="handleAccept"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
const { isOpen, options, isAccepting, handleAccept, handleReject } =
    useConfirmDialog();
</script>
