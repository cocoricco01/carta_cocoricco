import { DEMO, demoRequest } from './demo';
export interface Category {
  id: string;
  label: string;
}
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'fresas', label: '🍓 Fresas con Crema' },
  { id: 'coco_bowl', label: '🥥 Helados en Coco' },
  { id: 'paletas', label: '🍧 Paletas Artesanales' }
];
export function categoryKey(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
export function newId(): string {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
export async function catalogRequest<T>(body?: unknown, token?: string): Promise<T> {
  if (DEMO) return demoRequest(body, token) as T;
  const response = await fetch('/api/catalog', {
    cache: 'no-store',
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) } : {})
  });
  let data;
  try { data = await response.json(); }
  catch { throw new Error('El servicio de catálogo no está disponible. Comprueba la configuración de Vercel.'); }
  if (!response.ok) throw new Error(data.error || 'No se pudo completar la operación.');
  return data as T;
}
export async function prepareImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  if (file.size > 20 * 1024 * 1024) throw new Error('La imagen no puede superar 20 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || !image.naturalWidth || !image.naturalHeight) throw new Error('No se pudo leer la imagen.');
    for (const max of [1000, 800, 600, 450]) {
      const factor = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.7, 0.55]) {
        const data = canvas.toDataURL('image/webp', quality);
        if (data.length <= 150_000) return data;
      }
    }
    throw new Error('La imagen es demasiado grande. Intenta con otra.');
  } finally { URL.revokeObjectURL(url); }
}
