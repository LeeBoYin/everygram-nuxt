<template>
    <div v-if="tripShare" class="max-w-3xl mx-auto flex flex-col gap-6 pb-8">
        <!-- Editorial Hero Showcase Card -->
        <div class="bg-surface-card rounded-2xl overflow-hidden">
            <!-- Hero Banner Image with Title Overlay -->
            <div
                class="relative aspect-[2/1] sm:aspect-[12/5] w-full overflow-hidden"
            >
                <picture class="block w-full h-full">
                    <template v-if="tripShare.bannerImage">
                        <source
                            :media="`(min-width: ${constants.BREAK_POINTS.lg}px)`"
                            :srcset="desktopBannerImage"
                        />
                        <img
                            :src="mobileBannerImage"
                            alt="Trip Banner Image"
                            class="w-full h-full object-cover object-center"
                        />
                    </template>
                    <template v-else>
                        <img
                            :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                            alt="Trip Banner Image"
                            class="w-full h-full object-cover object-center dark:hidden"
                        />
                        <img
                            :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                            alt="Trip Banner Image"
                            class="w-full h-full object-cover object-center hidden dark:block"
                        />
                    </template>
                </picture>
                <div
                    class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
                />
                <div
                    class="absolute inset-0 p-3 lg:p-5 flex flex-col justify-end"
                >
                    <div
                        class="flex flex-wrap items-end justify-between gap-x-4 gap-y-1"
                    >
                        <h1
                            class="text-xl sm:text-2xl font-bold text-white tracking-tight drop-shadow-sm"
                        >
                            {{ tripShare.title }}
                        </h1>
                        <div
                            v-if="formattedTripDate"
                            class="inline-flex items-center gap-1.5 text-xs sm:text-sm text-white/90 tabular-nums drop-shadow-sm"
                        >
                            <UIcon
                                name="i-material-symbols-light-calendar-today-outline-rounded"
                                class="size-4 shrink-0"
                            />
                            <span>{{ formattedTripDate }}</span>
                            <span v-if="tripShare.dateMode === 'multi'">
                                ·
                                {{
                                    $t('INFO_DAYS', { num: tripDays }, tripDays)
                                }}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Author, Weight Summary Strip & Description -->
            <div class="p-3 lg:p-5 flex flex-col gap-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <TripShareOwnerLabel :tripShare="tripShare" />
                    <div
                        class="grid w-full gap-y-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-4 text-xs bg-surface-subtle/80 rounded-xl px-3.5 py-2"
                        :class="
                            sections.wornGears.weight > 0
                                ? 'grid-cols-[repeat(3,auto)] justify-between gap-x-2'
                                : 'grid-cols-[auto_1fr] gap-x-8'
                        "
                    >
                        <div>
                            <div
                                class="flex items-center gap-1 h-4 text-[11px] text-color-lighter whitespace-nowrap"
                            >
                                {{ $t('LABEL_BASE_WEIGHT') }}
                                <span class="inline-flex sm:hidden">
                                    <WeightTierTag
                                        :base-weight="sections.gears.weight"
                                        :trip-days="tripDays"
                                        size="xs"
                                    />
                                </span>
                            </div>
                            <div
                                class="flex items-center gap-1.5 text-sm font-semibold text-color tabular-nums"
                            >
                                <span>{{
                                    formatWeight(sections.gears.weight)
                                }}</span>
                                <span class="hidden sm:inline-flex">
                                    <WeightTierTag
                                        :base-weight="sections.gears.weight"
                                        :trip-days="tripDays"
                                        size="xs"
                                    />
                                </span>
                            </div>
                        </div>
                        <div
                            class="hidden sm:block w-px h-7 bg-surface-border"
                        />
                        <div>
                            <div class="h-4 text-[11px] text-color-lighter">
                                {{ $t('LABEL_CONSUMABLES') }}
                            </div>
                            <div
                                class="text-sm font-semibold text-color tabular-nums"
                            >
                                {{ formatWeight(sections.consumables.weight) }}
                            </div>
                        </div>
                        <div
                            class="hidden sm:block w-px h-7 bg-surface-border"
                        />
                        <div
                            class="order-first col-span-full flex items-baseline justify-between border-b border-surface-border pb-2 sm:order-none sm:block sm:border-b-0 sm:pb-0"
                        >
                            <div class="h-4 text-[11px] text-color-lighter">
                                {{ $t('LABEL_PACK_WEIGHT') }}
                            </div>
                            <div
                                class="text-lg sm:text-sm font-bold sm:font-semibold text-color tabular-nums"
                            >
                                {{ formatWeight(sections.packWeight) }}
                            </div>
                        </div>
                        <template v-if="sections.wornGears.weight > 0">
                            <div
                                class="hidden sm:block w-px h-7 bg-surface-border"
                            />
                            <div>
                                <div class="h-4 text-[11px] text-color-lighter">
                                    {{ $t('LABEL_WORN_GEARS') }}
                                </div>
                                <div
                                    class="text-sm font-semibold text-color-light tabular-nums"
                                >
                                    {{
                                        formatWeight(sections.wornGears.weight)
                                    }}
                                </div>
                            </div>
                        </template>
                    </div>
                </div>
                <TripDescription
                    v-if="tripShare.description"
                    :trip="tripShare"
                    toggle-on-click
                    class="[--trip-description-fade:var(--surface-card)]"
                />
                <TripSharePhotos
                    v-if="tripShare.photos?.length"
                    :trip-share="tripShare"
                />
            </div>
        </div>

        <!-- Switchable Weight Distribution Chart (Ranked Bar / Treemap) -->
        <TripShareWeightChart
            v-if="sections.packWeight > 0"
            :sections="sections"
        />

        <!-- about the list below -->
        <p
            class="flex items-start gap-2 px-4 py-3 rounded-2xl bg-eg-brown-300/35 dark:bg-white/8 text-sm leading-6 text-color-light"
            data-testid="gear-list-disclaimer"
        >
            <UIcon
                name="i-material-symbols-light-warning-outline-rounded"
                class="size-5 mt-0.5 shrink-0"
            />
            {{ $t('INFO_GEAR_LIST_DISCLAIMER') }}
        </p>

        <!-- Gear & Consumable Sections -->
        <div class="flex flex-col gap-6">
            <TripItemSection
                compact-title
                :title="$t('LABEL_GEARS')"
                :summary="sections.gears"
            >
                <template #category-body="{ items }">
                    <GearDataTable :gears="items" has-quantity />
                </template>
            </TripItemSection>
            <TripItemSection
                compact-title
                :title="$t('LABEL_CONSUMABLES')"
                :summary="sections.consumables"
                kind="consumable"
            >
                <template #category-body="{ items }">
                    <ConsumableDataTable :consumables="items" />
                </template>
            </TripItemSection>
            <TripItemSection
                compact-title
                v-if="sections.wornGears.categories.length"
                :title="$t('LABEL_WORN_GEARS')"
                :summary="sections.wornGears"
            >
                <template #category-body="{ items }">
                    <GearDataTable :gears="items" has-quantity />
                </template>
            </TripItemSection>
        </div>

        <!-- Visitor CTA Footer Card -->
        <div
            v-if="!isOwnerViewing"
            class="bg-eg-brown-700 dark:bg-eg-brown-600 text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
            <div>
                <div class="text-base font-semibold">
                    {{ $t('INFO_CREATE_YOUR_OWN_CTA_TITLE') }}
                </div>
                <div class="text-sm text-white/75 mt-1">
                    {{ $t('INFO_CREATE_YOUR_OWN_CTA_DESC') }}
                </div>
            </div>
            <NuxtLink
                to="/"
                class="shrink-0"
                @click="
                    () =>
                        analyticsUtils.log(
                            constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                            { page_name: 'trip-share' },
                        )
                "
            >
                <UButton
                    color="neutral"
                    variant="solid"
                    trailing
                    icon="i-material-symbols-light-arrow-forward-rounded"
                    :label="$t('ACTION_CREATE_YOUR_GEAR_LIST')"
                    class="w-full sm:w-auto justify-center bg-white text-eg-brown-800 hover:bg-eg-brown-100"
                />
            </NuxtLink>
        </div>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/empty-not-found.webp"
    >
        <template #actions>
            <NuxtLink :to="user ? '/gears' : '/'">
                <UButton
                    color="secondary"
                    :label="
                        $t(
                            user
                                ? 'ACTION_BACK_TO_GEARS'
                                : 'ACTION_BACK_TO_HOME',
                        )
                    "
                />
            </NuxtLink>
        </template>
    </EmptyState>
    <ClientOnly>
        <Teleport
            v-if="tripShare && isOwnerViewing"
            to="#public-page-top-banner-slot"
        >
            <TripShareOwnerBanner :trip-id="tripId" />
        </Teleport>
        <Teleport
            v-if="tripShare && isAuthReady && !user"
            to="#public-page-mobile-actions-slot"
        >
            <NuxtLink
                to="/"
                @click="
                    () =>
                        analyticsUtils.log(
                            constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                            { page_name: 'trip-share' },
                        )
                "
            >
                <UButton
                    color="secondary"
                    size="sm"
                    :label="$t('ACTION_JOIN_EVERYGRAM')"
                />
            </NuxtLink>
        </Teleport>
        <Teleport
            v-if="tripShare && isAuthReady && !user"
            to="#public-page-desktop-actions-slot"
        >
            <NuxtLink
                to="/"
                @click="
                    () =>
                        analyticsUtils.log(
                            constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                            { page_name: 'trip-share' },
                        )
                "
            >
                <UButton
                    color="secondary"
                    size="md"
                    :label="$t('ACTION_JOIN_EVERYGRAM')"
                />
            </NuxtLink>
        </Teleport>
    </ClientOnly>
