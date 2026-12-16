# PrimeVue Component & PT Migration Inventory

Verified against `master` (`c29639a`). Re-verify with `grep` before editing if files have moved.

## Components Requiring Rename or Replacement

### `PrimeCalendar` → `PrimeDatePicker` (7 usages, 3 files)

- `components/GearEditorDialog.vue` (1)
- `components/TripCloneDialog.vue` (3)
- `components/TripInfoEditorDialog.vue` (3)

### `PrimeDropdown` → `PrimeSelect` (10 usages, 8 files)

- `components/GearArchiveDialog.vue` (1)
- `components/GearEditorDialog.vue` (2)
- `components/ConsumableEditorDialog.vue` (1)
- `pages/public-trips.vue` (2)
- `pages/admin/snapshots.vue` (1)
- `pages/admin/admins.vue` (2)
- `pages/import-gears-from-lighterpack.vue` (1)

### `PrimeSidebar` → `PrimeDrawer` (2 usages, 2 files)

- `components/BottomSheet.vue` (1)
- `components/UserMobileMenu.vue` (1)

### `PrimeOverlayPanel` → `PrimePopover` (1 usage, 1 file)

- `components/trip/TripShareButton.vue` (1)

### `PrimeStepper` → v4/v5 Stepper API (1 file)

- `components/ImportGearsDialog.vue`

### `PrimeChart` → Custom `chart.js` Wrapper (2 files)

- `components/admin/LineChart.vue`
- `components/admin/BarChart.vue`

### `PrimeImage` → Native `<img>` / Wrapper (1 file)

- `components/EmptyState.vue`

## Pass-Through (`:pt=`) Usages (6 usages, 5 files)

- `components/BottomSheetMenu.vue`
- `components/GearEditorDialog.vue`
- `components/DialogMenu.vue`
- `components/GearsSelectorDialog.vue`
- `components/ImportGearsDialog.vue` (2 usages)

## High-Risk `PrimeDataTable` Views (7 tables, 7 files)

Test editing, sorting, selection, and responsive layout carefully:

- `components/GearDataTable.vue`
- `components/GearEditDataTable.vue`
- `components/GearSelectDataTable.vue`
- `components/ConsumableDataTable.vue`
- `components/admin/RankTable.vue`
- `pages/admin/users.vue`
- `pages/admin/admins.vue`
