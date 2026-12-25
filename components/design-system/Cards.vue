<!-- The "卡片" section of /design-system: every card, with sample data -->
<template>
    <section
        id="cards"
        class="flex flex-col gap-6"
        style="scroll-margin-top: calc(var(--app-header-height) + 1rem)"
    >
        <div class="flex flex-col gap-1">
            <h2 class="text-lg font-semibold text-color">卡片</h2>
            <p class="text-sm text-color-light">
                網站上實際使用的卡片元件，內容是範例資料。一般卡片不用陰影，改用
                1px 暖灰細框線；Hover 時框線加深並帶極淡暖底。
            </p>
        </div>

        <h3 class="text-base font-semibold text-color">裝備</h3>

        <DesignSystemCardExample
            name="裝備卡片"
            component="GearCardHorizontal"
            used-in="我的裝備、封存裝備"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <GearCardHorizontal
                    v-for="gear in sampleGears"
                    :key="gear.id"
                    :gear="gear"
                >
                    <template #actions>
                        <UButton
                            color="neutral"
                            variant="ghost"
                            size="sm"
                            square
                            icon="i-eg-ellipsis"
                            class="text-color-lighter hover:text-color"
                            aria-label="More actions"
                        />
                    </template>
                    <template #info-left>
                        <GearWeightTag :weight="gear.weight" size="sm" />
                    </template>
                    <template #info-right>
                        <span class="text-sm text-color-lighter tabular-nums">
                            {{ gear.privateNote }}
                        </span>
                    </template>
                </GearCardHorizontal>
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="可勾選的裝備卡片"
            component="GearCardHorizontalSelectable"
            used-in="匯入裝備的確認清單（點一下切換勾選）"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <GearCardHorizontalSelectable
                    v-for="gear in sampleGears"
                    :key="gear.id"
                    :gear="gear"
                    :selected="selectedIds.has(gear.id)"
                    @toggle="toggle(gear.id)"
                >
                    <template #info-left>
                        <GearWeightTag :weight="gear.weight" size="sm" />
                    </template>
                </GearCardHorizontalSelectable>
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="小型可勾選裝備卡片"
            component="GearCardSm"
            used-in="行程「從裝備庫加入」的選擇視窗（右邊是已在行程中、不能選）"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <GearCardSm
                    v-for="(gear, index) in sampleGears"
                    :key="gear.id"
                    :gear="gear"
                    :selected="selectedIds.has(gear.id)"
                    :disabled="index === 1"
                    :hint="index === 1 ? '已在行程中' : undefined"
                    @toggle="toggle(gear.id)"
                />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="匯入更新卡片"
            component="ImportUpdateCard"
            used-in="匯入裝備時，檔案內容和裝備庫不同的項目"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <ImportUpdateCard
                    :gear="sampleGears[0]!"
                    :changes="[
                        { label: '重量', from: '531 g', to: '545 g' },
                        { label: '備註', from: '', to: '含收納袋' },
                    ]"
                    :selected="selectedIds.has('update')"
                    @toggle="toggle('update')"
                />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="裝備週年卡片"
            component="AnniversaryGearCard"
            used-in="我的裝備的週年提醒（今天、即將到來）"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-3">
                <AnniversaryGearCard :gear="anniversaryGear" type="today" />
                <AnniversaryGearCard :gear="anniversaryGear" type="upcoming" />
            </div>
        </DesignSystemCardExample>

        <h3 class="text-base font-semibold text-color">行程</h3>

        <DesignSystemCardExample
            name="行程卡片"
            component="TripCard"
            used-in="我的行程、公開行程（手機的緊湊版是照片在左）"
        >
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TripCard
                    :trip="sampleTrip"
                    :pack-weight="6420"
                    :is-public="true"
                />
                <TripCard :trip="sampleTrip" :pack-weight="6420" compact />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="打包清單入口卡片"
            component="TripPackingCard"
            used-in="行程頁"
        >
            <!-- only a preview: the sample trip has no page to go to -->
            <div
                class="grid grid-cols-1 sm:grid-cols-2 gap-x-4"
                @click.capture.prevent
            >
                <TripPackingCard
                    v-for="trip in packingTrips"
                    :key="trip.id"
                    :trip="trip"
                    :gear-map="gearMap"
                />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="背包重量卡片"
            component="TripWeightInfo"
            used-in="行程頁、行程的分享預覽圖"
        >
            <TripWeightInfo :sections="sections" :trip-days="4" />
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="重量分布卡片"
            component="TripShareWeightChart"
            used-in="公開分享的行程頁"
        >
            <TripShareWeightChart :sections="sections" />
        </DesignSystemCardExample>

        <h3 class="text-base font-semibold text-color">照片</h3>

        <DesignSystemCardExample
            name="照片格"
            component="PhotoGrid"
            used-in="行程照片、公開行程照片、裝備詳情裡標註過它的照片"
        >
            <PhotoGrid :photos="photos" size="md" />
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="照片標註資訊卡"
            component="PhotoTagCard"
            used-in="照片大圖點標籤後（疊在照片上，固定深色；右邊是編輯中）"
        >
            <div
                class="dark always-dark grid grid-cols-1 md:grid-cols-2 gap-3.5 rounded-xl bg-black text-color p-3"
            >
                <PhotoTagCard :tag="sampleTag" />
                <PhotoTagCard :tag="sampleTag" is-editing />
            </div>
        </DesignSystemCardExample>

        <h3 class="text-base font-semibold text-color">載入中</h3>

        <DesignSystemCardExample
            name="裝備卡片骨架"
            component="GearCardHorizontalSkeleton"
            used-in="我的裝備、匯入清單載入中"
        >
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <GearCardHorizontalSkeleton />
                <GearCardHorizontalSkeleton />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="行程卡片骨架"
            component="TripCardSkeleton"
            used-in="行程列表載入中（右邊是緊湊版）"
        >
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TripCardSkeleton />
                <TripCardSkeleton compact />
            </div>
        </DesignSystemCardExample>

        <h3 class="text-base font-semibold text-color">容器卡片</h3>

        <DesignSystemCardExample
            name="一般面板"
            component="Panel"
            used-in="從 CSV、LighterPack 匯入裝備"
        >
            <Panel class="border border-surface-border">面板內容</Panel>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="區塊面板"
            component="SectionPanel"
            used-in="行程頁的裝備、消耗品與打包清單區塊，裝備批次編輯"
        >
            <SectionPanel class="border border-surface-border">
                <template #header>
                    <div
                        class="p-3 lg:px-4 font-semibold text-color border-b border-surface-border"
                    >
                        區塊標題
                    </div>
                </template>
                <p class="text-color-light">區塊內容</p>
            </SectionPanel>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="紙膠帶面板"
            component="TapePanel"
            used-in="我的裝備的歡迎區（還沒有裝備時）"
        >
            <div class="p-2">
                <TapePanel>面板內容</TapePanel>
            </div>
        </DesignSystemCardExample>

        <h3 class="text-base font-semibold text-color">管理後台</h3>

        <DesignSystemCardExample
            name="數字卡片"
            component="AdminKpiCard"
            used-in="後台的總覽、裝備、行程、使用者、事件"
        >
            <div class="grid grid-cols-2 gap-3.5">
                <AdminKpiCard label="使用者" value="128" change="+12" />
                <AdminKpiCard label="裝備" value="3,420" detail="含封存" />
            </div>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="後台區塊卡片"
            component="AdminCard"
            used-in="後台各頁的圖表與表格外框"
        >
            <AdminCard title="區塊標題" class="border border-surface-border">
                <p class="text-color-light">圖表或表格</p>
            </AdminCard>
        </DesignSystemCardExample>

        <DesignSystemCardExample
            name="漏斗卡片"
            component="AdminFunnelCard"
            used-in="後台的事件頁"
        >
            <AdminFunnelCard
                :funnel="sampleFunnel"
                class="border border-surface-border"
            />
        </DesignSystemCardExample>
    </section>
