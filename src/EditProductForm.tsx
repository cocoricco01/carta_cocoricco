import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Check, ImagePlus, X } from 'lucide-react';
import { prepareImage } from './catalog';

export type EditableProduct = {
  name: string;
  description: string;
  sizeDetail: string;
  price: number;
  image: string;
};
export type ProductPatch = Partial<EditableProduct>;
const field = 'w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400 disabled:opacity-60';
const label = 'block text-xs font-semibold text-stone-300 space-y-1';

export default function EditProductForm({ product, busy, onSave, onCancel }: {
  product: EditableProduct;
  busy: boolean;
  onSave: (patch: ProductPatch, original: EditableProduct) => Promise<boolean>;
  onCancel: () => void;
}) {
  const original = useRef<EditableProduct>({ name: product.name, description: product.description || '', sizeDetail: product.sizeDetail || '', price: product.price, image: product.image });
  const [name, setName] = useState(original.current.name);
  const [description, setDescription] = useState(original.current.description);
  const [sizeDetail, setSizeDetail] = useState(original.current.sizeDetail);
  const [price, setPrice] = useState(String(original.current.price));
  const [image, setImage] = useState(original.current.image);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  const saveLock = useRef(false);
  useEffect(() => () => { request.current++; }, []);

  async function chooseImage(file?: File) {
    if (!file) return;
    const id = ++request.current;
    setLoading(true);
    setError('');
    try {
      const next = await prepareImage(file);
      if (id === request.current) setImage(next);
    } catch (e) {
      if (id === request.current) setError(e instanceof Error ? e.message : 'No se pudo preparar la imagen.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || loading || saveLock.current) return;
    setError('');
    const amount = Number(price);
    if (!name.trim() || !price.trim() || !Number.isFinite(amount) || amount <= 0 || amount > 100000 || !image) {
      setError('Completa el nombre, la foto y un precio mayor a cero.');
      return;
    }
    const next = { name: name.trim(), description: description.trim(), sizeDetail: sizeDetail.trim(), price: Math.round(amount * 100) / 100, image };
    const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== original.current[key as keyof EditableProduct])) as ProductPatch;
    if (!Object.keys(patch).length) { onCancel(); return; }
    saveLock.current = true;
    setSaving(true);
    try {
      if (!(await onSave(patch, original.current))) setError('No se guardaron los cambios. Revisa el aviso del panel, conserva tu edición y vuelve a intentarlo.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron guardar los cambios.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }
  const blocked = busy || saving;
  return <form onSubmit={submit} aria-label="Editar producto" className="mt-3 border-t border-stone-700 pt-4 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h4 className="text-sm font-bold text-white">Editar producto</h4>
      <button type="button" disabled={blocked} onClick={onCancel} aria-label="Cerrar edición" className="p-2 rounded-lg hover:bg-stone-800 text-stone-300"><X size={17}/></button>
    </div>
    <div className="flex items-center gap-4">
      <img src={image} alt="Vista previa de la foto" className="w-24 h-24 rounded-xl object-cover bg-stone-800 shrink-0"/>
      <div className="min-w-0 flex-1 space-y-2">
        <label className="inline-flex items-center gap-2 rounded-lg border border-stone-600 px-3 py-2 text-xs text-amber-300 cursor-pointer">
          <ImagePlus size={16}/> Cambiar foto
          <input type="file" aria-label="Cambiar foto del producto" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={blocked} onChange={e=>void chooseImage(e.target.files?.[0])}/>
        </label>
        <p className="text-[11px] text-stone-400">{loading?'Preparando imagen…':'La foto actual se conserva si no la cambias.'}</p>
        {image !== original.current.image && <button type="button" className="text-xs text-amber-300 underline" disabled={blocked} onClick={()=>{request.current++;setImage(original.current.image);setLoading(false);setError('')}}>Restaurar foto anterior</button>}
      </div>
    </div>
    <label className={label}>Nombre del producto<input className={field} required maxLength={100} value={name} onChange={e=>setName(e.target.value)} disabled={blocked}/></label>
    <label className={label}>Tamaño o presentación<input className={field} maxLength={120} value={sizeDetail} onChange={e=>setSizeDetail(e.target.value)} disabled={blocked}/></label>
    <label className={label}>Descripción<textarea className={field} rows={3} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)} disabled={blocked}/></label>
    <label className={label}>Precio (S/)<input className={field} required type="number" min="0.01" max="100000" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} disabled={blocked}/></label>
    <p className="text-[11px] text-stone-400">Los cambios se publican en la carta y el catálogo de WhatsApp al guardar. El stock y los complementos no se modifican desde esta edición.</p>
    {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    <div className="flex gap-2 justify-end flex-wrap">
      <button type="button" disabled={blocked} onClick={onCancel} className="rounded-lg border border-stone-600 px-4 py-2.5 text-xs text-stone-200">Cancelar</button>
      <button type="submit" disabled={blocked||loading} className="inline-flex gap-2 items-center rounded-lg bg-amber-400 px-4 py-2.5 text-xs font-bold text-stone-950 disabled:opacity-50"><Check size={16}/>{blocked?'Guardando…':'Guardar cambios'}</button>
    </div>
  </form>;
}