</template>

<script setup lang="ts">
import { getFirestore, doc, getDoc } from '~/utils/firestore/lazy';

definePageMeta({
    layout: 'public-page',
});

const { isNavVisible } = useLayoutScrollDirection();

// ! the values below are non-reactive //
const route = useRoute();
const tripId = route.params.id as string;
const { data: shareData } = await useAsyncData(
    `trip-share-${tripId}`,
    async () => {
        await loadFirestore();
        const db = getFirestore();
        const tripShareRef = doc(db, 'tripShare', tripId);
        const tripMetaRef = doc(db, 'tripMeta', tripId);
        const [tripShareSnap, tripMetaSnap] = await Promise.all([
            getDoc(tripShareRef),
            getDoc(tripMetaRef),
        ]);
        return {
            tripShare: tripShareSnap.exists()
                ? (firebaseUtils.toPlainData(tripShareSnap.data()) as TripShare)
                : null,
            tripMeta: tripMetaSnap.exists()
                ? (firebaseUtils.toPlainData(tripMetaSnap.data()) as TripMeta)
                : null,
        };
    },
);
const tripShare: TripShare | null = shareData.value?.tripShare ?? null;
const tripMeta: TripMeta | null = shareData.value?.tripMeta ?? null;
provideGearCategories(tripShare?.gearCategories);
provideConsumableCategories(tripShare?.consumableCategories);
const sections = useTripShareSections(tripShare);

