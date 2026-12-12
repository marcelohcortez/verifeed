// The version in package.json, injected at build time (see vite.config.ts). "dev" where no build defines it.
declare const __APP_VERSION__: string | undefined;
export const APP_VERSION: string = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "dev";