</template>

<script setup lang="ts">
import type { AdminFunnel } from '~/utils/admin-events';
import type {
    ViewerPhoto,
    ViewerTag,
} from '~/composables/use-photo-tag-labels';

const sampleGears: (Gear & { quantity: number })[] = [
    {
        id: 'demo-1',
        name: 'Down Hugger 800 #3',
        brand: { custom: 'Montbell' },
        category: 'sleeping',
        weight: 531,
        role: {},
        description: '800 FP 羽絨睡袋，三季高山適用',
        privateNote: '使用 9 次 · 2 年',
        quantity: 1,
    },
    {
        id: 'demo-2',
        name: 'Mariposa 60',
        brand: { custom: 'Gossamer Gear' },
        category: 'packs',
        weight: 890,
        role: {},
        description: '輕量化主背包',
        privateNote: '使用 12 次 · NT$ 8,900',
        quantity: 1,
    },
];
const gearMap = Object.fromEntries(sampleGears.map((gear) => [gear.id, gear]));

const selectedIds = ref(new Set(['demo-1', 'update']));
const toggle = (id: string) => {
    const next = new Set(selectedIds.value);
    if (!next.delete(id)) next.add(id);
    selectedIds.value = next;
};

const anniversaryGear: GearWithAnniversary = {
    ...sampleGears[0]!,
    age: 2,
    daysUntilAnniversary: 0,
    anniversaryDate: new Date(2026, 9, 12),
};

