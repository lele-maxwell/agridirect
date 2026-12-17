// Where the API lives. In production the app and the API share one address (the proxy sends
// /api/* to the API), so the base is empty and paths stay relative. In development the app is
// served from another port: set EXPO_PUBLIC_API_URL (compose.yaml does) to reach it.
export const apiBase = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