const mobileBannerImage = computed(() =>
    // a phone screen has about 3 pixels for each point: `sm` would be blurry
    tripShare ? dataUtils.getTripBannerImageUrl(tripShare, 'md') : '',
);
const desktopBannerImage = computed(() =>
    tripShare ? dataUtils.getTripBannerImageUrl(tripShare) : '',
);
const formattedTripDate = computed(() =>
    tripShare ? dataUtils.formatTripDate(tripShare) : '',
);
const tripDays = computed(() =>
    tripShare ? dataUtils.getTripDays(tripShare) : 0,
);

if (import.meta.server) {
    const event = useRequestEvent()!;
    const { setResponseHeaders } = await import('h3');
    if (!tripShare) {
        // keep the "trip not found" page, but tell crawlers it does not exist
        // and never cache 404 responses at the CDN edge
        setResponseStatus(event, 404);
        setResponseHeaders(event, {
            'Cache-Control': 'no-store',
            'Netlify-CDN-Cache-Control': 'no-store',
        });
    } else {
        setResponseHeaders(event, {
            'Cache-Control': 'public, max-age=0, must-revalidate',
            'Netlify-CDN-Cache-Control': 'public, s-maxage=60, durable',
            'Netlify-Cache-Tag': `trip-share-${tripId}`,
            'Netlify-Vary': 'query=lang,cookie=i18n_redirected,language',
            Vary: 'Accept-Language',
        });
    }
}

