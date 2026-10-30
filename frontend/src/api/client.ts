// Saat development, URL kosong memakai proxy /api dari Vite.
const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export async function getHealth(): Promise<{ status: string }> {
  const response = await fetch(`${apiBase}/api/health`);
  if (!response.ok) throw new Error('Backend tidak dapat dihubungi');
  return response.json();
}
