<template>
    <div v-if="!isSelecting" class="max-w-[40rem] mx-auto">
        <h1 class="px-1 pt-1 pb-4 text-2xl font-bold text-color tracking-tight">
            {{ $t('ACTION_IMPORT_GEARS_FROM_LIGHTERPACK') }}
        </h1>
        <div class="flex flex-col gap-4">
            <Panel>
                <ImportCategoriesSuggestion
                    class="mb-5 lg:mb-6"
                    :description="$t('INFO_IMPORT_LIGHTERPACK_CATEGORIES_DESC')"
                />
                <div class="flex flex-col gap-4">
                    <FormField
                        :label="$t('LABEL_LIGHTERPACK_URL')"
                        required
                        :errors="vuelidate.lighterpackUrl.$errors"
                    >
                        <InputWithButton
                            id="lighterpack-url"
                            ref="urlInput"
                            v-model="formState.lighterpackUrl"
                            type="text"
                            placeholder="https://lighterpack.com/r/xxxxxx"
                            class="w-full"
                            :highlight="vuelidate.lighterpackUrl.$error"
                            :color="
                                vuelidate.lighterpackUrl.$error
                                    ? 'error'
                                    : 'primary'
                            "
                            :button-label="$t('ACTION_PASTE')"
                            button-icon="i-material-symbols-light-content-paste-rounded"
                            @button-click="onPaste"
                            @keypress.enter="onStart"
                        />
                    </FormField>
                    <FormField :label="$t('LABEL_LIGHTERPACK_CURRENCY')">
                        <USelect
                            v-model="formState.currency"
                            :items="currencyOptions"
                            label-key="code"
                            value-key="code"
                            class="w-full"
                        />
                    </FormField>
                    <!-- form actions -->
                    <div class="flex justify-end">
                        <UButton
                            color="secondary"
                            trailing
                            icon="i-material-symbols-light-arrow-forward-rounded"
                            :label="$t('ACTION_NEXT')"
                            @click="onStart"
                        />
                    </div>
                </div>
            </Panel>
            <ImportNotes :notes="notes" />
        </div>
    </div>
    <div v-else class="grid grid-cols-12 gap-4">
        <div class="col-span-12 lg:col-span-10 lg:col-start-2">
            <ImportGearsWidget
                :is-loading="isLoading"
                :error-message="
                    hasErrorInProcess
                        ? $t('ERROR_FAILED_TO_IMPORT_LIGHTERPACK_DATA')
                        : undefined
                "
                :importable-gears="importableGears"
                :empty-title="$t('INFO_NO_GEARS_FROM_LIGHTERPACK')"
                :empty-description="$t('INFO_NO_GEARS_FROM_LIGHTERPACK_DESC')"
                @complete="onComplete"
            >
                <template #message>
                    {{
                        isLoading
                            ? $t('INFO_LOADING_LIGHTERPACK_DATA')
                            : $t('INFO_IMPORT_GEARS_FROM_LIGHTERPACK', {
                                  num: importableGears.length,
                              })
                    }}
                </template>
            </ImportGearsWidget>
        </div>
    </div>
</template>

<script lang="ts" setup>
import useVuelidate from '@vuelidate/core';
import { helpers } from '@vuelidate/validators';

definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const { convertLighterpackGears } = useConvertLighterpackGears();
const i18n = useI18n();
const { errorToast } = useErrorToast();
const notes = computed(() =>
    i18n
        .t('INFO_IMPORT_LIGHTERPACK_GEARS_DESC', {
            max: constants.LIMIT.importLimit,
        })
        .split(';'),
);
const currencyOptions = Object.values(constants.CURRENCIES);

const userMetaStore = useUserMetaStore();
const { userMeta } = storeToRefs(userMetaStore);

// Selecting the gears has its own entry in the history, so going back returns
// to the link. The gears are only kept here: after a reload it starts over.
const route = useRoute();
const router = useRouter();
const hasStarted = ref(false);
const isSelecting = computed(
    () => hasStarted.value && route.query.step === 'select',
);
const isLoading = ref(false);
const hasErrorInProcess = ref(false);
const convertedGears = ref<EditingGear[]>([]);
const importableGears = ref<Gear[]>([]);
const formState = reactive({
    lighterpackUrl: '',
    currency: constants.DEFAULT_CURRENCY_CODE as CurrencyCode,
});

