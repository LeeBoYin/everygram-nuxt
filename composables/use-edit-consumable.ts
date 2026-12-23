const isAddingConsumable = ref(false);
const editingConsumable = shallowRef<Consumable>();
const defaultConsumableCategory = ref<ConsumableCategory>();

/** What `ConsumablePanel` shows */
export default function useEditConsumable() {
    const { isLargeScreen, isTouchDevice } = useDeviceMeta();

    return {
        isAddingConsumable,
        editingConsumable,
        defaultConsumableCategory,
        onCreateConsumable: (props?: { category?: ConsumableCategory }) => {
            if (!isLargeScreen.value && isTouchDevice.value) keepKeyboardOpen();
            defaultConsumableCategory.value = props?.category;
            isAddingConsumable.value = true;
        },
        onEditConsumable: (consumable: Consumable) => {
            editingConsumable.value = consumable;
        },
        onCloseConsumable: () => {
            isAddingConsumable.value = false;
            editingConsumable.value = undefined;
        },
    };
}
