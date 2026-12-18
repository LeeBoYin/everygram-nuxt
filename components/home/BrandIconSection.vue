<template>
    <div class="flex flex-col items-center gap-4 px-6 py-20">
        <img src="/image/brand-icon.svg" width="80" alt="Brand Icon" />
        <div class="text-center text-base lg:text-lg leading-relaxed content">
            <slot />
        </div>
    </div>
</template>

<style lang="scss" scoped>
.content {
    max-width: 800px;
}
</style>
