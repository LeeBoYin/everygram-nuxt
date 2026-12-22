<template>
    <slot name="header" />
    <div class="grid grid-cols-12 gap-4 lg:gap-y-8">
        <!-- side -->
        <div class="col-span-12 lg:block lg:col-span-4 lg:order-2">
            <div
                class="static lg:sticky z-10"
                style="top: var(--app-header-height)"
            >
                <slot name="side" />
            </div>
        </div>
        <!-- main -->
        <div class="col-span-12 lg:col-span-8 lg:order-1 flex flex-col gap-6">
            <slot name="main" />
        </div>
    </div>
</template>
