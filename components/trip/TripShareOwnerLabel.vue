<template>
    <div class="flex items-center gap-2 min-w-0">
        <UserAvatar :user="tripShare.owner" :avatarSize="avatarSize" />
        <div v-if="isSelf" class="text-color">
            {{ $t('INFO_YOUR_TRIP_GEAR_LIST') }}
        </div>
        <i18n-t
            v-else
            keypath="INFO_CREATED_THIS_TRIP"
            tag="div"
            scope="global"
            class="text-color-lighter"
        >
            <template #name>
                <span class="text-color">{{
                    tripShare.owner.displayName
                }}</span>
            </template>
        </i18n-t>
    </div>
</template>

<script lang="ts" setup>
defineProps<{
    tripShare: TripShare;
    avatarSize?: UserAvatarSize;
    /** The viewer is the trip owner. */
    isSelf?: boolean;
}>();
</script>
