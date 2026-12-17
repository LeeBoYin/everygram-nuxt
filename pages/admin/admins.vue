<template>
    <h1 class="text-2xl mt-0 mb-2">管理者</h1>
    <p class="mt-0 text-muted-color">
        新增、改角色或移除後，對方要重新登入才會生效。
    </p>

    <form
        class="flex items-center gap-2 bg-white border border-surface-200 dark:border-surface-600 rounded-md p-4 mb-4"
        @submit.prevent="onAdd"
    >
        <UInput
            v-model="newEmail"
            type="email"
            placeholder="對方註冊用的 email"
            aria-label="email"
            class="w-80"
        />
        <USelect
            v-model="newRole"
            :items="ROLE_OPTIONS"
            label-key="label"
            value-key="value"
            aria-label="角色"
            class="w-56"
        />
        <UButton
            type="submit"
            label="新增管理者"
            :loading="savingEmail !== null && savingEmail === newEmail.trim()"
            :disabled="!newEmail.trim() || savingEmail !== null"
        >
            <template #leading>
                <i class="pi pi-plus" />
            </template>
        </UButton>
    </form>

    <PrimeDataTable
        :value="adminUsers"
        :loading="isLoading"
        dataKey="uid"
        class="border border-surface-200 dark:border-surface-600"
    >
        <template #empty>沒有資料</template>
        <PrimeColumn field="email" header="email" sortable />
        <PrimeColumn field="displayName" header="名字" sortable />
        <PrimeColumn header="角色">
            <template #body="{ data }">
                <USelect
                    :model-value="data.role"
                    :items="ROLE_OPTIONS"
                    label-key="label"
                    value-key="value"
                    :aria-label="`${data.email} 的角色`"
                    :disabled="data.uid === user?.uid || savingEmail !== null"
                    class="w-56"
                    @update:model-value="
                        (role: AdminRole) => confirmChangeRole(data, role)
                    "
                />
            </template>
        </PrimeColumn>
        <PrimeColumn header="加入時間">
            <template #body="{ data }">
                {{ formatDate(data.added) }}
            </template>
        </PrimeColumn>
        <PrimeColumn header="由誰新增">
            <template #body="{ data }">
                {{ addedByLabel(data.addedBy) }}
            </template>
        </PrimeColumn>
        <PrimeColumn>
            <template #body="{ data }">
                <span
                    v-if="data.uid === user?.uid"
                    class="text-sm text-muted-color"
                >
                    你自己
                </span>
                <UButton
                    v-else
                    label="移除"
                    color="error"
                    size="sm"
                    variant="ghost"
                    :loading="savingEmail === data.email"
                    :disabled="savingEmail !== null"
                    @click="confirmRemove(data)"
                >
                    <template #leading>
                        <i class="pi pi-trash" />
                    </template>
                </UButton>
            </template>
        </PrimeColumn>
    </PrimeDataTable>

    <AdminCard title="歷史資料" class="mt-4">
        <p class="mt-0 text-muted-color">
            用現有資料的建立時間，回補每個月新增的使用者、裝備和行程數。可以重複執行，會覆寫上次的結果。已刪除的資料不會算到。
        </p>
        <UButton
            label="回補歷史資料"
            variant="outline"
            :loading="isBackfilling"
            @click="onBackfill"
        >
            <template #leading>
                <i class="pi pi-history" />
            </template>
        </UButton>
    </AdminCard>
</template>

<script setup lang="ts">
import { collection, getDocs } from 'firebase/firestore';

definePageMeta({
    layout: 'admin',
    middleware: ['admin-guard'],
    requiresOwner: true,
});
useSeoMeta({ title: '管理者｜管理後台' });

const ROLE_OPTIONS: { label: string; value: AdminRole }[] = [
    { label: 'admin（只能看）', value: 'admin' },
    { label: 'owner', value: 'owner' },
];

const ERROR_MESSAGES: Record<string, string> = {
    'functions/not-found': '找不到這個 email 的帳號',
    'functions/invalid-argument': '輸入的資料格式不正確',
    'functions/permission-denied': '你沒有權限，請重新登入',
    'functions/failed-precondition':
        '不能修改自己的角色，也不能移除最後一位 owner',
};

