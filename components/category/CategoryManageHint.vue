<!-- Where to manage the categories, at the end of a list to pick one from -->
<template>
    <i18n-t
        keypath="INFO_MANAGE_CATEGORIES_HINT"
        tag="div"
        scope="global"
        class="px-3 py-2 text-sm text-color-light"
    >
        <template #link>
            <NuxtLink
                to="/gear-categories"
                class="text-primary underline underline-offset-2"
                @click="$emit('leave')"
                >{{ $t('PAGE_GEAR_CATEGORIES') }}</NuxtLink
            >
        </template>
    </i18n-t>
</template>

<script setup lang="ts">
defineEmits<{ leave: [] }>();
</script>
