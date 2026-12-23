import type { GearFormField } from './use-gear-form';

/** Focus of the fields inside `formRef`, and the order to step through them. */
export default function useGearFormSteps(
    formRef: Ref<HTMLElement | null>,
    /** The visible fields, in display order */
    getFields: () => GearFormField[],
) {
    const { isLargeScreen } = useDeviceMeta();

    // the photo has no text field, so the keyboard can't stay open for it
    const stepOrder = computed(() =>
        isLargeScreen.value
            ? undefined
            : getFields().filter((field) => field !== 'photo'),
    );
    const focusField = (field: GearFormField, options?: FocusOptions) => {
        const element = formRef.value?.querySelector(`[data-field="${field}"]`);
        const input =
            element?.querySelector<HTMLElement>(
                ':is(input, textarea):not(.field-stop)',
            ) ??
            // a select
            element?.querySelector<HTMLElement>('button[role="combobox"]');
        input?.focus(options);
    };
    // reached with the previous / next buttons instead of tapping it
    const steppedField = ref<GearFormField>();
    const stepTo = (field: GearFormField) => {
        focusField(field); // resets it first
        steppedField.value = field;
    };

    return { stepOrder, steppedField, focusField, stepTo };
}