const { user } = storeToRefs(useUserStore());
const confirm = useConfirmDialog();
const toast = useToast();
const { errorToast } = useErrorToast();

const { backfillHistory } = useAdminStats();

const isBackfilling = ref(false);
const adminUsers = ref<AdminUser[]>([]);
const isLoading = ref(true);
const savingEmail = ref<string | null>(null);
const newEmail = ref('');
const newRole = ref<AdminRole>('admin');

const fetchAdminUsers = async () => {
    isLoading.value = true;
    try {
        const snapshot = await getDocs(
            collection(firebaseUtils.getFirestoreDB(), 'adminUsers'),
        );
        adminUsers.value = snapshot.docs
            .map((doc) => doc.data() as AdminUser)
            .sort((a, b) => a.added.toMillis() - b.added.toMillis());
    } catch (error) {
        errorToast('讀取管理者名單失敗', error);
    } finally {
        isLoading.value = false;
    }
};

// returns whether the role has been saved
const saveRole = async (
    email: string,
    role: AdminRole | null,
    successMessage: string,
) => {
    savingEmail.value = email;
    try {
        const { getFunctions, httpsCallable } =
            await import('firebase/functions');
        const functions = getFunctions(undefined, 'asia-northeast1');
        await httpsCallable(functions, 'setAdminRole')({ email, role });
        toast.add({
            color: 'success',
            title: successMessage,
            description: '對方要重新登入才會生效',
            duration: constants.TOAST_TTL,
        });
        await fetchAdminUsers();
        return true;
    } catch (error: any) {
        errorToast(ERROR_MESSAGES[error?.code] ?? '儲存失敗', error);
        return false;
    } finally {
        savingEmail.value = null;
    }
};

const onAdd = async () => {
    const email = newEmail.value.trim();
    if (!email || savingEmail.value !== null) {
        return;
    }
    // adding an existing admin would silently change their role
    const existing = adminUsers.value.find(
        (adminUser) => adminUser.email.toLowerCase() === email.toLowerCase(),
    );
    if (existing) {
        errorToast('這個帳號已經是管理者，請直接在名單修改角色');
        return;
    }
    if (await saveRole(email, newRole.value, '已新增管理者')) {
        newEmail.value = '';
    }
};

const confirmChangeRole = (adminUser: AdminUser, role: AdminRole) => {
    if (role === adminUser.role) {
        return;
    }
    confirm.require({
        header: '修改角色',
        message: `要把 ${adminUser.email} 的角色改成 ${role} 嗎？`,
        acceptLabel: '修改',
        rejectLabel: '取消',
        accept: () => saveRole(adminUser.email, role, '已修改角色'),
    });
};

const confirmRemove = (adminUser: AdminUser) => {
    confirm.require({
        header: '移除管理者',
        message: `要移除 ${adminUser.email} 的後台權限嗎？`,
        acceptLabel: '移除',
        rejectLabel: '取消',
        acceptColor: 'error',
        accept: () => saveRole(adminUser.email, null, '已移除管理者'),
    });
};

const formatDate = (timestamp?: Timestamp) =>
    timestamp
        ? timestamp
              .toDate()
              .toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' })
        : '—';

const addedByLabel = (addedBy: string) => {
    if (addedBy === 'bootstrap') {
        return '初始化 script';
    }
    const adder = adminUsers.value.find(
        (adminUser) => adminUser.uid === addedBy,
    );
    return adder ? adder.displayName || adder.email : addedBy;
};

const onBackfill = async () => {
    isBackfilling.value = true;
    try {
        const { monthCount } = await backfillHistory();
        toast.add({
            color: 'success',
            title: '已回補歷史資料',
            description: `共 ${monthCount} 個月`,
            duration: constants.TOAST_TTL,
        });
    } catch (error: any) {
        errorToast(ERROR_MESSAGES[error?.code] ?? '回補失敗', error);
    } finally {
        isBackfilling.value = false;
    }
};

onMounted(fetchAdminUsers);
</script>
