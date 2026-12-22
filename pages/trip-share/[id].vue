<template>
    <div v-if="tripShare">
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
                <TripWeightInfo :sections="sections" />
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
                <TripItemSection
                    :title="$t('LABEL_BASE')"
                    :summary="sections.gears"
                >
                    <template #category-body="{ items }">
                        <GearDataTable :gears="items" has-quantity />
                    </template>
                </TripItemSection>
                <TripItemSection
                    :title="$t('LABEL_CONSUMABLES')"
                    :summary="sections.consumables"
                >
                    <template #category-body="{ items }">
                        <ConsumableDataTable :consumables="items" />
                    </template>
                </TripItemSection>
                <TripItemSection
                    v-if="sections.wornGears.categories.length"
                    :title="$t('LABEL_WORN_GEARS')"
                    :summary="sections.wornGears"
                >
                    <template #category-body="{ items }">
                        <GearDataTable :gears="items" has-quantity />
                    </template>
                </TripItemSection>
            </template>
        </TripPageLayout>
    </div>
    <EmptyState
        v-else
        :title="$t('INFO_TRIP_NOT_FOUND')"
        :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
        image-src="/image/empty-camping.png"
    >
        <template #actions>
            <!-- back to home -->
            <NuxtLink to="/">
                <UButton color="secondary" :label="$t('ACTION_BACK_TO_HOME')" />
            </NuxtLink>
        </template>
    </EmptyState>
    <ClientOnly>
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
                            {
                                trip_id: tripShare?.id,
                                page_name: 'trip-share',
                            },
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
                            {
                                trip_id: tripShare?.id,
                                page_name: 'trip-share',
                            },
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
import { getApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';

definePageMeta({
    layout: 'public-page',
});

const { isNavVisible } = useLayoutScrollDirection();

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
const sections = useTripShareSections(tripShare);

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
const { user, isAuthReady } = storeToRefs(userStore);
const userTripsStore = useUserTripsStore();
const { tripMap } = storeToRefs(userTripsStore);
const isOwnerViewing = computed(() => {
    return user.value && tripMap.value && tripMap.value[tripId]
        ? tripMap.value[tripId].role[user.value.uid] === constants.ROLES.OWNER
        : false;
});
</script>
