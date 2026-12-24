export interface ConfirmDialogOptions {
    header: string;
    message: string;
    icon?: string;
    acceptLabel?: string;
    rejectLabel?: string;
    /** Only informs: there is nothing to choose */
    hideReject?: boolean;
    acceptColor?:
        | 'primary'
        | 'secondary'
        | 'success'
        | 'info'
        | 'warning'
        | 'error'
        | 'neutral';
    acceptVariant?: 'solid' | 'outline' | 'soft' | 'subtle' | 'ghost' | 'link';
    accept?: () => unknown | Promise<unknown>;
    reject?: () => unknown | Promise<unknown>;
}

export function useConfirmDialog() {
    const isOpen = useState<boolean>('confirm-dialog-open', () => false);
    const options = useState<ConfirmDialogOptions | null>(
        'confirm-dialog-options',
        () => null,
    );
    const isAccepting = useState<boolean>(
        'confirm-dialog-accepting',
        () => false,
    );

    const require = (opts: ConfirmDialogOptions) => {
        options.value = opts;
        isAccepting.value = false;
        isOpen.value = true;
    };

    const handleAccept = async () => {
        if (isAccepting.value) return;
        const acceptFn = options.value?.accept;
        isAccepting.value = true;
        try {
            if (acceptFn) {
                await acceptFn();
            }
            isOpen.value = false;
        } finally {
            isAccepting.value = false;
        }
    };

    const handleReject = async () => {
        const rejectFn = options.value?.reject;
        isOpen.value = false;
        if (rejectFn) {
            await rejectFn();
        }
    };

    return {
        isOpen,
        options,
        isAccepting,
        require,
        handleAccept,
        handleReject,
    };
}