const sampleTrip: Trip = {
    id: 'demo-trip-1',
    title: '南湖大山四天三夜輕量化行程',
    description: '',
    startDate: '2026-10-12',
    endDate: '2026-10-15',
    dateMode: 'multi',
    role: {},
    gears: {},
    wornGears: {},
    consumables: {},
};
// not started, partly and fully packed
const packedStates: Record<string, boolean>[] = [
    {},
    { 'demo-1': true },
    { 'demo-1': true, 'demo-2': true },
];
const packingTrips: Trip[] = packedStates.map((packed, index) => ({
    ...sampleTrip,
    id: `demo-packing-${index}`,
    gears: Object.fromEntries(
        sampleGears.map(({ id }) => [id, { id, quantity: 1 }]),
    ),
    packing: { gears: packed },
}));

const consumable: Consumable = {
    id: 'demo-food',
    name: '行動糧',
    weight: 600,
    category: 'food',
};
const sections = useTripSections(sampleGears, [], [consumable]);

const picture = {
    url: '/image/home-hero-1x.jpg',
    fileName: 'home-hero-1x.jpg',
    width: 1200,
    height: 800,
};
const sampleTag = computed<ViewerTag>(() => ({
    id: 'demo-tag',
    type: 'gear',
    itemId: 'demo-1',
    x: 0.5,
    y: 0.5,
    name: 'Down Hugger 800 #3',
    brand: 'Montbell',
    title: 'Montbell Down Hugger 800 #3',
    weight: '531 g',
    gear: sampleGears[0],
}));
const photos = computed<ViewerPhoto[]>(() =>
    [[sampleTag.value], [], []].map((tags, index) => ({
        id: `demo-photo-${index}`,
        image: picture,
        thumbnail: picture,
        tags,
    })),
);

const sampleFunnel: AdminFunnel = {
    key: 'demo',
    label: '建立第一件裝備',
    note: undefined,
    isSmallSample: false,
    overallRate: 0.4,
    steps: [
        { label: '開啟裝備頁', sessions: 100, rate: null, width: 1 },
        { label: '點新增', sessions: 60, rate: 0.6, width: 0.6 },
        { label: '儲存', sessions: 40, rate: 0.67, width: 0.4 },
    ],
};
</script>

<style scoped>
/* like in the photo lightbox: the colors would follow the theme of the page */
.always-dark {
    --color-surface-card: var(--surface-card);
    --color-surface-subtle: var(--surface-subtle);
    --color-surface-border: var(--surface-border);
    --color-surface-hover: var(--surface-hover);
}
</style>
