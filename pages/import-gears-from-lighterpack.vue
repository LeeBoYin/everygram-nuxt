<template>
    <div v-if="!isSelecting" class="max-w-[40rem] mx-auto">
        <h1 class="px-1 pt-1 pb-4 text-2xl font-bold text-color tracking-tight">
            {{ $t('ACTION_IMPORT_GEARS_FROM_LIGHTERPACK') }}
        </h1>
        <div class="flex flex-col gap-4">
            <!-- only a suggestion, importing works without it -->
            <Panel>
                <div
                    class="mb-5 lg:mb-6 rounded-lg p-4 bg-surface-subtle flex flex-col items-start gap-4 lg:flex-row lg:items-center lg:justify-between"
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-base font-semibold text-color">
                            {{ $t('INFO_IMPORT_LIGHTERPACK_CATEGORIES') }}
                        </h2>
                        <p class="text-sm leading-relaxed text-color-light">
                            {{ $t('INFO_IMPORT_LIGHTERPACK_CATEGORIES_DESC') }}
                        </p>
                    </div>
                    <UButton
                        to="/gear-categories"
                        color="primary"
                        variant="soft"
                        size="lg"
                        icon="i-material-symbols-light-folder-managed-outline-rounded"
                        class="shrink-0"
                        :label="$t('PAGE_GEAR_CATEGORIES')"
                    />
                </div>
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
            <section
                class="relative overflow-hidden rounded-xl py-4 pl-11 pr-3 lg:py-5 lg:pl-19 lg:pr-5 bg-surface-subtle"
            >
                <!-- decoration: a solid circle with a serif "i" cut out -->
                <svg
                    viewBox="0 0 96 96"
                    aria-hidden="true"
                    class="absolute -top-2.5 -left-4 size-14 lg:-top-4 lg:-left-7 lg:size-24 fill-eg-brown-400/14"
                >
                    <path
                        fill-rule="evenodd"
                        d="M48 0a48 48 0 1 0 0 96a48 48 0 1 0 0-96zM47.5 20.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11zM38 42L52 38.5V69.5C52 72 53 72.8 58 73.3V76H38V73.3C43 72.8 44 72 44 69.5V48C44 45.4 43 44.9 38 44.6z"
                    />
                </svg>
                <ul
                    class="list-disc list-outside pl-4 flex flex-col gap-1.5 text-sm leading-relaxed text-color-light"
                >
                    <li v-for="(note, index) in notes" :key="index">
                        {{ note }}
                    </li>
                </ul>
            </section>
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
                @complete="$router.push('/gears')"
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
