import { siteUrl } from "./paths.js";
import { demoRequest, isDemoActive } from "./demo.js";

let csrfToken;
// Once a request shows there is no API (static hosting), skip the network.
let serverOffline = false;

const OFFLINE_MESSAGE = "The Toon Café server isn't connected right now, so account and guide features are resting.";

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
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    // A static host (such as GitHub Pages) answers API paths with an HTML page.
    throw new ApiError(response.status, "API_UNAVAILABLE", OFFLINE_MESSAGE);
  }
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

function apiUrl(path) {
  return siteUrl(`api/${String(path).replace(/^\/+/, "")}`);
}

async function request(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    throw new ApiError(0, "API_UNAVAILABLE", OFFLINE_MESSAGE);
  }
}

export function isApiUnavailable(error) {
  return error instanceof ApiError && (error.code === "API_UNAVAILABLE" || (error.status === 404 && error.code === "REQUEST_FAILED"));
}

async function getCsrfToken() {
  const response = await request(apiUrl("auth/csrf"), {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
    cache: "no-store"
  });
  const payload = await readResponse(response);
  csrfToken = payload.csrfToken;
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  try {
    return await serverApi(path, method, options);
  } catch (error) {
    if (error instanceof ApiError && error.code === "API_UNAVAILABLE") {
      serverOffline = true;
      // Demo mode (GitHub Pages): answer from this browser instead of the server.
      if (isDemoActive()) return demoRequest(path, method, options.body);
    }
    throw error;
  }
}

async function serverApi(path, method, options) {
  if (serverOffline) throw new ApiError(0, "API_UNAVAILABLE", OFFLINE_MESSAGE);
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");

  const init = {
    method,
    headers,
    credentials: "same-origin",
    cache: "no-store"
  };

  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify(options.body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!csrfToken) await getCsrfToken();
    headers.set("X-CSRF-Token", csrfToken);
  }

  const response = await request(apiUrl(path), init);
  const payload = await readResponse(response);

  if (path === "auth/login" || path === "auth/register" || path === "auth/logout" || path === "auth/password") {
    csrfToken = undefined;
  }

  return payload;
}

export function clearCsrfToken() {
  csrfToken = undefined;
}
