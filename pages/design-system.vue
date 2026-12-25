<template>
    <div class="max-w-6xl mx-auto py-4 lg:py-8">
        <div class="grid grid-cols-12 gap-6 lg:gap-10 items-start">
            <!-- Left Sticky Navigation -->
            <aside
                class="hidden lg:flex lg:col-span-3 flex-col gap-1 sticky"
                style="top: calc(var(--app-header-height) + 1.5rem)"
            >
                <div
                    class="text-xs font-semibold uppercase tracking-wider text-color-lighter px-3 mb-2"
                >
                    Design System
                </div>
                <a
                    v-for="section in tocSections"
                    :key="section.id"
                    :href="`#${section.id}`"
                    class="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-color-light hover:text-color hover:bg-eg-brown-200/50 transition-colors"
                >
                    <UIcon
                        :name="section.icon"
                        class="size-4 text-eg-brown-400 shrink-0"
                    />
                    <span>{{ section.label }}</span>
                </a>
                <div class="mt-4 pt-4 border-t border-surface-border px-3">
                    <NuxtLink
                        to="/design-system-gears"
                        class="inline-flex items-center gap-1.5 text-xs font-medium text-eg-blue-600 hover:text-eg-blue-700 transition-colors"
                    >
                        <span>前往 /gears 互動預覽</span>
                        <UIcon
                            name="i-material-symbols-light-arrow-forward-rounded"
                            class="size-4"
                        />
                    </NuxtLink>
                </div>
            </aside>

            <!-- Main Content -->
            <main class="col-span-12 lg:col-span-9 flex flex-col gap-12">
                <!-- Page Hero (non-clickable board: no border) -->
                <header
                    class="bg-surface-card rounded-xl p-6 lg:p-8 flex flex-col gap-4"
                >
                    <div class="flex flex-wrap items-center gap-2">
                        <span
                            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-eg-brown-100 text-eg-brown-700 border border-eg-brown-200"
                        >
                            <UIcon
                                name="i-material-symbols-light-explore-outline-rounded"
                                class="size-4"
                            />
                            App：日系戶外極簡 (Direction A)
                        </span>
                        <span
                            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-eg-blue-100 text-eg-blue-700 border border-eg-blue-200"
                        >
                            <UIcon
                                name="i-material-symbols-light-menu-book-outline-rounded"
                                class="size-4"
                            />
                            Landing Page：輕戶外誌 (Direction C)
                        </span>
                    </div>
                    <h1
                        class="text-2xl lg:text-3xl font-semibold text-color tracking-tight"
                    >
                        Everygram Design System
                    </h1>
                    <p
                        class="text-base text-color-light leading-relaxed max-w-2xl"
                    >
                        告別傳統陰影卡片，改以溫潤的暖灰底色與純白區塊建立清楚層級。不可點擊的大塊面板不加框線，僅為可點擊卡片加上
                        1px
                        細框線與柔和漸變回饋；保留大地棕與天空藍的品牌基因，讓裝備管理與行程規劃更簡潔好閱讀。
                    </p>
                </header>

                <!-- 1. Design Principles -->
                <section
                    id="principles"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            設計風格原則
                        </h2>
                        <p class="text-sm text-color-light">
                            所有介面決策都以「低視覺噪音、清楚層級、快速掃描重量資訊」為最高指導原則。
                        </p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div
                            v-for="principle in principles"
                            :key="principle.number"
                            class="bg-surface-card rounded-xl p-5 flex flex-col gap-2.5"
                        >
                            <div class="flex items-center justify-between">
                                <span
                                    class="text-xs font-semibold tabular-nums text-eg-brown-500 bg-eg-brown-100 border border-eg-brown-200/80 px-2 py-0.5 rounded-md"
                                >
                                    {{ principle.number }}
                                </span>
                                <UIcon
                                    :name="principle.icon"
                                    class="size-4 text-color-lighter"
                                />
                            </div>
                            <h3 class="text-base font-semibold text-color">
                                {{ principle.title }}
                            </h3>
                            <p class="text-sm text-color-light leading-relaxed">
                                {{ principle.description }}
                            </p>
                        </div>
                    </div>

                    <!-- App vs Landing scope -->
                    <div
                        class="bg-surface-card rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                        <div class="flex flex-col gap-1.5">
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-eg-brown-600"
                            >
                                Core App（裝備庫 / 行程 / 打包清單）
                            </div>
                            <div class="text-sm font-medium text-color">
                                方向 A：日系戶外極簡
                            </div>
                            <p class="text-xs text-color-light leading-relaxed">
                                暖米頁底（#f7f6f3）搭配純白容器與 1px
                                細邊框，強調列表掃描速度、清楚的資訊密度與克制的視覺干擾。
                            </p>
                        </div>
                        <div
                            class="flex flex-col gap-1.5 md:border-l md:border-surface-border md:pl-6"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-eg-blue-600"
                            >
                                Landing Page & 公開分享（首頁 / 公開行程）
                            </div>
                            <div class="text-sm font-medium text-color">
                                方向 C：輕戶外誌（Editorial）
                            </div>
                            <p class="text-xs text-color-light leading-relaxed">
                                共用同一套色彩與字體
                                Token，但放大標題對比、留白呼吸感與山野影像比例，營造戶外雜誌般的敘事氛圍。
                            </p>
                        </div>
                    </div>
                </section>

                <!-- 2. Brand Color Roles (Brown vs Blue) -->
                <section
                    id="color-roles"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            色彩分工：大地棕 × 天空藍
                        </h2>
                        <p class="text-sm text-color-light">
                            一句話原則：<strong>大地棕負責「看什麼」（品牌氣質與資訊層級）</strong>，<strong>天空藍負責「點什麼」（互動引導與主要操作）</strong>。
                        </p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <!-- Earth Brown Role -->
                        <div
                            class="bg-surface-card rounded-xl overflow-hidden flex flex-col"
                        >
                            <div
                                class="px-5 py-4 bg-eg-brown-100 border-b border-eg-brown-200 flex items-center justify-between"
                            >
                                <div>
                                    <div
                                        class="text-xs font-semibold text-eg-brown-600"
                                    >
                                        PRIMARY · eg-brown
                                    </div>
                                    <h3
                                        class="text-base font-semibold text-eg-brown-800"
                                    >
                                        大地棕 — 品牌靈魂與靜態層級
                                    </h3>
                                </div>
                                <span
                                    class="size-8 rounded-lg bg-eg-brown-500 border border-eg-brown-600/20 shrink-0"
                                />
                            </div>
                            <div class="p-5 flex flex-col gap-3 text-sm">
                                <ul
                                    class="flex flex-col gap-2 text-color-light list-none p-0"
                                >
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-brown-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong>重量數字與裝備數據</strong
                                            >（如重量標籤、統計總重）
                                        </span>
                                    </li>
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-brown-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong>導覽選中態與分類索引</strong
                                            >（側邊欄 active / hover）
                                        </span>
                                    </li>
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-brown-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong>空間暖中性基底</strong
                                            >（暖灰頁底、細框線、柔和卡片分隔）
                                        </span>
                                    </li>
                                </ul>
                                <div
                                    class="pt-3 border-t border-surface-border flex flex-wrap gap-2"
                                >
                                    <span
                                        class="tabular-nums text-xs font-semibold text-eg-brown-700 bg-eg-brown-100 border border-eg-brown-200 rounded-md px-2.5 py-1"
                                    >
                                        485 g
                                    </span>
                                    <span
                                        class="text-xs font-medium text-eg-brown-800 bg-eg-brown-200/70 rounded-md px-2.5 py-1"
                                    >
                                        睡眠系統 (6)
                                    </span>
                                </div>
                            </div>
                        </div>

                        <!-- Sky Blue Role -->
                        <div
                            class="bg-surface-card rounded-xl overflow-hidden flex flex-col"
                        >
                            <div
                                class="px-5 py-4 bg-eg-blue-100 border-b border-eg-blue-200 flex items-center justify-between"
                            >
                                <div>
                                    <div
                                        class="text-xs font-semibold text-eg-blue-600"
                                    >
                                        SECONDARY / ACTION · eg-blue
                                    </div>
                                    <h3
                                        class="text-base font-semibold text-eg-blue-800"
                                    >
                                        天空藍 — 行動引導與互動焦點
                                    </h3>
                                </div>
                                <span
                                    class="size-8 rounded-lg bg-eg-blue-500 border border-eg-blue-600/20 shrink-0"
                                />
                            </div>
                            <div class="p-5 flex flex-col gap-3 text-sm">
                                <ul
                                    class="flex flex-col gap-2 text-color-light list-none p-0"
                                >
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-blue-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong>頁面主要 CTA 按鈕</strong
                                            >（新增裝備、建立行程、儲存）
                                        </span>
                                    </li>
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-blue-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong
                                                >互動連結與 Focus 狀態</strong
                                            >（文字連結、輸入框聚焦外框）
                                        </span>
                                    </li>
                                    <li class="flex items-start gap-2">
                                        <UIcon
                                            name="i-material-symbols-light-check-rounded"
                                            class="size-4 text-eg-blue-600 shrink-0 mt-0.5"
                                        />
                                        <span>
                                            <strong>啟用／公開／篩選狀態</strong
                                            >（已公開行程標籤、篩選中徽章）
                                        </span>
                                    </li>
                                </ul>
                                <div
                                    class="pt-3 border-t border-surface-border flex flex-wrap items-center gap-2"
                                >
                                    <UButton
                                        color="secondary"
                                        size="xs"
                                        icon="i-material-symbols-light-add-rounded"
                                        class="rounded-lg"
                                        label="新增裝備"
                                    />
                                    <span
                                        class="inline-flex items-center gap-1 text-xs font-medium text-eg-blue-700 bg-eg-blue-100 border border-eg-blue-200 rounded-md px-2 py-0.5"
                                    >
                                        <UIcon
                                            name="i-material-symbols-light-language"
                                            class="size-3.5"
                                        />
                                        已公開
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 3. Design Tokens -->
                <section
                    id="tokens"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            Design Tokens
                        </h2>
                        <p class="text-sm text-color-light">
                            定義於
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >assets/css/tailwind.css</code
                            >，全站元件統一引用語意變數。
                        </p>
                    </div>

                    <!-- Warm Surface & Text Tokens -->
                    <div
                        class="bg-surface-card rounded-xl p-5 flex flex-col gap-5"
                    >
                        <h3 class="text-sm font-semibold text-color">
                            表面與文字層級（Warm Neutral Surface & Text）
                        </h3>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div
                                v-for="token in surfaceTokens"
                                :key="token.name"
                                class="border border-surface-border rounded-lg overflow-hidden"
                            >
                                <div
                                    class="h-12 w-full border-b border-surface-border/70"
                                    :style="{
                                        backgroundColor: `var(${token.name})`,
                                    }"
                                />
                                <div class="p-2.5 bg-surface-card">
                                    <div
                                        class="text-xs font-medium text-color truncate"
                                    >
                                        {{ token.label }}
                                    </div>
                                    <div
                                        class="text-[11px] font-mono text-color-lighter mt-0.5"
                                    >
                                        {{ token.name }}
                                    </div>
                                    <div
                                        class="text-[11px] font-mono text-color-light tabular-nums"
                                    >
                                        {{ tokenValues[token.name] }}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div
                            v-for="scale in brandScales"
                            :key="scale.title"
                            class="flex flex-col gap-3 pt-2"
                        >
                            <h3 class="text-sm font-semibold text-color">
                                {{ scale.title }}
                            </h3>
                            <div
                                class="grid grid-cols-5 sm:grid-cols-11 gap-1.5"
                            >
                                <div
                                    v-for="swatch in scale.swatches"
                                    :key="swatch.token"
                                    class="flex flex-col gap-1"
                                >
                                    <div
                                        class="h-10 rounded-md border border-black/5"
                                        :class="swatch.backgroundClass"
                                    />
                                    <div
                                        class="text-[11px] font-medium text-color tabular-nums"
                                    >
                                        {{ swatch.step }}
                                    </div>
                                    <div
                                        class="text-[10px] font-mono text-color-lighter"
                                    >
                                        {{ tokenValues[swatch.token] }}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Elevation & Radius -->
                    <div
                        class="bg-surface-card rounded-xl p-5 flex flex-col gap-4"
                    >
                        <h3 class="text-base font-semibold text-color">
                            高度層級與框線原則（Surface & Border Rules）
                        </h3>
                        <div
                            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
                        >
                            <div
                                class="rounded-xl p-4 bg-surface-ground flex flex-col gap-1.5"
                            >
                                <div
                                    class="text-xs font-semibold text-eg-brown-600"
                                >
                                    Level 0 · Canvas
                                </div>
                                <div class="text-base font-medium text-color">
                                    暖米頁底
                                </div>
                                <div
                                    class="text-xs text-color-lighter font-mono"
                                >
                                    bg-surface-ground
                                </div>
                            </div>
                            <div
                                class="rounded-xl p-4 bg-surface-card ring-1 ring-surface-border/40 flex flex-col gap-1.5"
                            >
                                <div
                                    class="text-xs font-semibold text-eg-brown-600"
                                >
                                    Level 1a · Static Board
                                </div>
                                <div class="text-base font-medium text-color">
                                    不可點擊區塊（無框線）
                                </div>
                                <div
                                    class="text-xs text-color-lighter font-mono"
                                >
                                    bg-surface-card rounded-xl
                                </div>
                            </div>
                            <div
                                class="rounded-xl p-4 bg-surface-card border border-surface-border flex flex-col gap-1.5"
                            >
                                <div
                                    class="text-xs font-semibold text-eg-blue-600"
                                >
                                    Level 1b · Clickable Card
                                </div>
                                <div class="text-base font-medium text-color">
                                    可點擊卡片（1px 細框線）
                                </div>
                                <div
                                    class="text-xs text-color-lighter font-mono"
                                >
                                    border border-surface-border
                                </div>
                            </div>
                            <div
                                class="rounded-xl p-4 bg-surface-overlay border border-surface-border shadow-lg flex flex-col gap-1.5"
                            >
                                <div
                                    class="text-xs font-semibold text-eg-blue-600"
                                >
                                    Level 3 · Overlay
                                </div>
                                <div class="text-base font-medium text-color">
                                    浮層專用（Modal / Menu）
                                </div>
                                <div
                                    class="text-xs text-color-lighter font-mono"
                                >
                                    shadow-lg border-surface-border
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 4. Typography -->
                <section
                    id="typography"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            字體與數字層級
                        </h2>
                        <p class="text-sm text-color-light">
                            移除全域字距
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >letter-spacing: 0.5px</code
                            >，讓中英文與數字緊實自然；重量欄位全面採用
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >tabular-nums</code
                            >
                            垂直對齊。
                        </p>
                    </div>

                    <div
                        class="bg-surface-card rounded-xl divide-y divide-surface-border"
                    >
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div
                                class="text-2xl font-semibold text-color tracking-tight"
                            >
                                裝備庫 My Gears
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Page Title · 24px · font-semibold · #2b2622
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div class="text-xl font-semibold text-color">
                                背負系統 Base Gears
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Section Title · 20px · font-semibold
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div class="text-lg font-semibold text-color">
                                睡眠系統 Sleeping System
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Category · 18px · font-semibold
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div class="text-base font-medium text-color">
                                Therm-a-Rest NeoAir XLite NXT
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Primary Text / Item Title · 16px · text-base
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div class="text-sm text-color-light">
                                使用 12 次 · NT$ 6,800 · 2 年 4 個月
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Secondary Text / Brand / Meta · 14px · text-sm
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                        >
                            <div class="text-xs text-color-lighter">
                                僅用於極次要輔助註記（如 token 名稱、微標籤）
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Auxiliary Caption · 12px · text-xs
                            </div>
                        </div>
                        <div
                            class="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                            <div class="flex items-center gap-3 tabular-nums">
                                <GearWeightTag :weight="370" size="sm" />
                                <GearWeightTag :weight="1120" size="sm" />
                                <GearWeightTag :weight="6450" size="sm" />
                            </div>
                            <div class="text-xs font-mono text-color-lighter">
                                Weight · 14px · tabular-nums · font-medium
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 5. Icon System (Material Symbols) -->
                <section
                    id="icons"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            Icon 系統（Material Symbols）
                        </h2>
                        <p class="text-sm text-color-light">
                            全站統一使用
                            <strong
                                >Material Symbols Light（微調至約 300
                                中間線條粗細）</strong
                            >（透過
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >@iconify-json/material-symbols-light</code
                            >
                            以
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >i-material-symbols-light-*</code
                            >
                            引用）。按鈕與輸入框使用
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >18px</code
                            >，選單項目使用
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >20px</code
                            >
                            搭配淡一階的
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >text-color-lighter</code
                            >。
                        </p>
                    </div>

                    <div
                        class="bg-surface-card rounded-xl p-5 lg:p-6 flex flex-col gap-4"
                    >
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div
                                v-for="item in materialSymbolShowcase"
                                :key="item.icon"
                                class="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-surface-ground/70"
                            >
                                <UIcon
                                    :name="item.icon"
                                    class="size-6 text-color-light shrink-0"
                                />
                                <div class="min-w-0">
                                    <div class="text-sm text-color truncate">
                                        {{ item.label }}
                                    </div>
                                    <div
                                        class="text-[11px] font-mono text-color-lighter truncate"
                                    >
                                        {{ item.short }}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- 6. Core Components -->
                <section
                    id="components"
                    class="flex flex-col gap-6"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            核心元件規範
                        </h2>
                        <p class="text-sm text-color-light">
                            按鈕與輸入框統一為
                            <code
                                class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                >rounded-lg</code
                            >，圖示全面採用 Material Symbols。
                        </p>
                    </div>

                    <!-- Buttons & Inputs -->
                    <div
                        class="bg-surface-card rounded-xl p-5 flex flex-col gap-6"
                    >
                        <div class="flex flex-col gap-3">
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Buttons 按鈕層級
                            </div>
                            <div class="flex flex-wrap items-center gap-3">
                                <UButton
                                    color="secondary"
                                    size="lg"
                                    icon="i-material-symbols-light-add-rounded"
                                    label="主要操作 (Sky Blue)"
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-upload-rounded"
                                    label="次要操作 (Outline)"
                                />
                                <UButton
                                    color="neutral"
                                    variant="ghost"
                                    size="lg"
                                    icon="i-material-symbols-light-archive-outline-rounded"
                                    label="輔助操作 (Ghost)"
                                />
                                <UButton
                                    color="neutral"
                                    variant="ghost"
                                    size="lg"
                                    square
                                    icon="i-material-symbols-light-archive-outline-rounded"
                                    aria-label="輔助操作 (Ghost Icon)"
                                />
                                <UButton
                                    color="primary"
                                    variant="soft"
                                    size="lg"
                                    icon="i-material-symbols-light-star-outline-rounded"
                                    label="品牌柔和態 (Brown Soft)"
                                />
                                <UButton
                                    color="error"
                                    variant="soft"
                                    size="lg"
                                    icon="i-material-symbols-light-delete-outline-rounded"
                                    label="危險操作"
                                />
                                <UButton
                                    color="secondary"
                                    size="xl"
                                    trailing-icon="i-material-symbols-light-arrow-forward-rounded"
                                    label="大尺寸 CTA (XL)"
                                />
                            </div>
                            <div
                                class="mt-2 p-4 rounded-xl bg-eg-brown-400 flex flex-wrap items-center gap-3"
                            >
                                <span
                                    class="text-xs font-medium text-white/85 mr-1"
                                >
                                    深色／品牌底背景（Hero）：
                                </span>
                                <UButton
                                    color="neutral"
                                    size="lg"
                                    trailing-icon="i-material-symbols-light-arrow-forward-rounded"
                                    class="bg-white text-color hover:bg-eg-brown-50 disabled:bg-white aria-disabled:bg-white disabled:text-color"
                                    label="反白主要 CTA"
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-arrow-downward-rounded"
                                    class="bg-transparent text-white ring-white/60 hover:bg-white/15 hover:ring-white disabled:bg-transparent aria-disabled:bg-transparent"
                                    label="反白次要操作 (LG)"
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="sm"
                                    icon="i-material-symbols-light-translate-rounded"
                                    class="bg-transparent text-white ring-white/60 hover:bg-white/15 hover:ring-white disabled:bg-transparent aria-disabled:bg-transparent"
                                    label="反白次要操作 (SM)"
                                />
                            </div>
                        </div>

                        <!-- Segmented Select / Tabs -->
                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Segmented Select 分段切換
                            </div>
                            <p class="text-sm text-color-light">
                                使用
                                <code
                                    class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                    >SegmentedSelect</code
                                >
                                進行視圖切換與篩選（如重量分布圖切換、打包清單篩選、行程日期模式），採凹槽底色與無陰影白色選中態。
                            </p>
                            <div class="flex flex-wrap items-center gap-4">
                                <SegmentedSelect
                                    v-model="demoSegmentedView"
                                    :options="demoSegmentedViewOptions"
                                    size="sm"
                                />
                                <SegmentedSelect
                                    v-model="demoSegmentedFilter"
                                    :options="demoSegmentedFilterOptions"
                                    size="md"
                                />
                            </div>
                        </div>

                        <!-- Button States: Disabled & Loading -->
                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Button States 按鈕狀態（Disabled / Loading）
                            </div>
                            <p class="text-sm text-color-light">
                                所有按鈕在
                                <code
                                    class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                    >disabled</code
                                >
                                或
                                <code
                                    class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                    >loading</code
                                >
                                狀態下，均維持原本的底色與框線層級並以
                                <code
                                    class="text-xs bg-surface-subtle px-1.5 py-0.5 rounded"
                                    >opacity-55</code
                                >
                                降階，不變成透明無底。
                            </p>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div
                                    class="flex flex-wrap items-center gap-2.5"
                                >
                                    <span
                                        class="text-xs font-mono text-color-lighter w-16"
                                        >Disabled</span
                                    >
                                    <UButton
                                        color="secondary"
                                        size="lg"
                                        icon="i-material-symbols-light-add-rounded"
                                        label="主要操作"
                                        disabled
                                    />
                                    <UButton
                                        color="neutral"
                                        variant="outline"
                                        size="lg"
                                        icon="i-material-symbols-light-upload-rounded"
                                        label="次要操作"
                                        disabled
                                    />
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="lg"
                                        icon="i-material-symbols-light-archive-outline-rounded"
                                        label="輔助操作"
                                        disabled
                                    />
                                    <UButton
                                        color="primary"
                                        variant="soft"
                                        size="lg"
                                        icon="i-material-symbols-light-star-outline-rounded"
                                        label="品牌柔和"
                                        disabled
                                    />
                                    <UButton
                                        color="error"
                                        variant="soft"
                                        size="lg"
                                        icon="i-material-symbols-light-delete-outline-rounded"
                                        label="危險操作"
                                        disabled
                                    />
                                </div>
                                <div
                                    class="flex flex-wrap items-center gap-2.5"
                                >
                                    <span
                                        class="text-xs font-mono text-color-lighter w-16"
                                        >Loading</span
                                    >
                                    <UButton
                                        color="secondary"
                                        size="lg"
                                        label="主要操作"
                                        loading
                                    />
                                    <UButton
                                        color="neutral"
                                        variant="outline"
                                        size="lg"
                                        label="次要操作"
                                        loading
                                    />
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="lg"
                                        label="輔助操作"
                                        loading
                                    />
                                    <UButton
                                        color="primary"
                                        variant="soft"
                                        size="lg"
                                        label="品牌柔和"
                                        loading
                                    />
                                    <UButton
                                        color="error"
                                        variant="soft"
                                        size="lg"
                                        label="危險操作"
                                        loading
                                    />
                                </div>
                            </div>
                            <div
                                class="p-4 rounded-xl bg-eg-brown-400 flex flex-wrap items-center gap-3"
                            >
                                <span
                                    class="text-xs font-medium text-white/85 mr-1"
                                >
                                    Hero 反白狀態：
                                </span>
                                <UButton
                                    color="neutral"
                                    size="lg"
                                    class="bg-white text-color disabled:bg-white aria-disabled:bg-white disabled:text-color"
                                    label="反白 CTA (Disabled)"
                                    disabled
                                />
                                <UButton
                                    color="neutral"
                                    size="lg"
                                    class="bg-white text-color disabled:bg-white aria-disabled:bg-white disabled:text-color"
                                    label="反白 CTA (Loading)"
                                    loading
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    class="bg-transparent text-white ring-white/60 disabled:bg-transparent aria-disabled:bg-transparent disabled:hover:bg-transparent disabled:hover:ring-white/60"
                                    label="反白次要 (Disabled)"
                                    disabled
                                />
                            </div>
                        </div>

                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Search & Input 搜尋框（與卡片同色暖細框）
                            </div>
                            <div class="max-w-sm">
                                <UInput
                                    v-model="demoSearch"
                                    size="lg"
                                    icon="i-material-symbols-light-search-rounded"
                                    placeholder="搜尋裝備名稱、品牌或備註..."
                                    class="w-full"
                                />
                            </div>
                        </div>

                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Badges & Tags 標籤
                            </div>
                            <div class="flex flex-wrap items-center gap-2.5">
                                <span
                                    class="tabular-nums text-xs font-semibold text-eg-brown-700 bg-eg-brown-100 border border-eg-brown-200 rounded-md px-2.5 py-1"
                                >
                                    620 g
                                </span>
                                <span
                                    class="inline-flex items-center gap-1 text-sm font-normal text-eg-blue-700 bg-eg-blue-100 rounded-md px-2.5 py-0.5"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-language"
                                        class="size-4"
                                    />
                                    公開行程
                                </span>
                                <span
                                    class="text-sm font-normal text-color-light bg-surface-subtle rounded-md px-2.5 py-0.5 tabular-nums"
                                >
                                    14 件裝備
                                </span>
                                <span
                                    class="text-sm font-normal text-color-light bg-surface-subtle rounded-md px-2.5 py-0.5"
                                >
                                    已損壞
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- Pattern 1: Bordered Gear Cards (Pilot Pattern for /gears) -->
                    <div class="flex flex-col gap-3">
                        <div class="flex items-center justify-between">
                            <div>
                                <h3 class="text-sm font-semibold text-color">
                                    裝備卡片模式：無陰影 1px 細框線卡片（/gears
                                    套用）
                                </h3>
                                <p class="text-xs text-color-light mt-0.5">
                                    保留裝備卡片的瀏覽溫度與呼吸感，移除陰影改採
                                    1px
                                    暖灰細框線與卡片內細分隔底欄；與行程卡片統一採用「框線加深
                                    + 極淡暖底（eg-brown-50）+
                                    標題轉天空藍」的柔和 Hover 邏輯。
                                </p>
                            </div>
                        </div>

                        <div class="flex flex-col gap-3">
                            <div
                                class="flex items-center justify-between gap-3 py-2"
                            >
                                <div class="flex items-center gap-3 min-w-0">
                                    <GearCategoryAvatar
                                        category="sleeping"
                                        size="medium"
                                    />
                                    <span
                                        class="text-lg font-semibold text-color"
                                    >
                                        睡眠系統
                                    </span>
                                    <span
                                        class="text-sm text-color-lighter tabular-nums"
                                    >
                                        ({{ sampleGears.length }})
                                    </span>
                                </div>
                                <div class="flex items-center">
                                    <UButton
                                        color="neutral"
                                        variant="ghost"
                                        size="md"
                                        square
                                        icon="i-material-symbols-light-add-rounded"
                                        aria-label="Add gear"
                                    />
                                </div>
                            </div>

                            <div
                                class="grid grid-cols-1 md:grid-cols-2 gap-3.5"
                            >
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
                                        <GearWeightTag
                                            :weight="gear.weight"
                                            size="sm"
                                        />
                                    </template>
                                    <template #info-right>
                                        <span
                                            class="text-sm text-color-lighter tabular-nums"
                                        >
                                            {{ gear.privateNote }}
                                        </span>
                                    </template>
                                </GearCardHorizontal>
                            </div>
                        </div>
                    </div>

                    <!-- Pattern 2: Bordered Trip Card Preview -->
                    <div class="flex flex-col gap-3">
                        <div>
                            <h3 class="text-sm font-semibold text-color">
                                行程卡片模式：1px 暖灰細框線卡片（無陰影）
                            </h3>
                            <p class="text-xs text-color-light mt-0.5">
                                以照片為主的瀏覽型頁面（如
                                /trips、公開行程）保留卡片結構，移除陰影改採 1px
                                暖灰細框線與柔和 Hover 漸變。
                            </p>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TripCard
                                :trip="sampleTrip"
                                :pack-weight="6420"
                                :is-public="true"
                            />
                        </div>
                    </div>
                </section>

                <!-- 6. Forms & Inputs -->
                <section
                    id="forms"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            表單與輸入元件（Forms & Inputs）
                        </h2>
                        <p class="text-sm text-color-light">
                            所有主要表單欄位預設
                            16px（md:text-base）、與卡片同色 1px 暖細框線，Focus
                            時呈現大地棕 1px 內框 +
                            柔和外擴光暈，並與按鈕精準等高（40px / 44px）。
                        </p>
                    </div>

                    <div
                        class="bg-surface-card rounded-xl p-5 lg:p-6 flex flex-col gap-6"
                    >
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <!-- Input with a button inside -->
                            <div class="flex flex-col gap-2">
                                <label class="text-sm font-medium text-color">
                                    合併排版（InputWithButton：Input + Button）
                                </label>
                                <InputWithButton
                                    v-model="demoLink"
                                    placeholder="https://"
                                    class="w-full"
                                    button-label="貼上"
                                    button-icon="i-material-symbols-light-content-paste-rounded"
                                    @button-click="
                                        demoLink = 'https://example.com'
                                    "
                                />
                                <p class="text-xs text-color-light">
                                    按鈕放在欄位內，用於貼上等幫忙填寫欄位的輔助動作；手機不顯示按鈕，直接用欄位貼上。
                                </p>
                            </div>

                            <!-- Select -->
                            <div class="flex flex-col gap-2">
                                <label class="text-sm font-medium text-color">
                                    下拉選單（USelect）
                                </label>
                                <USelect
                                    v-model="demoCategory"
                                    :items="demoCategoryOptions"
                                    size="lg"
                                    class="w-full"
                                />
                            </div>

                            <!-- InputNumber -->
                            <div class="flex flex-col gap-2">
                                <label class="text-sm font-medium text-color">
                                    數值輸入（UInputNumber · tabular-nums）
                                </label>
                                <UInputNumber
                                    v-model="demoWeight"
                                    :min="0"
                                    :step="10"
                                    size="lg"
                                    class="w-full"
                                />
                            </div>

                            <!-- Checkbox -->
                            <div class="flex flex-col gap-2 justify-center">
                                <label class="text-sm font-medium text-color">
                                    核取方塊（UCheckbox）
                                </label>
                                <div class="flex flex-col gap-2.5 pt-1">
                                    <UCheckbox
                                        v-model="demoCheckWorn"
                                        label="標記為穿戴裝備（不計入背包重量）"
                                    />
                                    <UCheckbox
                                        v-model="demoCheckPublic"
                                        label="公開分享此行程清單"
                                    />
                                </div>
                            </div>
                        </div>

                        <!-- Textarea -->
                        <div class="flex flex-col gap-2">
                            <label class="text-sm font-medium text-color">
                                多行備註（UTextarea）
                            </label>
                            <UTextarea
                                v-model="demoNote"
                                :rows="3"
                                placeholder="輸入裝備使用心得、購買通路或個人筆記..."
                                class="w-full"
                            />
                        </div>
                    </div>
                </section>

                <!-- 7. Overlays (Dialog, Dropdown, Drawer, Slideover, Popover, Tooltip) -->
                <section
                    id="overlays"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            浮層與互動選單（Overlays）
                        </h2>
                        <p class="text-sm text-color-light">
                            屬於 Level 3 浮層元素，保留柔和陰影與 1px
                            暖框線以明確區分前景操作與背景內容。以下按鈕皆可實際點擊體驗。
                        </p>
                    </div>

                    <div
                        class="bg-surface-card rounded-xl p-5 lg:p-6 flex flex-col gap-6"
                    >
                        <div class="flex flex-wrap items-center gap-3">
                            <!-- Dialog / Modal -->
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                icon="i-material-symbols-light-dialogs-outline-rounded"
                                label="開啟 Dialog (UModal)"
                                @click="isDemoModalOpen = true"
                            />

                            <!-- Dropdown Menu (default left-aligned) -->
                            <UDropdownMenu
                                :items="demoDropdownItems"
                                :content="{ align: 'start' }"
                                :modal="false"
                            >
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-keyboard-arrow-down-rounded"
                                    trailing
                                    label="Dropdown 預設靠左"
                                />
                            </UDropdownMenu>

                            <!-- Dropdown Menu (optional right-aligned) -->
                            <UDropdownMenu
                                :items="demoDropdownItems"
                                :content="{ align: 'end' }"
                                :modal="false"
                            >
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-keyboard-arrow-down-rounded"
                                    trailing
                                    label="Dropdown 靠右 (align: end)"
                                />
                            </UDropdownMenu>

                            <!-- Drawer (Bottom Sheet) -->
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                icon="i-material-symbols-light-bottom-drawer-outline-rounded"
                                label="開啟 Drawer (UDrawer)"
                                @click="isDemoDrawerOpen = true"
                            />

                            <!-- Slideover -->
                            <UButton
                                color="neutral"
                                variant="outline"
                                size="lg"
                                icon="i-material-symbols-light-side-navigation"
                                label="開啟 Slideover (USlideover)"
                                @click="isDemoSlideoverOpen = true"
                            />

                            <!-- Popover -->
                            <UPopover>
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-chat-bubble-outline-rounded"
                                    label="開啟 Popover"
                                />
                                <template #content>
                                    <div class="p-4 w-72 flex flex-col gap-2">
                                        <div
                                            class="text-base font-semibold text-color"
                                        >
                                            重量統計說明
                                        </div>
                                        <p
                                            class="text-sm text-color-light leading-relaxed"
                                        >
                                            基礎重量包含背包、帳篷、睡袋與所有非消耗性裝備，不含食物、水與穿戴在身上的衣物。
                                        </p>
                                    </div>
                                </template>
                            </UPopover>

                            <!-- Tooltip (delayDuration: 0 via UApp, non-clickable trigger) -->
                            <UTooltip
                                text="將滑鼠移至圖示或說明標籤時立即顯示提示"
                            >
                                <span
                                    class="inline-flex items-center gap-2 h-11 px-4 rounded-lg text-base text-color-light cursor-default select-none"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-info-outline-rounded"
                                        class="size-6 shrink-0"
                                    />
                                    <span>Hover Tooltip（立即出現）</span>
                                </span>
                            </UTooltip>
                        </div>
                    </div>

                    <!-- Live UModal -->
                    <UModal
                        v-model:open="isDemoModalOpen"
                        title="編輯裝備範例"
                        description="Dialog 採用純白浮層與柔和陰影，操作按鈕統一置於右下角（次要取消 + 天空藍主要儲存）。"
                    >
                        <template #body>
                            <div class="flex flex-col gap-4">
                                <div class="flex flex-col gap-1.5">
                                    <label
                                        class="text-sm font-medium text-color"
                                    >
                                        裝備名稱
                                    </label>
                                    <UInput
                                        model-value="Down Hugger 800 #3"
                                        size="lg"
                                    />
                                </div>
                                <div class="flex flex-col gap-1.5">
                                    <label
                                        class="text-sm font-medium text-color"
                                    >
                                        重量 (g)
                                    </label>
                                    <UInputNumber
                                        :model-value="531"
                                        size="lg"
                                    />
                                </div>
                            </div>
                        </template>
                        <template #footer>
                            <div class="flex justify-end gap-2.5 w-full">
                                <UButton
                                    color="neutral"
                                    variant="ghost"
                                    size="lg"
                                    label="取消"
                                    @click="isDemoModalOpen = false"
                                />
                                <UButton
                                    color="secondary"
                                    size="lg"
                                    label="儲存變更"
                                    @click="isDemoModalOpen = false"
                                />
                            </div>
                        </template>
                    </UModal>

                    <!-- Live UDrawer (Bottom Sheet) -->
                    <UDrawer
                        v-model:open="isDemoDrawerOpen"
                        title="行動版底部選單（Drawer）"
                        description="用於手機版的更多操作選單，樣式與 DropdownMenu 同步（16px 文字、淡一階 Icon、暖色點擊底色）。"
                    >
                        <template #body>
                            <div class="flex flex-col gap-0.5 pb-4">
                                <button
                                    type="button"
                                    class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 transition-colors cursor-pointer text-left"
                                    @click="isDemoDrawerOpen = false"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-edit-outline-rounded"
                                        class="size-6 text-color-lighter shrink-0"
                                    />
                                    <span>編輯裝備</span>
                                </button>
                                <button
                                    type="button"
                                    class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 transition-colors cursor-pointer text-left"
                                    @click="isDemoDrawerOpen = false"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-archive-outline-rounded"
                                        class="size-6 text-color-lighter shrink-0"
                                    />
                                    <span>封存裝備</span>
                                </button>
                                <div class="my-1 h-px bg-surface-border" />
                                <button
                                    type="button"
                                    class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-base text-danger hover:bg-[#fdf4f3] active:bg-[#fae8e6] transition-colors cursor-pointer text-left"
                                    @click="isDemoDrawerOpen = false"
                                >
                                    <UIcon
                                        name="i-material-symbols-light-delete-outline-rounded"
                                        class="size-6 opacity-75 shrink-0"
                                    />
                                    <span>刪除裝備</span>
                                </button>
                            </div>
                        </template>
                    </UDrawer>

                    <!-- Live USlideover (non-blocking for continuous workflow) -->
                    <USlideover
                        v-model:open="isDemoSlideoverOpen"
                        :overlay="false"
                        :modal="false"
                        title="裝備詳情側邊欄（Slideover）"
                        description="無黑底遮罩且不鎖定背景，適合連續點選不同裝備卡片時直接切換檢視詳情。"
                    >
                        <template #body>
                            <div class="flex flex-col gap-4">
                                <div class="flex items-center justify-between">
                                    <span class="text-sm text-color-light"
                                        >品牌</span
                                    >
                                    <span class="text-base text-color"
                                        >Montbell</span
                                    >
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-sm text-color-light"
                                        >重量</span
                                    >
                                    <GearWeightTag :weight="531" size="sm" />
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-sm text-color-light"
                                        >已出勤次數</span
                                    >
                                    <span
                                        class="text-base text-color tabular-nums"
                                        >9 次</span
                                    >
                                </div>
                            </div>
                        </template>
                    </USlideover>
                </section>

                <!-- 8. Feedback & Loading (Toast, Skeleton, Pagination) -->
                <section
                    id="feedback"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            狀態、載入與分頁（Feedback & Loading）
                        </h2>
                        <p class="text-sm text-color-light">
                            操作回饋（Toast、狀態膠囊）、骨架載入態（Skeleton）與分頁控制（Pagination）。
                        </p>
                    </div>

                    <div
                        class="bg-surface-card rounded-xl p-5 lg:p-6 flex flex-col gap-6"
                    >
                        <!-- Toast Triggers -->
                        <div class="flex flex-col gap-3">
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Toast 通知回饋
                            </div>
                            <div class="flex flex-wrap items-center gap-3">
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-check-circle-outline-rounded"
                                    label="觸發成功通知"
                                    @click="showSuccessToast"
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-error-outline-rounded"
                                    label="觸發錯誤通知"
                                    @click="showErrorToast"
                                />
                            </div>
                        </div>

                        <!-- Status chip -->
                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Status Chip 狀態膠囊（新增、儲存成功；約 2
                                秒自動收起，有「還原」時約 6 秒，不擋操作）
                            </div>
                            <div class="flex flex-wrap items-center gap-3">
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    icon="i-material-symbols-light-check-rounded"
                                    label="顯示狀態膠囊"
                                    @click="showStatus('已儲存')"
                                />
                                <UButton
                                    color="neutral"
                                    variant="outline"
                                    size="lg"
                                    label="可以還原"
                                    @click="
                                        showStatus('已儲存', {
                                            undo: () => showStatus('已還原'),
                                        })
                                    "
                                />
                                <span class="text-sm text-color-light">
                                    錯誤或需要閱讀的內容請用 Toast。
                                </span>
                            </div>
                        </div>

                        <!-- Skeleton -->
                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Skeleton 載入骨架（無陰影 1px 細框線 · opacity
                                0.5~0.95 呼吸閃爍）
                            </div>
                            <div
                                class="grid grid-cols-1 md:grid-cols-2 gap-3.5"
                            >
                                <div
                                    v-for="i in 2"
                                    :key="i"
                                    class="animate-eg-skeleton bg-surface-card rounded-xl border border-surface-border p-4 flex flex-col gap-3"
                                >
                                    <div class="flex items-center gap-4">
                                        <USkeleton
                                            class="size-16 rounded-lg shrink-0 animate-none bg-surface-subtle"
                                        />
                                        <div class="flex-1 flex flex-col gap-2">
                                            <USkeleton
                                                class="h-3.5 w-24 animate-none bg-surface-subtle"
                                            />
                                            <USkeleton
                                                class="h-4 w-48 animate-none bg-surface-subtle"
                                            />
                                            <USkeleton
                                                class="h-3.5 w-36 animate-none bg-surface-subtle"
                                            />
                                        </div>
                                    </div>
                                    <div
                                        class="pt-2.5 border-t border-surface-border/60 flex justify-between items-center"
                                    >
                                        <USkeleton
                                            class="h-6 w-16 rounded-md animate-none bg-surface-subtle"
                                        />
                                        <USkeleton
                                            class="h-4 w-28 animate-none bg-surface-subtle"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Pagination -->
                        <div
                            class="pt-5 border-t border-surface-border flex flex-col gap-3"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter"
                            >
                                Pagination 分頁（公開行程／後台列表）
                            </div>
                            <UPagination
                                v-model:page="demoPage"
                                :total="80"
                                :items-per-page="10"
                            />
                        </div>
                    </div>
                </section>

                <!-- 10. Empty States -->
                <section
                    id="empty-states"
                    class="flex flex-col gap-4"
                    style="
                        scroll-margin-top: calc(
                            var(--app-header-height) + 1rem
                        );
                    "
                >
                    <div class="flex flex-col gap-1">
                        <h2 class="text-lg font-semibold text-color">
                            空白狀態（Empty States）
                        </h2>
                        <p class="text-sm text-color-light">
                            全站 5
                            種手繪水彩空白狀態預覽（裝備庫、行程列表、已封存裝備、搜尋無結果、找不到行程
                            404），可直接切換淺色／深色外觀確認插圖表現。
                        </p>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div
                            class="bg-surface-ground rounded-xl border border-surface-border p-4"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter mb-2"
                            >
                                裝備庫（/gears、選擇裝備）
                            </div>
                            <EmptyState
                                :title="$t('INFO_NO_USER_GEARS')"
                                :description="$t('INFO_NO_USER_GEARS_DESC')"
                                image-src="/image/empty-gear.webp"
                            >
                                <template #actions>
                                    <UButton
                                        color="secondary"
                                        size="lg"
                                        icon="i-material-symbols-light-add-rounded"
                                        :label="$t('ACTION_CREATE_GEAR')"
                                    />
                                </template>
                            </EmptyState>
                        </div>

                        <div
                            class="bg-surface-ground rounded-xl border border-surface-border p-4"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter mb-2"
                            >
                                行程列表／打包清單（/trips、/trip/:id/packing）
                            </div>
                            <EmptyState
                                :title="$t('INFO_NO_USER_TRIPS')"
                                :description="$t('INFO_NO_USER_TRIPS_DESC')"
                                image-src="/image/empty-camping.webp"
                            >
                                <template #actions>
                                    <UButton
                                        color="neutral"
                                        variant="outline"
                                        size="lg"
                                        trailing
                                        icon="i-material-symbols-light-arrow-forward-rounded"
                                        :label="
                                            $t('ACTION_CREATE_GEAR_IN_GEARS')
                                        "
                                    />
                                    <UButton
                                        color="secondary"
                                        size="lg"
                                        icon="i-material-symbols-light-add-rounded"
                                        :label="$t('ACTION_CREATE_TRIP')"
                                    />
                                </template>
                            </EmptyState>
                        </div>

                        <div
                            class="bg-surface-ground rounded-xl border border-surface-border p-4"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter mb-2"
                            >
                                已封存裝備／匯入空狀態（/archived-gears）
                            </div>
                            <EmptyState
                                :title="$t('INFO_NO_ARCHIVED_GEARS')"
                                :description="$t('INFO_NO_ARCHIVED_GEARS_DESC')"
                                image-src="/image/empty-archived.webp"
                            />
                        </div>

                        <div
                            class="bg-surface-ground rounded-xl border border-surface-border p-4"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter mb-2"
                            >
                                搜尋／篩選無結果（/gears）
                            </div>
                            <EmptyState
                                :title="$t('INFO_NO_GEARS_FOUND')"
                                image-src="/image/empty-search.webp"
                            />
                        </div>

                        <div
                            class="bg-surface-ground rounded-xl border border-surface-border p-4 md:col-span-2"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wider text-color-lighter mb-2"
                            >
                                找不到行程 404（/trip/:id、/trip-share/:id）
                            </div>
                            <EmptyState
                                :title="$t('INFO_TRIP_NOT_FOUND')"
                                :description="$t('INFO_TRIP_NOT_FOUND_DESC')"
                                image-src="/image/empty-not-found.webp"
                            >
                                <template #actions>
                                    <UButton
                                        color="secondary"
                                        :label="$t('ACTION_BACK_TO_TRIPS')"
                                    />
                                </template>
                            </EmptyState>
                        </div>
                    </div>

                    <!-- Blueprint + Reusable Nano Banana Prompt Guide -->
                    <EmptyStateStylePreview />
                </section>
            </main>
        </div>
    </div>
</template>

<script setup lang="ts">
definePageMeta({
    layout: 'public-page',
});

useHead({
    title: 'Design System — Everygram',
});

const { successToast, errorToast } = useAppToast();
const { showStatus } = useStatusChip();

const demoSearch = ref('');
const demoLink = ref('');
const demoCategory = ref('睡眠系統');
const demoCategoryOptions = [
    '包包',
    '衣著',
    '遮蔽系統',
    '睡眠系統',
    '炊事系統',
];
const demoWeight = ref(370);
const demoCheckWorn = ref(false);
const demoCheckPublic = ref(true);
const demoNote = ref('');
const demoPage = ref(1);

const isDemoModalOpen = ref(false);
const isDemoDrawerOpen = ref(false);
const isDemoSlideoverOpen = ref(false);

const demoDropdownItems = [
    [
        {
            label: '編輯裝備',
            icon: 'i-material-symbols-light-edit-outline-rounded',
        },
        {
            label: '複製裝備',
            icon: 'i-material-symbols-light-content-copy-outline-rounded',
        },
        {
            label: '封存裝備',
            icon: 'i-material-symbols-light-archive-outline-rounded',
        },
    ],
    [
        {
            label: '刪除裝備',
            icon: 'i-material-symbols-light-delete-outline-rounded',
            color: 'error' as const,
        },
    ],
];

const showSuccessToast = () => {
    successToast('裝備已儲存', {
        description: 'Down Hugger 800 #3 已更新至睡眠系統。',
    });
};

const showErrorToast = () => {
    errorToast('儲存失敗', {
        description: '請檢查網路連線後再試一次。',
    });
};

const materialSymbolShowcase = [
    {
        label: '新增',
        icon: 'i-material-symbols-light-add-rounded',
        short: 'add-rounded',
    },
    {
        label: '編輯',
        icon: 'i-material-symbols-light-edit-outline-rounded',
        short: 'edit-outline-rounded',
    },
    {
        label: '刪除',
        icon: 'i-material-symbols-light-delete-outline-rounded',
        short: 'delete-outline-rounded',
    },
    {
        label: '封存',
        icon: 'i-material-symbols-light-archive-outline-rounded',
        short: 'archive-outline-rounded',
    },
    {
        label: '匯入 / 上傳',
        icon: 'i-material-symbols-light-upload-rounded',
        short: 'upload-rounded',
    },
    {
        label: '搜尋',
        icon: 'i-material-symbols-light-search-rounded',
        short: 'search-rounded',
    },
    {
        label: '更多操作',
        icon: 'i-eg-ellipsis',
        short: 'ellipsis',
    },
    {
        label: '複製',
        icon: 'i-material-symbols-light-content-copy-outline-rounded',
        short: 'content-copy-outline',
    },
    {
        label: '公開行程',
        icon: 'i-material-symbols-light-language',
        short: 'public',
    },
    {
        label: '分享',
        icon: 'i-material-symbols-light-share-outline',
        short: 'share-outline',
    },
    {
        label: '打包清單',
        icon: 'i-material-symbols-light-checklist-rounded',
        short: 'checklist-rounded',
    },
    {
        label: '設定',
        icon: 'i-material-symbols-light-settings-outline-rounded',
        short: 'settings-outline',
    },
];

const tocSections = [
    {
        id: 'principles',
        label: '設計風格原則',
        icon: 'i-material-symbols-light-explore-outline-rounded',
    },
    {
        id: 'color-roles',
        label: '色彩分工',
        icon: 'i-material-symbols-light-palette-outline',
    },
    {
        id: 'tokens',
        label: 'Design Tokens',
        icon: 'i-material-symbols-light-style-outline',
    },
    {
        id: 'typography',
        label: '字體與數字層級',
        icon: 'i-material-symbols-light-title-rounded',
    },
    {
        id: 'icons',
        label: 'Icon 系統',
        icon: 'i-material-symbols-light-interests-outline-rounded',
    },
    {
        id: 'components',
        label: '核心元件與卡片',
        icon: 'i-material-symbols-light-widgets-outline-rounded',
    },
    {
        id: 'forms',
        label: '表單與輸入',
        icon: 'i-material-symbols-light-edit-note-rounded',
    },
    {
        id: 'overlays',
        label: '浮層與選單',
        icon: 'i-material-symbols-light-layers-outline-rounded',
    },
    {
        id: 'feedback',
        label: '狀態、載入與分頁',
        icon: 'i-material-symbols-light-notifications-outline-rounded',
    },
    {
        id: 'empty-states',
        label: '空白狀態',
        icon: 'i-material-symbols-light-inbox-outline-rounded',
    },
];

const principles = [
    {
        number: '01',
        icon: 'i-material-symbols-light-layers-outline-rounded',
        title: '靠色階分層，僅可點擊卡片加框線',
        description:
            '暖米頁底搭配純白區塊建立靜態層級，不可點擊的大塊面板不加框線；僅可點擊卡片加上 1px 細框線與柔和漸變，陰影只留給 Modal、Dropdown 等浮層。',
    },
    {
        number: '02',
        icon: 'i-material-symbols-light-grid-view-outline-rounded',
        title: '保留卡片溫度，以細框線建立結構',
        description:
            '裝備與行程皆保留卡片瀏覽的輕鬆感與圖文比例，以 1px 細框線與卡片內細分隔底欄建立清楚資訊層級，不流於冰冷表格。',
    },
    {
        number: '03',
        icon: 'i-material-symbols-light-scale-outline',
        title: '重量數字是核心主角',
        description:
            '所有重量與統計數字套用 tabular-nums 等寬對齊，讓使用者快速比較每件裝備的重量佔比。',
    },
    {
        number: '04',
        icon: 'i-material-symbols-light-wand-stars-outline-rounded',
        title: '克制且一致的元件語言',
        description:
            '統一圓角比例（容器 12px、按鈕與輸入框 8px）、全站統一 Material Symbols 圖示系統，讓操作體驗俐落、耐久看。',
    },
];

const surfaceTokens = [
    { label: '頁底畫布', name: '--surface-ground' },
    { label: '主要區塊', name: '--surface-card' },
    { label: '柔和底色', name: '--surface-subtle' },
    { label: '細框線', name: '--surface-border' },
    { label: '強化框線', name: '--surface-border-strong' },
    { label: '主文字', name: '--text-color' },
    { label: '次要文字', name: '--text-color-light' },
    { label: '輔助文字', name: '--text-color-lighter' },
];

const brandScales = [
    {
        title: '大地棕色階（eg-brown）',
        backgrounds: [
            'bg-eg-brown-50',
            'bg-eg-brown-100',
            'bg-eg-brown-200',
            'bg-eg-brown-300',
            'bg-eg-brown-400',
            'bg-eg-brown-500',
            'bg-eg-brown-600',
            'bg-eg-brown-700',
            'bg-eg-brown-800',
            'bg-eg-brown-900',
            'bg-eg-brown-950',
        ],
    },
    {
        title: '天空藍色階（eg-blue）',
        backgrounds: [
            'bg-eg-blue-50',
            'bg-eg-blue-100',
            'bg-eg-blue-200',
            'bg-eg-blue-300',
            'bg-eg-blue-400',
            'bg-eg-blue-500',
            'bg-eg-blue-600',
            'bg-eg-blue-700',
            'bg-eg-blue-800',
            'bg-eg-blue-900',
            'bg-eg-blue-950',
        ],
    },
].map(({ title, backgrounds }) => ({
    title,
    swatches: backgrounds.map((backgroundClass) => ({
        backgroundClass,
        step: backgroundClass.split('-').at(-1),
        token: backgroundClass.replace(/^bg-/, '--color-'),
    })),
}));

const colorMode = useColorMode();
const tokenValues = ref<Record<string, string>>({});
const tokenNames = [
    ...surfaceTokens.map(({ name }) => name),
    ...brandScales.flatMap(({ swatches }) =>
        swatches.map(({ token }) => token),
    ),
];

onMounted(() => {
    watch(
        () => colorMode.value,
        () => {
            const styles = getComputedStyle(document.documentElement);
            tokenValues.value = Object.fromEntries(
                tokenNames.map((name) => [
                    name,
                    styles.getPropertyValue(name).trim(),
                ]),
            );
        },
        { immediate: true, flush: 'post' },
    );
});

const sampleGears: Gear[] = [
    {
        id: 'demo-1',
        name: 'Down Hugger 800 #3',
        brand: { custom: 'Montbell' },
        category: 'sleeping',
        weight: 531,
        role: {},
        description: '800 FP 羽絨睡袋，三季高山適用',
        privateNote: '使用 9 次 · 2 年',
    },
    {
        id: 'demo-2',
        name: 'NeoAir XLite NXT Regular',
        brand: { custom: 'Therm-a-Rest' },
        category: 'sleeping',
        weight: 370,
        role: {},
        description: 'R 值 4.5 充氣睡墊，含打氣袋',
        privateNote: '使用 12 次 · NT$ 6,800',
    },
    {
        id: 'demo-3',
        name: 'Aeros Ultralight Pillow Regular',
        brand: { custom: 'Sea to Summit' },
        category: 'sleeping',
        weight: 60,
        role: {},
        description: '超輕量充氣枕頭',
        privateNote: '使用 15 次',
    },
    {
        id: 'demo-4',
        name: 'Thinlight Foam Pad 1/8"',
        brand: { custom: 'Gossamer Gear' },
        category: 'sleeping',
        weight: 64,
        role: {},
        description: '薄蛋殼墊，防刺穿與休息坐墊',
        privateNote: '使用 6 次 · NT$ 850',
    },
];

const demoSegmentedView = ref<'bar' | 'treemap'>('bar');
const demoSegmentedViewOptions = [
    {
        label: '長條圖',
        value: 'bar' as const,
        icon: 'i-material-symbols-light-align-horizontal-left-rounded',
    },
    {
        label: '區塊圖',
        value: 'treemap' as const,
        icon: 'i-material-symbols-light-grid-view-outline-rounded',
    },
];
const demoSegmentedFilter = ref<'all' | 'unpacked' | 'packed'>('all');
const demoSegmentedFilterOptions = [
    { label: '全部', value: 'all' as const },
    { label: '未打包', value: 'unpacked' as const },
    { label: '已打包', value: 'packed' as const },
];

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
</script>
