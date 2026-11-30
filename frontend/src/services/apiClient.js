// Komunikasi HTTP bersama dengan API backend Python. Alamat selalu relatif (/api/...):
// saat development, proxy Vite meneruskannya ke FastAPI.
// Token sesi hanya dikirim ke /api/internal/* dan /api/auth/saya; /api/publik/* tanpa token.

import { bacaSesi } from "./sesiStorage.js";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 berarti server tidak dapat dihubungi
  }
}

let penanganTidakSah = null;

// AuthContext mendaftarkan fungsi logout yang dipanggil saat API internal membalas 401.
export function aturPenanganTidakSah(fungsi) {
  penanganTidakSah = fungsi;
}

function apiInternal(path) {
  return path.startsWith("/api/internal/");
}

function butuhToken(path) {
  return apiInternal(path) || path.split("?")[0] === "/api/auth/saya";
}

async function bacaDetail(response) {
  try {
    const body = await response.json();
    if (typeof body?.detail === "string") return body.detail;
    // 422 bawaan FastAPI: detail berupa daftar kesalahan per field.
    if (Array.isArray(body?.detail)) {
      const daftar = body.detail
        .map((e) => [e?.loc?.at(-1), e?.msg].filter(Boolean).join(": "))
        .filter(Boolean);
      return daftar.length ? `Isian belum valid. ${daftar.join("; ")}` : "";
    }
    return "";
  } catch {
    return "";
  }
}

export async function ambilJson(path, { signal, method = "GET", json } = {}) {
  const headers = { Accept: "application/json" };
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (butuhToken(path)) {
    const token = bacaSesi()?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      signal,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Tidak dapat terhubung ke server Kidz Station.", 0);
  }

  if (!response.ok) {
    const detail = await bacaDetail(response);
    const pesan =
      detail ||
      (response.status >= 500
        ? "Server Kidz Station sedang tidak dapat melayani permintaan."
        : `Permintaan ditolak server (status ${response.status}).`);
    if (response.status === 401 && apiInternal(path)) penanganTidakSah?.();
    throw new ApiError(pesan, response.status);
  }

  if (response.status === 204) return null;

  try {
    return await response.json();
  } catch {
    throw new ApiError("Respons server tidak dapat dibaca.", response.status);
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError("Respons server tidak dapat dibaca.", response.status);
  }
}
