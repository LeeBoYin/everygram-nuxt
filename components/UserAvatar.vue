<template>
    <img
        class="rounded-full align-middle"
        :width="avatarImgSize"
        :height="avatarImgSize"
        :src="user.photoURL"
        alt="User Photo"
    />
</template>

<script setup lang="ts">
const props = defineProps<{
    user: UserInfo;
    avatarSize?: UserAvatarSize;
}>();
const avatarImgSize = computed(() => {
    switch (props.avatarSize) {
        case 'xs':
            return 24;
        case 'sm':
            return 32;
        case 'lg':
            return 48;
        case 'xl':
            return 96;
        case 'md':
        default:
            return 40;
    }
});
</script>
