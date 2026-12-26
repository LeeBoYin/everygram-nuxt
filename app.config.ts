const sharedFieldOutline =
    'text-color bg-surface-card ring-1 ring-inset ring-surface-border hover:ring-surface-border-strong';
const sharedFieldFocus =
    'outline-primary/12 focus-visible:outline-3 focus-visible:ring-1 focus-visible:ring-primary';

export default defineAppConfig({
    ui: {
        colors: {
            primary: 'eg-brown',
            secondary: 'eg-blue',
            neutral: 'eg-gray',
        },
        icons: {
            arrowLeft: 'i-material-symbols-light-arrow-back-rounded',
            arrowRight: 'i-material-symbols-light-arrow-forward-rounded',
            check: 'i-material-symbols-light-check-rounded',
            chevronDoubleLeft:
                'i-material-symbols-light-keyboard-double-arrow-left-rounded',
            chevronDoubleRight:
                'i-material-symbols-light-keyboard-double-arrow-right-rounded',
            chevronDown: 'i-material-symbols-light-keyboard-arrow-down-rounded',
            chevronLeft: 'i-material-symbols-light-chevron-left-rounded',
            chevronRight: 'i-material-symbols-light-chevron-right-rounded',
            chevronUp: 'i-material-symbols-light-keyboard-arrow-up-rounded',
            close: 'i-material-symbols-light-close-rounded',
            ellipsis: 'i-material-symbols-light-more-horiz',
            minus: 'i-material-symbols-light-remove-rounded',
            plus: 'i-material-symbols-light-add-rounded',
            search: 'i-material-symbols-light-search-rounded',
        },
        button: {
            slots: {
                base: 'rounded-lg font-normal inline-flex items-center cursor-pointer disabled:cursor-not-allowed aria-disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:opacity-55 transition-colors',
            },
            variants: {
                size: {
                    sm: {
                        base: 'h-9 px-3 text-sm leading-5 gap-1.5',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                    md: {
                        base: 'h-10 px-3.5 text-base leading-6 gap-2',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                    lg: {
                        base: 'h-11 px-4 text-base leading-6 gap-2',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                    xl: {
                        base: 'h-12 px-6 text-lg leading-7 gap-2.5',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: 'solid',
                    class: 'dark:bg-[#c4b299] dark:text-[#141210] dark:hover:bg-[#d1c1ab] dark:active:bg-[#d1c1ab] dark:disabled:bg-[#c4b299] dark:aria-disabled:bg-[#c4b299]',
                },
                {
                    color: 'secondary',
                    variant: 'solid',
                    class: 'dark:bg-[#9eb2c9] dark:text-[#141210] dark:hover:bg-[#afc1d6] dark:active:bg-[#afc1d6] dark:disabled:bg-[#9eb2c9] dark:aria-disabled:bg-[#9eb2c9]',
                },
                {
                    color: 'neutral',
                    variant: 'outline',
                    class: 'ring ring-inset ring-surface-border text-color bg-surface-card hover:bg-surface-hover hover:ring-surface-border-strong disabled:bg-surface-card aria-disabled:bg-surface-card disabled:hover:bg-surface-card disabled:hover:ring-surface-border',
                },
                {
                    color: 'neutral',
                    variant: 'ghost',
                    class: 'text-color-light hover:text-color hover:bg-eg-brown-200/60 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle disabled:bg-transparent aria-disabled:bg-transparent disabled:hover:bg-transparent disabled:hover:text-color-light aria-disabled:hover:text-color-light',
                },
                {
                    color: 'primary',
                    variant: 'ghost',
                    class: 'text-eg-brown-600 dark:text-[#c4b299] hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-[#c4b299]/14 dark:active:bg-[#c4b299]/20 disabled:bg-transparent aria-disabled:bg-transparent disabled:hover:bg-transparent disabled:hover:text-eg-brown-600 dark:disabled:hover:text-[#c4b299]',
                },
                {
                    color: 'secondary',
                    variant: 'ghost',
                    class: 'text-eg-blue-600 dark:text-[#9eb2c9] hover:bg-eg-blue-100 active:bg-eg-blue-200/70 dark:hover:bg-[#9eb2c9]/14 dark:active:bg-[#9eb2c9]/20 disabled:bg-transparent aria-disabled:bg-transparent disabled:hover:bg-transparent disabled:hover:text-eg-blue-600 dark:disabled:hover:text-[#9eb2c9]',
                },
                {
                    color: 'error',
                    variant: 'soft',
                    class: 'bg-[#fdf4f3] text-[#a8524d] hover:bg-[#fae8e6] disabled:bg-[#fdf4f3] aria-disabled:bg-[#fdf4f3] disabled:hover:bg-[#fdf4f3] dark:bg-[#e5928c]/15 dark:text-[#e5928c] dark:hover:bg-[#e5928c]/22 dark:disabled:bg-[#e5928c]/15 dark:aria-disabled:bg-[#e5928c]/15',
                },
                {
                    color: 'error',
                    variant: 'ghost',
                    class: 'text-[#a8524d] hover:bg-[#fdf4f3] dark:text-[#e5928c] dark:hover:bg-[#e5928c]/15 disabled:bg-transparent aria-disabled:bg-transparent disabled:hover:bg-transparent',
                },
                {
                    size: 'sm',
                    square: true,
                    class: 'w-9 justify-center p-0',
                },
                {
                    size: 'md',
                    square: true,
                    class: 'w-10 justify-center p-0',
                },
                {
                    size: 'lg',
                    square: true,
                    class: 'w-11 justify-center p-0',
                },
                {
                    size: 'xl',
                    square: true,
                    class: 'w-12 justify-center p-0',
                },
                {
                    color: 'error',
                    variant: 'solid',
                    class: 'bg-[#a8524d] text-white hover:bg-[#934540] dark:bg-[#e5928c] dark:text-[#141210] dark:hover:bg-[#eda6a1]',
                },
                {
                    size: 'md',
                    square: true,
                    class: 'p-0 size-10 justify-center',
                },
                {
                    size: 'lg',
                    square: true,
                    class: 'p-0 size-11 justify-center',
                },
            ],
            defaultVariants: {
                size: 'lg',
            },
        },
        input: {
            slots: {
                base: 'w-full rounded-lg border-0 appearance-none placeholder:text-color-lighter disabled:cursor-not-allowed disabled:opacity-75 transition-colors',
                leadingIcon: 'shrink-0 text-color-lighter',
                trailingIcon: 'shrink-0 text-color-lighter',
            },
            variants: {
                variant: {
                    outline: sharedFieldOutline,
                },
                size: {
                    md: {
                        base: 'h-10 px-3.5 text-base leading-6 gap-2',
                        leading: 'ps-3.5',
                        trailing: 'pe-3.5',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                    lg: {
                        base: 'h-11 px-3.5 text-base leading-6 gap-2',
                        leading: 'ps-3.5',
                        trailing: 'pe-3.5',
                        leadingIcon: 'size-6',
                        trailingIcon: 'size-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: ['outline', 'subtle'],
                    class: sharedFieldFocus,
                },
                {
                    fixed: false,
                    size: 'md',
                    class: 'md:text-base',
                },
                {
                    fixed: false,
                    size: 'lg',
                    class: 'md:text-base',
                },
            ],
        },
        select: {
            slots: {
                base: 'rounded-lg border-0 placeholder:text-color-lighter cursor-pointer transition-colors',
                content:
                    'max-h-[min(30rem,var(--reka-select-content-available-height,30rem))] min-w-(--reka-select-trigger-width) w-auto bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border overflow-hidden origin-(--reka-select-content-transform-origin) pointer-events-auto data-[state=closed]:pointer-events-none! flex flex-col',
                group: 'p-1.5 isolate',
                item: 'group relative w-full flex items-center select-none outline-none cursor-pointer before:absolute before:z-[-1] before:inset-px before:rounded-lg data-disabled:cursor-not-allowed data-disabled:opacity-75 text-color data-highlighted:not-data-disabled:text-color data-highlighted:not-data-disabled:before:bg-eg-brown-200/55 hover:before:bg-eg-brown-200/55 dark:data-highlighted:not-data-disabled:before:bg-surface-hover dark:hover:before:bg-surface-hover transition-colors before:transition-colors',
                itemLeadingIcon:
                    'shrink-0 text-color-lighter group-data-highlighted:not-group-data-disabled:text-color-light transition-colors',
                itemTrailingIcon:
                    'shrink-0 text-eg-brown-600 dark:text-[#c4b299]',
            },
            variants: {
                variant: {
                    outline: sharedFieldOutline,
                },
                size: {
                    md: {
                        base: 'h-10 px-3.5 text-base leading-6 gap-2',
                        item: 'px-3 py-2.5 text-base gap-2.5',
                        itemLeadingIcon: 'size-6',
                        itemTrailingIcon: 'size-6',
                    },
                    lg: {
                        base: 'h-11 px-3.5 text-base leading-6 gap-2',
                        item: 'px-3 py-2.5 text-base gap-2.5',
                        itemLeadingIcon: 'size-6',
                        itemTrailingIcon: 'size-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: ['outline', 'subtle'],
                    class: sharedFieldFocus,
                },
                {
                    fixed: false,
                    size: 'md',
                    class: 'md:text-base',
                },
                {
                    fixed: false,
                    size: 'lg',
                    class: 'md:text-base',
                },
            ],
        },
        dropdownMenu: {
            slots: {
                content:
                    'min-w-44 max-h-(--reka-dropdown-menu-content-available-height) bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border overflow-hidden data-[state=open]:animate-[scale-in_100ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_100ms_var(--ease-out)] origin-(--reka-dropdown-menu-content-transform-origin) flex flex-col',
                group: 'p-1.5 isolate flex flex-col gap-0.5',
                item: 'group relative w-full flex items-center select-none outline-none cursor-pointer before:absolute before:z-[-1] before:inset-px before:rounded-lg data-disabled:cursor-not-allowed data-disabled:opacity-75',
                itemLeadingIcon: 'shrink-0',
            },
            variants: {
                active: {
                    false: {
                        item: 'text-color data-highlighted:text-color data-[state=open]:text-color data-highlighted:before:bg-eg-brown-200/55 hover:before:bg-eg-brown-200/55 data-[state=open]:before:bg-eg-brown-200/55 dark:data-highlighted:before:bg-surface-hover dark:hover:before:bg-surface-hover dark:data-[state=open]:before:bg-surface-hover transition-colors before:transition-colors',
                        itemLeadingIcon:
                            'text-color-lighter group-data-highlighted:text-color-light group-data-[state=open]:text-color-light transition-colors',
                    },
                },
                size: {
                    md: {
                        item: 'px-3 py-2.5 text-base gap-3',
                        itemLeadingIcon: 'size-6',
                        itemTrailingIcon: 'size-6',
                    },
                    lg: {
                        item: 'px-3.5 py-2.5 text-base gap-3',
                        itemLeadingIcon: 'size-6',
                        itemTrailingIcon: 'size-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'error',
                    class: {
                        item: 'text-[#a8524d] data-highlighted:text-[#a8524d] data-highlighted:before:bg-[#fdf4f3] hover:before:bg-[#fdf4f3] dark:text-[#e5928c] dark:data-highlighted:text-[#e5928c] dark:data-highlighted:before:bg-[#e5928c]/15 dark:hover:before:bg-[#e5928c]/15',
                        itemLeadingIcon:
                            'text-[#a8524d]/80 group-data-highlighted:text-[#a8524d] dark:text-[#e5928c]/80 dark:group-data-highlighted:text-[#e5928c]',
                    },
                },
            ],
        },
        modal: {
            slots: {
                // no lines between header, body and footer
                content: 'bg-surface-overlay divide-y-0',
                header: 'relative flex items-start gap-2 p-5 pb-2 sm:px-6',
                title: 'text-xl font-semibold text-color leading-7 pr-10',
                description: 'mt-1 text-sm text-color-light',
                close: 'absolute top-3.5 end-4',
                // the top padding keeps the focus ring of the first field inside
                // without a footer the body ends the dialog, so it has more room
                body: 'pt-1 pb-2 last:pb-6 sm:pt-1 sm:pb-2 sm:last:pb-6',
                footer: 'flex items-center justify-end gap-2.5 p-4 pb-6 sm:px-6',
            },
            variants: {
                overlay: {
                    true: {
                        overlay: 'bg-black/45 dark:bg-black/65',
                    },
                },
                fullscreen: {
                    false: {
                        content:
                            'w-[calc(100vw-2rem)] max-w-lg rounded-xl shadow-lg ring-1 ring-surface-border',
                    },
                },
            },
        },
        drawer: {
            slots: {
                overlay: 'fixed inset-0 bg-black/45 dark:bg-black/65',
            },
        },
        slideover: {
            slots: {
                overlay: 'fixed inset-0 bg-transparent',
                content:
                    'fixed bg-surface-overlay divide-y divide-surface-border sm:ring-1 ring-surface-border sm:shadow-xl flex flex-col focus:outline-none',
            },
            variants: {
                side: {
                    right: {
                        content: 'sm:max-w-xl',
                    },
                    left: {
                        content: 'sm:max-w-xl',
                    },
                },
            },
        },
        popover: {
            slots: {
                content:
                    'bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border overflow-hidden data-[state=open]:animate-[scale-in_100ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_100ms_var(--ease-out)] origin-(--reka-popover-content-transform-origin) focus:outline-none pointer-events-auto',
            },
        },
        toast: {
            slots: {
                root: 'relative group overflow-hidden bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border p-4 flex gap-2.5',
                title: 'text-sm font-medium text-color',
                description: 'text-sm text-color-light',
                icon: 'shrink-0 size-6',
            },
        },
        checkbox: {
            slots: {
                root: 'relative flex items-center',
                container: 'flex items-center justify-center',
                base: 'cursor-pointer ring-surface-border-strong',
                label: 'cursor-pointer text-base leading-none text-color',
            },
        },
        inputMenu: {
            slots: {
                base: 'w-full rounded-lg border-0 appearance-none placeholder:text-color-lighter disabled:cursor-not-allowed disabled:opacity-75 transition-colors',
                content:
                    'max-h-[min(32rem,var(--reka-combobox-content-available-height,32rem))] min-w-(--reka-combobox-trigger-width) w-auto bg-surface-overlay shadow-lg rounded-xl ring-1 ring-surface-border overflow-hidden data-[state=open]:animate-[scale-in_100ms_var(--ease-out)] data-[state=closed]:animate-[scale-out_100ms_var(--ease-out)] origin-(--reka-combobox-content-transform-origin) pointer-events-auto flex flex-col',
                group: 'p-1.5 isolate flex flex-col gap-0.5',
                item: 'group relative w-full flex items-center select-none outline-none cursor-pointer before:absolute before:z-[-1] before:inset-px before:rounded-lg data-disabled:cursor-not-allowed data-disabled:opacity-60 text-color data-highlighted:not-data-disabled:text-color data-highlighted:not-data-disabled:before:bg-eg-brown-200/55 hover:before:bg-eg-brown-200/55 dark:data-highlighted:not-data-disabled:before:bg-surface-hover dark:hover:before:bg-surface-hover transition-colors before:transition-colors',
                itemLeadingIcon:
                    'shrink-0 text-color-lighter group-data-highlighted:not-group-data-disabled:text-color-light transition-colors',
            },
            variants: {
                variant: {
                    outline: sharedFieldOutline,
                },
                size: {
                    md: {
                        base: 'h-10 px-3.5 text-base leading-6 gap-2',
                        item: 'px-3 py-2.5 text-base gap-3',
                        itemLeadingIcon: 'size-6',
                    },
                    lg: {
                        base: 'h-11 px-3.5 text-base leading-6 gap-2',
                        item: 'px-3 py-2.5 text-base gap-3',
                        itemLeadingIcon: 'size-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: ['outline', 'subtle'],
                    class: sharedFieldFocus,
                },
                {
                    fixed: false,
                    size: 'md',
                    class: 'md:text-base',
                },
                {
                    fixed: false,
                    size: 'lg',
                    class: 'md:text-base',
                },
            ],
        },
        textarea: {
            slots: {
                base: 'w-full rounded-lg border-0 appearance-none placeholder:text-color-lighter transition-colors',
            },
            variants: {
                variant: {
                    outline: sharedFieldOutline,
                },
                size: {
                    md: {
                        base: 'px-3.5 py-2 text-base leading-6',
                    },
                    lg: {
                        base: 'px-3.5 py-2.5 text-base leading-6',
                    },
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: ['outline', 'subtle'],
                    class: sharedFieldFocus,
                },
                {
                    fixed: false,
                    size: 'md',
                    class: 'md:text-base',
                },
                {
                    fixed: false,
                    size: 'lg',
                    class: 'md:text-base',
                },
            ],
        },
        inputNumber: {
            slots: {
                base: 'w-full rounded-lg border-0 placeholder:text-color-lighter tabular-nums transition-colors',
            },
            variants: {
                variant: {
                    outline: sharedFieldOutline,
                },
                size: {
                    md: 'h-10 text-base leading-6',
                    lg: 'h-11 text-base leading-6',
                },
            },
            compoundVariants: [
                {
                    color: 'primary',
                    variant: ['outline', 'subtle'],
                    class: sharedFieldFocus,
                },
                {
                    fixed: false,
                    size: 'md',
                    class: 'md:text-base',
                },
                {
                    fixed: false,
                    size: 'lg',
                    class: 'md:text-base',
                },
            ],
        },
    },
});
