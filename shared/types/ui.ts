export interface AppMenuItem {
    label?: string;
    icon?: string;
    color?: 'error';
    separated?: boolean;
    command?: () => void;
}
