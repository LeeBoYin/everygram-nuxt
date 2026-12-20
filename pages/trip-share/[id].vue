<template>
    <div v-if="tripShare" class="pb-24 lg:pb-0">
        <TripPageLayout>
            <template #header>
                <TripHeader :trip="tripShare">
                    <template #actions>
                        <div class="flex items-center gap-2">
                            <TripShareOwnerLabel
                                :tripShare="tripShare"
                                :displayName="
                                    isOwnerViewing ? $t('LABEL_YOU') : ''
                                "
                            />
                            <template v-if="isOwnerViewing">
                                <VerticalSeparatorLine
                                    class="text-color-lighter"
                                />
                                <NuxtLink
                                    :to="`/trip/${tripId}`"
                                    class="inline-flex items-center gap-1 text-eg-blue-700 dark:text-[#9eb2c9] hover:underline"
                                    target="_blank"
                                >
                                    <span>{{ $t('ACTION_EDIT') }}</span>
                                    <UIcon
                                        name="i-material-symbols-light-open-in-new-rounded"
                                        class="size-4"
                                    />
                                </NuxtLink>
                            </template>
                        </div>
                    </template>
                </TripHeader>
            </template>
            <template #side>
                <TripWeightInfo
                    :gears="gearsInTrip"
                    :wornGears="wornGearsInTrip"
                    :consumables="consumablesInTrip"
                />
                <NuxtLink
                    to="/"
                    class="hidden lg:block w-full mt-4"
                    @click="
                        () =>
                            analyticsUtils.log(
                                constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                                {
                                    trip_id: tripShare?.id,
                                    page_name: 'trip-share',
                                },
                            )
                    "
                >
                    <UButton
                        color="secondary"
                        trailing
                        icon="i-material-symbols-light-arrow-forward-rounded"
                        :label="$t('ACTION_CREATE_YOUR_GEAR_LIST')"
                        class="w-full justify-center"
                    />
                </NuxtLink>
            </template>
            <template #main>
                <!-- base gears -->
                <TripGearSection :title="$t('LABEL_BASE')" :gears="gearsInTrip">
                    <template #header-actions>
                        <div class="text-lg font-bold">
                            {{ formatWeight(gearsWeight) }}
                        </div>
                    </template>
                    <template #category-body="{ gears }">
                        <div class="lg:pl-12">
                            <GearDataTable :gears="gears" :hasQuantity="true" />
                        </div>
                    </template>
                </TripGearSection>

                <!-- comsumables -->
                <TripConsumableSection
                    :title="$t('LABEL_CONSUMABLES')"
                    :consumables="consumablesInTrip"
                >
                    <template #header-actions>
                        <div class="text-lg font-bold">
                            {{ formatWeight(consumablesWeight) }}
                        </div>
                    </template>
                    <template #category-body="{ consumables }">
                        <div class="lg:pl-12">
                            <ConsumableDataTable :consumables="consumables" />
                        </div>
                    </template>
                </TripConsumableSection>

                <!-- worn gears -->
                <TripGearSection
                    v-if="wornGearsInTrip.length > 0"
                    :title="$t('LABEL_WORN_GEARS')"
                    :gears="wornGearsInTrip"
                >
                    <template #header-actions>
                        <div class="text-lg font-bold">
                            {{ formatWeight(wornGearsWeight) }}
                        </div>
                    </template>
                    <template #category-body="{ gears }">
                        <div class="lg:pl-12">
                            <GearDataTable :gears="gears" :hasQuantity="true" />
                        </div>
                    </template>
                </TripGearSection>
            </template>
        </TripPageLayout>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/illustration/illu-camping.svg"
    >
        <template #actions>
            <!-- back to home -->
            <NuxtLink to="/">
                <UButton color="secondary" :label="$t('ACTION_BACK_TO_HOME')" />
            </NuxtLink>
        </template>
    </EmptyState>
    <!--
        Must stay narrower than 90% of the viewport: iOS Safari treats wider
        fixed elements touching the bottom edge as a bottom bar and fills the
        area behind its address bar with their color.
    -->
    <div
        v-if="tripShare"
        :class="[
            'lg:hidden fixed inset-x-[7%] z-40 will-change-[translate] transition-[translate,opacity] duration-300 ease-out',
            isNavVisible
                ? 'translate-y-0 opacity-100'
                : 'translate-y-[calc(100%+16px+env(safe-area-inset-bottom,0px))] opacity-0 pointer-events-none',
        ]"
        style="bottom: max(env(safe-area-inset-bottom, 0px), 1rem)"
    >
        <NuxtLink
            to="/"
            class="block w-full"
            @click="
                () =>
                    analyticsUtils.log(
                        constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                        { trip_id: tripShare?.id, page_name: 'trip-share' },
                    )
            "
        >
            <UButton
                color="secondary"
                size="lg"
                trailing
                icon="i-material-symbols-light-arrow-forward-rounded"
                :label="$t('ACTION_CREATE_YOUR_GEAR_LIST')"
                class="w-full justify-center shadow-lg"
            />
        </NuxtLink>
    </div>
</template>

<script setup lang="ts">
import { sumBy as _sumBy, values as _values } from 'lodash-es';
import { getApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';

definePageMeta({
    layout: 'public-page',
});

const { isNavVisible } = useScrollDirection();

// ! the values below are non-reactive //
const app = getApp();
const db = getFirestore(app);
const route = useRoute();
const tripId = route.params.id as string;
const { data: shareData } = await useAsyncData(
    `trip-share-${tripId}`,
    async () => {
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
const gearsInTrip: GearWithQuantity[] = _values(tripShare?.gears || []);
const wornGearsInTrip: GearWithQuantity[] = _values(tripShare?.wornGears || []);
const consumablesInTrip: Consumable[] = _values(tripShare?.consumables || []);
const gearsWeight = _sumBy(
    gearsInTrip,
    (gear) => (+gear.weight || 0) * gear.quantity,
);
const consumablesWeight = _sumBy(
    consumablesInTrip,
    dataUtils.getConsumableWeight,
);
const wornGearsWeight = _sumBy(
    wornGearsInTrip,
    (gear) => (+gear.weight || 0) * gear.quantity,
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
            'Netlify-CDN-Cache-Control':
                'public, s-maxage=60, stale-while-revalidate=300, durable',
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
              packWeight: formatWeight(gearsWeight + consumablesWeight),
              baseWeight: formatWeight(gearsWeight),
              consumablesWeight: formatWeight(consumablesWeight),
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

    analyticsUtils.log(constants.ANALYTICS_EVENTS.VIEW_TRIP_SHARE_PAGE, {
        trip_id: tripId,
    });
    incrementTripShareViewIfFirstVisit(tripId);
});

function incrementTripShareViewIfFirstVisit(tripId: string) {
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
        // Specify the region to match the deployed function
        const functions = getFunctions(app, 'asia-northeast1');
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
const { user } = storeToRefs(userStore);
const userTripsStore = useUserTripsStore();
const { tripMap } = storeToRefs(userTripsStore);
const isOwnerViewing = computed(() => {
    return user.value && tripMap.value && tripMap.value[tripId]
        ? tripMap.value[tripId].role[user.value.uid] === constants.ROLES.OWNER
        : false;
});
</script>
