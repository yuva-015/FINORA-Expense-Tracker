
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("finora_access_token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || `Request failed (${response.status})`
    );
  }

  return data;
}

export async function registerUser(email, password) {
  const result = await apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem("finora_access_token", result.access_token);
  return result;
}

export async function loginUser(email, password) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  localStorage.setItem("finora_access_token", result.access_token);
  return result;
}

export async function getCurrentUser() {
  return apiRequest("/auth/me");
}

export async function getTransactions() {
  return apiRequest("/transactions");
}

export async function createTransaction(transaction) {
  return apiRequest("/transactions", {
    method: "POST",
    body: JSON.stringify(transaction),
  });
}

export async function deleteTransaction(id) {
  return apiRequest(`/transactions/${id}`, {
    method: "DELETE",
  });
}

export function logoutUser() {
  localStorage.removeItem("finora_access_token");
}
