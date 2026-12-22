import type { BaseWeightTierKey } from './weight-tier';

export const weightTierColorClass: Record<BaseWeightTierKey, string> = {
    sul: 'bg-amber-50/80 text-amber-700 border-amber-500/85 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-400/75',
    ul: 'bg-emerald-50/70 text-emerald-700 border-emerald-500/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/70',
    lw: 'bg-eg-blue-100/70 text-eg-blue-600 border-eg-blue-400/90 dark:bg-eg-blue-800/35 dark:text-eg-blue-300 dark:border-eg-blue-400/70',
};
