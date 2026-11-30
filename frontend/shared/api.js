let csrfToken;

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function readResponse(response) {
  if (response.status === 204) return null;

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code || "REQUEST_FAILED",
      payload?.error?.message || "The request could not be completed.",
      payload?.error?.details
    );
  }
  return payload;
}

async function getCsrfToken() {
  const response = await fetch("/api/auth/csrf", {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
    cache: "no-store"
  });
  const payload = await readResponse(response);
  csrfToken = payload.csrfToken;
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");

  const request = {
    method,
    headers,
    credentials: "same-origin",
    cache: "no-store"
  };

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    request.body = JSON.stringify(options.body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!csrfToken) await getCsrfToken();
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await fetch(`/api/${path.replace(/^\/+/, "")}`, request);
  const payload = await readResponse(response);

  if (path === "auth/login" || path === "auth/register" || path === "auth/logout" || path === "auth/password") {
    csrfToken = undefined;
  }

  return payload;
}

export function clearCsrfToken() {
  csrfToken = undefined;
}
