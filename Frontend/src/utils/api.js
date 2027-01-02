import API_BASE_URL from '../config';

let redirectingToLogin = false;

export async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(options.body && !isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('Unable to connect to the ERP server. It may be starting; please try again shortly.');
  }

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (!redirectingToLogin && window.location.pathname !== '/login') {
      redirectingToLogin = true;
      window.location.href = '/login';
    }
    throw new Error('Session expired. Please sign in again.');
  }

  const responseText = await response.text();
  let data = null;
  let invalidJson = false;
  if (responseText) {
    try { data = JSON.parse(responseText); } catch { invalidJson = true; }
  }
  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504) {
      throw new Error(typeof data?.message === 'string' && data.message.trim() ? data.message : 'The ERP server is temporarily unavailable or waking up. Please try again shortly.');
    }
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  if (invalidJson) throw new Error('The ERP server returned an unexpected response. Please try again shortly.');

  return data;
}
