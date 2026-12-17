<template>
    <slot name="header" />
    <div class="grid grid-cols-12 gap-4 gap-y-8 lg:flex-row-reverse">
        <!-- side -->
        <div class="col-span-12 lg:block lg:col-span-4">
            <div
                class="static lg:sticky z-10"
                style="top: var(--app-header-height)"
            >
                <slot name="side" />
            </div>
        </div>
        <!-- main -->
        <div class="col-span-12 lg:col-span-8 flex flex-col gap-6">
            <slot name="main" />
        </div>
    </div>
</template>
