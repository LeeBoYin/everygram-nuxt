/** For a touch whose `touchstart` was prevented, which also cancels the tap. */
export const replayTap = (event: TouchEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>(
        'button, input, textarea',
    );
    target?.focus();
    target?.click();
};
