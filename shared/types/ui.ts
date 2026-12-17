export interface AppMenuItem {
    label?: string;
    icon?: string;
    color?: 'error';
    command?: () => void;
}
