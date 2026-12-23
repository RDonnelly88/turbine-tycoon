/**
 * Light or dark, if the player's chosen. It lives as an attribute on <html>,
 * which the CSS reads, and in localStorage, which the inline script reads back
 * before the first paint so a returning player never sees the other theme.
 */
const STORE = "spark-spread.theme";
export const ATTRIBUTE = "data-theme";
export type Theme = "light" | "dark";

/** Runs in <head> before anything is drawn. */
export const PREPAINT = `(function(){try{var v=localStorage.getItem("${STORE}");if(v==="light"||v==="dark")document.documentElement.setAttribute("${ATTRIBUTE}",v)}catch(e){}})()`;

export function chooseTheme(theme: Theme) {
  document.documentElement.setAttribute(ATTRIBUTE, theme);
  try {
    window.localStorage.setItem(STORE, theme);
  } catch {}
}
