<!-- Creates and edits consumables: open it with `useEditConsumable` -->
<template>
    <TaskPanel
        v-slot="{ save }"
        :open="isOpen"
        :title="
            $t(
                isEditing
                    ? 'ACTION_EDIT_CONSUMABLE'
                    : 'ACTION_CREATE_CONSUMABLE',
            )
        "
        :is-editing="isEditing"
        :is-dirty="form.isDirty.value"
        :submit="submit"
        :validate="validate"
        @focus-first="onFocusFirst"
        @close="onCloseConsumable"
    >
        <div ref="formRef" @focusin="steppedField = undefined">
            <ConsumableFormField
                v-for="field in CONSUMABLE_FORM_FIELDS"
                :key="field"
                :field="field"
                :form="form"
                :order="stepOrder"
                :is-stepped="steppedField === field"
                @step="stepTo"
                @enter="onEnter(field, save)"
            />
        </div>
    </TaskPanel>
</template>

<script setup lang="ts">
import {
    CONSUMABLE_FORM_FIELDS,
    type ConsumableFormField,
} from '~/composables/use-consumable-form';

const props = defineProps<{ tripId: string }>();

const { isLargeScreen } = useDeviceMeta();
const {
    isAddingConsumable,
    editingConsumable,
    defaultConsumableCategory,
    onCloseConsumable,
} = useEditConsumable();
const { addConsumableToTrip, updateConsumableInTrip } = useUserTripsStore();

const isOpen = computed(
    () => isAddingConsumable.value || !!editingConsumable.value,
);
// kept while the panel closes
const isEditing = ref(false);
const form = useConsumableForm();
const formRef = ref<HTMLElement | null>(null);
const { stepOrder, steppedField, focusField, stepTo } =
    useFormSteps<ConsumableFormField>(formRef, () => CONSUMABLE_FORM_FIELDS);
const focusName = () => focusField('name');
// on a phone the keyboard would cover what is there to be edited
const onFocusFirst = () => {
    if (!isEditing.value || isLargeScreen.value) focusName();
};

// the same one when saving is tried again
let id = '';
const startOver = (category?: ConsumableCategory) => {
    id = crypto.randomUUID();
    form.reset({ category });
};
watch(isOpen, () => {
    if (!isOpen.value) return;
    isEditing.value = !!editingConsumable.value;
    if (editingConsumable.value) {
        id = editingConsumable.value.id;
        form.reset(editingConsumable.value);
    } else {
        startOver(defaultConsumableCategory.value);
    }
});

const onEnter = (field: ConsumableFormField, save: () => void) => {
    if (isLargeScreen.value) {
        save();
    } else if (field === 'name') {
        // on a phone it's easy to hit return by mistake: never save with it
        focusField('weight');
    }
};

const validate = async () => {
    if (await form.validate()) return true;
    if (form.getErrors('name').length) focusName();
    return false;
};
const submit = async () => {
    if (!(await validate())) return undefined;
    const consumable = form.toConsumable(id);
    if (isEditing.value) {
        await updateConsumableInTrip({
            tripId: props.tripId,
            consumableId: id,
            consumable,
        });
        form.reset(consumable);
        return consumable.name;
    }
    await addConsumableToTrip({ tripId: props.tripId, consumable });
    analyticsUtils.log(constants.ANALYTICS_EVENTS.CREATE_CONSUMABLE, {
        consumable_category: toConsumableCategoryParam(consumable.category),
    });
    startOver(form.state.category);
    return consumable.name;
};
</script>
