export const THEME_COOKIE = 'wn_theme';
export type Theme = 'light' | 'dark';
export const isTheme = (s?: string): s is Theme => s === 'light' || s === 'dark';
/** Runs before first paint when the visitor has not chosen yet, so the page opens in the device's own mode. */
export const FIRST_PAINT = `document.documentElement.dataset.theme||(document.documentElement.dataset.theme=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')`;
