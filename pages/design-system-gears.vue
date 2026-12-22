<template>
    <div class="flex flex-col gap-4 lg:gap-6">
        <!-- Preview notice bar -->
        <div
            class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-eg-blue-100/80 border border-eg-blue-200 text-sm text-eg-blue-800"
        >
            <div class="flex items-center gap-2">
                <UIcon
                    name="i-material-symbols-light-visibility-outline-rounded"
                    class="size-4 text-eg-blue-600 shrink-0"
                />
                <span>
                    <strong>/gears 視覺預覽模式</strong
                    >（使用範例裝備資料，管理操作僅顯示預覽提示）
                </span>
            </div>
            <NuxtLink
                to="/design-system"
                class="inline-flex items-center gap-1 text-eg-blue-700 hover:underline"
            >
                <UIcon
                    name="i-material-symbols-light-arrow-back-rounded"
                    class="size-4"
                />
                <span>返回 Design System</span>
            </NuxtLink>
        </div>

        <GearLibraryToolbar
            v-model="filterValue"
            :count="displayGears.length"
            :is-filtered="isFiltered"
            mobile-count
        >
            <UButton
                color="neutral"
                :variant="isLargeScreen ? 'ghost' : 'outline'"
                size="lg"
                icon="i-material-symbols-light-inventory-2-outline-rounded"
                :square="!isLargeScreen"
                :label="isLargeScreen ? $t('ACTION_VIEW_ARCHIVES') : undefined"
                :aria-label="$t('ACTION_VIEW_ARCHIVES')"
                @click="showPreviewAction($t('ACTION_VIEW_ARCHIVES'))"
            />
            <UButton
                color="neutral"
                variant="outline"
                size="lg"
                icon="i-material-symbols-light-upload-file-outline-rounded"
                :square="!isLargeScreen"
                :label="isLargeScreen ? $t('ACTION_IMPORT_GEARS') : undefined"
                :aria-label="$t('ACTION_IMPORT_GEARS')"
                @click="showPreviewAction($t('ACTION_IMPORT_GEARS'))"
            />
            <UButton
                color="secondary"
                size="lg"
                icon="i-material-symbols-light-add-rounded"
                :label="
                    isLargeScreen
                        ? $t('ACTION_CREATE_GEAR')
                        : $t('ACTION_CREATE')
                "
                @click="showPreviewAction($t('ACTION_CREATE_GEAR'))"
            />
        </GearLibraryToolbar>

        <GearLibrarySections
            :categories="displayGearCategories"
            :groups="gearsGroupByCategory"
            :is-filtered="isFiltered"
            id-prefix="preview-category"
            :usage-counts="usageCounts"
            @create="previewCreateGear"
            @gear-edit="showPreviewAction($t('ACTION_EDIT_GEAR'), $event.name)"
            @gear-archive="
                showPreviewAction($t('ACTION_ARCHIVE_GEAR'), $event.name)
            "
            @gear-delete="
                showPreviewAction($t('ACTION_DELETE_GEAR'), $event.name)
            "
        />
    </div>
</template>

<script setup lang="ts">
import { useGearCategories } from '~/composables/use-display-gears';

definePageMeta({
    layout: 'public-page',
});

useHead({
    title: 'Gears Preview — Everygram Design System',
});

const { formatBrand, gearCategoryToLabel } = useLangUtils();
const { t } = useI18n();
const toast = useToast();
const { isLargeScreen } = useDeviceMeta();

const filterValue = ref('');
const isFiltered = computed(() => filterValue.value.trim().length > 0);

