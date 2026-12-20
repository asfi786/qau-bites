// Backend base URL. Empty string = same origin (local dev / backend-served build).
// For static hosting (e.g. InfinityFree), build with VITE_API_BASE set to the backend URL,
// e.g. VITE_API_BASE=https://qau-bites.onrender.com npm run build
export const API_BASE = import.meta.env.VITE_API_BASE || '';
