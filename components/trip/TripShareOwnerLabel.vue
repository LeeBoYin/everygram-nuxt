<template>
    <div class="flex items-center gap-2 min-w-0">
        <UserAvatar :user="tripShare.owner" :avatarSize="avatarSize" />
        <i18n-t
            keypath="INFO_CREATED_THIS_TRIP"
            tag="div"
            scope="global"
            class="text-color-lighter"
        >
            <template #name>
                <span class="text-color">{{ name }}</span>
            </template>
        </i18n-t>
    </div>
</template>

<script lang="ts" setup>
const props = defineProps<{
    tripShare: TripShare;
    avatarSize?: UserAvatarSize;
}>();

const { locale } = useI18n();
const name = computed(() => {
    const { displayName } = props.tripShare.owner;
    // Chinese text is set apart from Latin letters and numbers by a space
    return locale.value === 'zh-tw' &&
        /[\p{Script=Latin}\d]$/u.test(displayName)
        ? `${displayName} `
        : displayName;
});
</script>