const mockGears: (Gear & { usedCount: number })[] = [
    // packs
    {
        id: 'p1',
        name: 'Mariposa 60 Backpack',
        brand: { custom: 'Gossamer Gear' },
        category: 'packs',
        weight: 890,
        role: {},
        description: '輕量化主背包，含鋁條與坐墊背板',
        usedCount: 11,
        price: 8900,
        currency: 'TWD',
        acquiredDate: '2024-06-15',
    },
    {
        id: 'p2',
        name: 'Pack Liner Waterproof 50L',
        brand: { custom: 'Nylofume' },
        category: 'packs',
        weight: 28,
        role: {},
        description: '背包內防水袋',
        usedCount: 14,
        price: 120,
        currency: 'TWD',
    },
    // shelter
    {
        id: 'sh1',
        name: 'X-Mid 1 Solid',
        brand: { custom: 'Durston Gear' },
        category: 'shelter',
        weight: 825,
        role: {},
        description: '雙登山杖搭設單人四季帳，含營繩',
        usedCount: 8,
        price: 9600,
        currency: 'TWD',
        acquiredDate: '2025-09-15',
    },
    {
        id: 'sh2',
        name: 'Mini Groundhog Stakes (×6)',
        brand: { custom: 'MSR' },
        category: 'shelter',
        weight: 60,
        role: {},
        description: 'Y 型輕量鋁合金營釘 6 支',
        usedCount: 16,
        price: 780,
        currency: 'TWD',
    },
    {
        id: 'sh3',
        name: 'Tyvek Groundsheet',
        brand: { custom: 'DuPont' },
        category: 'shelter',
        weight: 112,
        role: {},
        description: '防潮地布 210 × 90 cm',
        usedCount: 10,
    },
    // sleeping
    {
        id: 'sl1',
        name: 'Down Hugger 800 #3',
        brand: { custom: 'Montbell' },
        category: 'sleeping',
        weight: 531,
        role: {},
        description: '800 FP 羽絨睡袋，三季高山適用',
        usedCount: 9,
        price: 9200,
        currency: 'TWD',
        acquiredDate: '2024-06-15',
    },
    {
        id: 'sl2',
        name: 'NeoAir XLite NXT Regular',
        brand: { custom: 'Therm-a-Rest' },
        category: 'sleeping',
        weight: 370,
        role: {},
        description: 'R 值 4.5 充氣睡墊，含打氣袋',
        usedCount: 12,
        price: 6800,
        currency: 'TWD',
        acquiredDate: '2025-09-15',
    },
    {
        id: 'sl3',
        name: 'Aeros Ultralight Pillow Regular',
        brand: { custom: 'Sea to Summit' },
        category: 'sleeping',
        weight: 60,
        role: {},
        description: '超輕量充氣枕頭',
        usedCount: 15,
        price: 1150,
        currency: 'TWD',
    },
    {
        id: 'sl4',
        name: 'Thinlight Foam Pad 1/8"',
        brand: { custom: 'Gossamer Gear' },
        category: 'sleeping',
        weight: 64,
        role: {},
        description: '薄蛋殼墊，防刺穿與營地坐墊',
        usedCount: 6,
        price: 850,
        currency: 'TWD',
    },
    // clothing
    {
        id: 'cl1',
        name: 'Plasma 1000 Down Jacket',
        brand: { custom: 'Montbell' },
        category: 'clothing',
        weight: 130,
        role: {},
        description: '1000 FP 超輕量羽絨中層',
        usedCount: 13,
        price: 7800,
        currency: 'TWD',
        acquiredDate: '2023-04-15',
    },
    {
        id: 'cl2',
        name: 'Versalite Rain Jacket',
        brand: { custom: 'Montbell' },
        category: 'clothing',
        weight: 182,
        role: {},
        description: 'GORE-TEX Infinium 風雨衣，含腋下拉鍊',
        usedCount: 10,
        price: 6200,
        currency: 'TWD',
        acquiredDate: '2024-06-15',
    },
    {
        id: 'cl3',
        name: 'Alpha Direct 90 Hoodie',
        brand: { custom: 'Senchi Designs' },
        category: 'clothing',
        weight: 124,
        role: {},
        description: '高透氣行進保暖中層',
        usedCount: 7,
        price: 3100,
        currency: 'TWD',
    },
    // cooking
    {
        id: 'ck1',
        name: 'Ti-Lite 550ml Pot',
        brand: { custom: 'TOAKS' },
        category: 'cooking',
        weight: 72,
        role: {},
        description: '超輕鈦鍋含蓋，單人煮水用',
        usedCount: 18,
        price: 1050,
        currency: 'TWD',
        acquiredDate: '2023-04-15',
    },
    {
        id: 'ck2',
        name: 'BRS-3000T Ultralight Stove',
        brand: { custom: 'BRS' },
        category: 'cooking',
        weight: 25,
        role: {},
        description: '25g 鈦合金攻頂爐頭',
        usedCount: 18,
        price: 450,
        currency: 'TWD',
        acquiredDate: '2023-04-15',
    },
];

const usageCounts = new Map(mockGears.map((gear) => [gear.id, gear.usedCount]));

const displayGears = computed(() => {
    const keyword = filterValue.value.trim().toLowerCase();
    if (!keyword) return mockGears;
    return mockGears.filter(
        (gear) =>
            gear.name.toLowerCase().includes(keyword) ||
            (gear.brand &&
                formatBrand(gear.brand).toLowerCase().includes(keyword)) ||
            (gear.description?.toLowerCase().includes(keyword) ?? false),
    );
});

const { displayGearCategories, gearsGroupByCategory } = useGearCategories(
    displayGears,
    isFiltered,
);

function showPreviewAction(action: string, context?: string) {
    toast.add({
        title: context ? `預覽 · ${action} · ${context}` : `預覽 · ${action}`,
    });
}

function previewCreateGear(category: GearCategory) {
    showPreviewAction(t('ACTION_CREATE_GEAR'), gearCategoryToLabel(category));
}
</script>
