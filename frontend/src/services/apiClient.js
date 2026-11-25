// Komunikasi HTTP bersama dengan API backend Python. Alamat selalu relatif (/api/...):
// saat development, proxy Vite meneruskannya ke FastAPI. Belum ada mekanisme autentikasi.

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status; // 0 berarti server tidak dapat dihubungi
  }
}

async function bacaDetail(response) {
  try {
    const body = await response.json();
    return typeof body?.detail === "string" ? body.detail : "";
  } catch {
    return "";
  }
}

export async function ambilJson(path, { signal, method = "GET", json } = {}) {
  const headers = { Accept: "application/json" };
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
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
    throw new ApiError(pesan, response.status);
  }

  try {
    return await response.json();
  } catch {
    throw new ApiError("Respons server tidak dapat dibaca.", response.status);
  }
}