// SEO and meta
const { formatWeight } = useLangUtils();
const i18n = useI18n();
if (tripShare?.locale && tripShare.locale !== i18n.locale.value) {
    // load trip locale for og title and description
    await i18n.loadLocaleMessages(tripShare.locale);
}
const metaTitle = tripShare
    ? i18n.t('META_TRIP_SHARE_TITLE', {
          title: tripShare.title,
      })
    : i18n.t('META_TRIP_SHARE_NOT_FOUND_TITLE');
const metaOgTitle = tripShare
    ? i18n.t(
          'META_TRIP_SHARE_OG_TITLE',
          {
              title: tripShare.title,
              owner: tripShare.owner.displayName,
          },
          {
              locale: tripShare.locale || i18n.locale.value,
          },
      )
    : i18n.t('META_TRIP_SHARE_NOT_FOUND_OG_TITLE');
const metaDescription = tripShare
    ? i18n.t(
          'META_TRIP_SHARE_DESCRIPTION',
          {
              title: tripShare.title,
              owner: tripShare.owner.displayName,
              packWeight: formatWeight(sections.value.packWeight),
              baseWeight: formatWeight(sections.value.gears.weight),
              consumablesWeight: formatWeight(
                  sections.value.consumables.weight,
              ),
              date: dataUtils.formatTripDate(tripShare),
          },
          {
              locale: tripShare.locale || i18n.locale.value,
          },
      )
    : i18n.t('META_TRIP_SHARE_NOT_FOUND_DESCRIPTION');
const defaultBannerImageUrl =
    constants.SITE_DOMAIN + '/image/home-og-image.jpg';

useHead({
    bodyAttrs: {
        class: 'public-trip-share-body',
    },
    link: [
        // add canonical link to avoid query params
        {
            rel: 'canonical',
            href: constants.SITE_DOMAIN + route.path,
        },
    ],
});
useSeoMeta({
    title: metaTitle,
    ogTitle: metaOgTitle,
    description: metaDescription,
    ogDescription: metaDescription,
    ogImage:
        tripMeta?.ogImageUrl ||
        (tripShare?.bannerImage
            ? tripShare.bannerImage.thumbnails?.md.url ||
              tripShare.bannerImage.url
            : defaultBannerImageUrl),
    robots: tripShare ? 'index, follow' : 'noindex, nofollow',
});

onMounted(() => {
    if (!tripShare) return;

    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_TRIP_SHARE_PAGE);
    incrementTripShareViewIfFirstVisit(tripId);
});

async function incrementTripShareViewIfFirstVisit(tripId: string) {
    const STORAGE_KEY = 'eg_viewed_tids';
    let viewedIds: Set<string>;

    // try to get viewed trip IDs from localStorage
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        viewedIds = raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
        viewedIds = new Set();
    }

    if (viewedIds.has(tripId)) {
        // already viewed
        return;
    }

    // increment view count only if this is the first visit
    try {
        await waitForPageLoad();
        const { getFunctions, httpsCallable } =
            await import('firebase/functions');
        await startAppCheck();
        // Specify the region to match the deployed function
        const functions = getFunctions(undefined, 'asia-northeast1');
        const incrementView = httpsCallable(
            functions,
            'incrementTripShareView',
        );
        incrementView({ tripId })
            .then(() => {
                viewedIds.add(tripId);
                localStorage.setItem(
                    STORAGE_KEY,
                    JSON.stringify(Array.from(viewedIds)),
                );
            })
            .catch(() => {
                // ignore error, do not break page
            });
    } catch {
        // ignore error, do not break page
    }
}

// for showing trip owner actions
const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const userTripsStore = useUserTripsStore();
const { tripMap } = storeToRefs(userTripsStore);
const isOwnerViewing = computed(() => {
    return user.value && tripMap.value && tripMap.value[tripId]
        ? tripMap.value[tripId].role[user.value.uid] === constants.ROLES.OWNER
        : false;
});
</script>
