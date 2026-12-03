export type GitWrappedTheme = "dark" | "light";

export const GIT_WRAPPED_USERNAME = "uwe-schwarz";

// A year's card is shown from June until the next year's card takes over the following June.
export const GIT_WRAPPED_FIRST_MONTH = 6;

export function gitWrappedImagePath(year: number, theme: GitWrappedTheme) {
  return `/git-wrapped/${GIT_WRAPPED_USERNAME}-${year}-${theme}.png`;
}

export function gitWrappedPageUrl(year: number) {
  return `https://git-wrapped.com/${year}/${GIT_WRAPPED_USERNAME}`;
}
