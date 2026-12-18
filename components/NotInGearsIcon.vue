<template>
    <UTooltip :text="$t('INFO_NOT_IN_GEARS')" :content="{ side: 'bottom' }">
        <div class="not-in-gears-icon">
            <UIcon
                name="i-material-symbols-light-category-outline-rounded"
                class="size-4"
            />
            <span class="slash"></span>
        </div>
    </UTooltip>
</template>

<style lang="scss">
@import '~/assets/theme/_eg-colors.scss';

.not-in-gears-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1em;
    line-height: 1;
    vertical-align: sub;
    position: relative;
    color: $eg-c-text-lighter;
    cursor: default;

    > .slash {
        position: absolute;
        width: 8%;
        height: 120%;
        right: 0;
        top: 0;
        transform: rotate(45deg) translate(50%, 15%);
        transform-origin: top right;
        background-color: $eg-c-text-lightest;
    }
}
</style>
