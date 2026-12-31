// Production/static preview uses the same-origin API proxy. Developers may
// override the target explicitly for a separate backend/Gateway deployment.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:5000' : '');
export default API_BASE_URL;
