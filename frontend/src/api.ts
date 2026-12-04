export const api = (path: string, options?: RequestInit) =>
  fetch(`${import.meta.env.VITE_API_URL}${path}`, options);