// Validates single-segment Storage file names (e.g. UUIDs, `photo.jpg`) so
// path traversal (`..`, `/`, `\`) cannot escape `gear/{id}/` or `trip/{id}/`.
const SAFE_STORAGE_FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;

export const isSafeStorageFileName = (value: unknown): value is string =>
    typeof value === 'string' &&
    SAFE_STORAGE_FILE_NAME_PATTERN.test(value) &&
    !value.includes('..');
