<template>
    <div class="flex flex-col gap-6">
        <!-- Full Empty State Blueprint Table (Current + Future Roadmap) -->
        <div
            class="bg-surface-section rounded-xl border border-surface-border p-5 flex flex-col gap-3"
        >
            <div>
                <h3 class="text-base font-semibold text-color">
                    全站空白狀態插畫規劃藍圖（現有 5 組＋未來 Roadmap 4 組）
                </h3>
                <p class="text-sm text-color-light mt-0.5">
                    延續原本手繪墨線＋淡彩色鉛筆風格（深暖棕墨線＋新版大地色系），風格確認後可依此清單系統化產出對應插畫。
                </p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-left border-collapse">
                    <thead>
                        <tr
                            class="border-b border-surface-border text-xs text-color-lighter"
                        >
                            <th class="py-2 pr-4 font-semibold">插畫主題</th>
                            <th class="py-2 pr-4 font-semibold">意象構圖</th>
                            <th class="py-2 pr-4 font-semibold">適用情境</th>
                            <th class="py-2 font-semibold">階段</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-surface-border/60">
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                1. 裝備庫（Gear）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                輕量背包、登山杖、水壺、爐頭、地圖等平鋪
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                空裝備庫、選擇裝備無項目
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                現有
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                2. 行程與露營（Trip）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                山峰、輕量帳篷、松樹、琺瑯杯、睡墊
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                行程列表空狀態、打包清單空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                現有
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                3. 已封存／收納（Archived）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                微灰低彩度收納箱或摺疊收好的退役裝備
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                已封存裝備空狀態、匯入裝備空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                現有
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                4. 搜尋無結果（Search）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                打開的折疊山徑地圖、指北針、放大鏡
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                裝備庫搜尋無結果、篩選無符合項目
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                現有
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                5. 找不到行程（404）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                雲霧中的山徑木頭路標／分岔指標
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                找不到行程頁、公開行程已下架
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                現有
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                6. 願望清單（Wishlist）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                掛著吊牌的輕量裝備＋小星芒
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                裝備願望清單空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                Roadmap
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                7. 行程範本（Template）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                手繪打包清單紙條＋鉛筆與小背包
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                行程範本列表空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                Roadmap
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                8. 收藏行程（Saved）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                夾著書籤與樹葉的山岳筆記本
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                收藏清單空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                Roadmap
                            </td>
                        </tr>
                        <tr>
                            <td class="py-2.5 pr-4 font-medium text-color">
                                9. 實戰照片（Photos）
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                小相機與幾張手繪山景拍立得照片
                            </td>
                            <td class="py-2.5 pr-4 text-color-light">
                                裝備被 Tag 的照片總覽空狀態
                            </td>
                            <td class="py-2.5 text-xs text-color-lighter">
                                Roadmap
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Reusable Illustration Prompt Guide -->
        <div
            class="bg-surface-section rounded-xl border border-surface-border p-5 flex flex-col gap-3"
        >
            <div
                class="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
                <div>
                    <h3 class="text-base font-semibold text-color">
                        手繪水彩插畫共用 Prompt 範本（協作規範）
                    </h3>
                    <p class="text-sm text-color-light mt-0.5">
                        未來新增插畫或與他人協作時，請先上傳
                        <code
                            class="text-xs px-1 py-0.5 rounded bg-surface-subtle"
                        >
                            public/image/empty-camping.webp
                        </code>
                        與新版
                        <code
                            class="text-xs px-1 py-0.5 rounded bg-surface-subtle"
                        >
                            empty-gear.webp
                        </code>
                        作為風格參考圖，再套用以下 Prompt（僅替換
                        <code
                            class="text-xs px-1 py-0.5 rounded bg-surface-subtle"
                        >
                            SUBJECT
                        </code>
                        即可）。
                    </p>
                </div>
                <UButton
                    color="neutral"
                    variant="outline"
                    size="sm"
                    :icon="
                        copied
                            ? 'i-material-symbols-light-check-rounded'
                            : 'i-material-symbols-light-content-copy-outline-rounded'
                    "
                    :label="copied ? '已複製 Prompt' : '複製 Prompt'"
                    class="shrink-0 self-start sm:self-center"
                    @click="copyPrompt"
                />
            </div>

            <div class="relative">
                <pre
                    :class="[
                        'bg-surface-ground border border-surface-border rounded-lg p-4 text-xs leading-relaxed text-color overflow-x-auto whitespace-pre-wrap font-mono',
                        !isPromptExpanded && 'max-h-[5.5rem] overflow-hidden',
                    ]"
                    >{{ ILLUSTRATION_PROMPT }}</pre>
                <div
                    v-if="!isPromptExpanded"
                    class="pointer-events-none absolute inset-x-px bottom-px h-10 rounded-b-lg bg-gradient-to-t from-surface-ground to-transparent"
                />
            </div>

            <div class="flex items-center justify-between gap-2">
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    :icon="
                        isPromptExpanded
                            ? 'i-material-symbols-light-expand-less-rounded'
                            : 'i-material-symbols-light-expand-more-rounded'
                    "
                    :label="
                        isPromptExpanded ? '收合 Prompt' : '展開完整 Prompt'
                    "
                    @click="isPromptExpanded = !isPromptExpanded"
                />
                <span class="text-xs text-color-lighter">
                    建議模型：Nano Banana（透明底 8-bit RGBA PNG，寬度約
                    500–680px）
                </span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const ILLUSTRATION_PROMPT = `Draw a simple, loose, charmingly wobbly hand-drawn watercolor illustration for Everygram (a Japanese-minimalist hiking gear app), strictly matching the EXACT art style of the attached reference images (empty-camping.webp and empty-gear.webp).

SUBJECT:
[在這裡替換畫面主題，例如：a wooden hiking trail signpost with two blank arrows on a tiny grassy mound with a small pine tree and misty mountains behind]

STYLE & LINEWORK (CRITICAL):
- Keep it simple, naive, and casually hand-drawn with slightly uneven, wobbly dark ink outlines — like a friendly doodle in a Japanese hiking sketchbook.
- Soft, transparent Japanese watercolor washes with subtle brush texture.
- DO NOT make it polished vector, corporate, glossy, or overly realistic/intricate (avoid complex metalwork, realistic reflections, dense perspective shading, or tiny tick marks/numbers).
- Add 2–3 tiny hand-drawn grass tufts and small pebbles around the base to ground the vignette naturally.

COLOR PALETTE:
- Muted Japanese outdoor earth tones: soft sage green, olive green, dusty slate blue, warm beige/sand, and muted terracotta-rust accents.
- (Optional: for archived/empty muted states, lower the saturation into soft warm gray, dusty beige, and faded sage-gray.)

COMPOSITION & OUTPUT:
- Centered vignette with generous margin on a pure solid white (#FFFFFF) background.
- 4:3 landscape aspect ratio.
- No frame, no border, no drop shadow, and no text/letters/numbers.`;

const isPromptExpanded = ref(false);
const copied = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

const copyPrompt = async () => {
    try {
        await navigator.clipboard.writeText(ILLUSTRATION_PROMPT);
        copied.value = true;
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
            copied.value = false;
        }, 2000);
    } catch {
        // Fallback ignored if clipboard permission unavailable
    }
};
</script>
