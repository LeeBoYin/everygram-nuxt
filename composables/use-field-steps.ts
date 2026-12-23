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