// form validation
const urlPattern = /^https:\/\/lighterpack\.com\/r\/[a-zA-Z0-9]+$/;
const formValidators = useFormValidators();
const formRules = {
    lighterpackUrl: {
        required: formValidators.required,
        validUrl: helpers.withMessage(
            i18n.t('ERROR_INVALID_LIGHTERPACK_LINK'),
            helpers.regex(urlPattern),
        ),
    },
};
const vuelidate = useVuelidate(formRules, formState, { $autoDirty: true });

const urlInput = useTemplateRef('urlInput');
const { errorToast: showErrorToast } = useAppToast();
const onPaste = async () => {
    try {
        const text = (await navigator.clipboard.readText()).trim();
        if (text) formState.lighterpackUrl = text;
    } catch {
        // not allowed by the user, or not supported by the browser
        showErrorToast(i18n.t('ERROR_FAILED_TO_PASTE'));
        urlInput.value?.focus();
    }
};

const getLighterPackPackData = async (listId: string): Promise<any[][]> => {
    const { getFunctions, httpsCallable } = await import('firebase/functions');
    const functions = getFunctions(undefined, 'asia-northeast1');
    const callable = httpsCallable(functions, 'getLighterPackPackData');
    const result = await callable({ listId });

    // result.data is { lighterpackGears: any[][] }
    return (result.data as any).lighterpackGears || [];
};

onMounted(async () => {
    if (route.query.step) router.replace({ query: {} });
    formState.currency =
        userMeta.value?.currency || constants.DEFAULT_CURRENCY_CODE;
});

const onComplete = (num: number) => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COMPLETE_LIGHTERPACK_IMPORT, {
        import_size: toImportSize(num),
    });
    router.push('/gears');
};

let lastRequest = 0;
const onStart = async () => {
    const valid = await vuelidate.value.$validate();
    if (!valid) {
        return;
    }

    hasErrorInProcess.value = false;
    importableGears.value = [];
    isLoading.value = true;
    hasStarted.value = true;
    router.push({ query: { step: 'select' } });
    analyticsUtils.log(constants.ANALYTICS_EVENTS.START_LIGHTERPACK_IMPORT);
    // going back and starting again ignores the previous link
    const request = ++lastRequest;
    try {
        // extract the list ID from the provided URL
        const listId = new URL(formState.lighterpackUrl).pathname
            .split('/')
            .pop();
        if (!listId) {
            hasErrorInProcess.value = true;
            return;
        }

        // Fetch data from Lighterpack using Firebase callable function
        const lighterpackGears = await getLighterPackPackData(listId);
        if (request !== lastRequest) return;
        if (!lighterpackGears || !Array.isArray(lighterpackGears)) {
            hasErrorInProcess.value = true;
            isLoading.value = false;
            return;
        }

        // Convert the fetched data to our gear format
        const gears = await convertLighterpackGears(lighterpackGears, {
            currency: formState.currency,
        });
        if (request !== lastRequest) return;
        if (!gears || !Array.isArray(gears)) {
            hasErrorInProcess.value = true;
            isLoading.value = false;
            return;
        }

        if (gears.length) {
            analyticsUtils.log(
                constants.ANALYTICS_EVENTS.CONVERT_LIGHTERPACK_GEARS,
            );
        }
        // Update the reactive state with converted gears
        convertedGears.value = gears;
        importableGears.value = gears.map((gear) => ({
            ...dataUtils.convertedEditingGearToTempGear(gear),
            source: 'lp',
        }));
    } catch (e: any) {
        if (request === lastRequest) hasErrorInProcess.value = true;
    } finally {
        if (request === lastRequest) isLoading.value = false;

        // update user meta with the selected currency
        if (userMeta.value && formState.currency !== userMeta.value.currency) {
            try {
                await userMetaStore.updateUserMeta({
                    currency: formState.currency,
                });
            } catch (error) {
                errorToast('Failed to update user currency', error);
            }
        }
    }
};

useHead({
    title: i18n.t('PAGE_IMPORT_GEARS'),
});
</script>
