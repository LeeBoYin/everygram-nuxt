import type { InjectionKey } from 'vue';

export type FieldSteps = {
    hasPrevious: ComputedRef<boolean>;
    hasNext: ComputedRef<boolean>;
    goPrevious: () => void;
    goNext: () => void;
    /** Goes on to the next field if this one was reached the same way */
    onPicked: () => void;
};

const KEY: InjectionKey<FieldSteps> = Symbol('fieldSteps');

/** Lets the options of a field move on to the fields next to it. */
export const provideFieldSteps = (steps: FieldSteps) => provide(KEY, steps);
export const useFieldSteps = () => inject(KEY, null);

/** The place of a field of a form in the order to step through them. */
export const useStepsOfField = <T extends string>(
    props: {
        field: T;
        /** All fields in the order of the previous / next buttons on a phone */
        order?: T[];
        /** Reached with these buttons instead of tapping it */
        isStepped?: boolean;
    },
    goTo: (field: T) => void,
) => {
    const position = computed(() => props.order?.indexOf(props.field) ?? -1);
    const previous = computed(() => props.order?.[position.value - 1]);
    const next = computed(() =>
        position.value < 0 ? undefined : props.order?.[position.value + 1],
    );
    provideFieldSteps({
        hasPrevious: computed(() => !!previous.value),
        hasNext: computed(() => !!next.value),
        goPrevious: () => previous.value && goTo(previous.value),
        goNext: () => next.value && goTo(next.value),
        onPicked: () => props.isStepped && next.value && goTo(next.value),
    });
    return {
        previous,
        next,
        hasStops: isIOS(),
        stopIndex: computed(() => position.value * 2),
    };
};
