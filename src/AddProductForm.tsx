import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { categoryKey, newId, prepareImage } from './catalog';
import type { Category } from './catalog';

export interface NewProduct {
  id: string;
  name: string;
  category: string;
  image: string;
  description: string;
  sizeDetail: string;
  price: number;
  inStock: boolean;
  toppings: string[];
  stock: number | null;
  inventoryMode: "availability" | "quantity";
  available?: boolean;
  enabled: boolean;
  syrups: string[];
  maxToppings: number;
  maxSyrups: number;
}
const inputClass = 'w-full text-xs p-3 rounded-xl border border-[#351C13] bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]';
const labelClass = 'block text-xs font-bold text-[#A69085] mb-1';

export default function AddProductForm({ categories, onSave, busy }: {
  categories: Category[];
  onSave: (product: NewProduct, category?: Category) => Promise<boolean>;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState(categories[0]?.id || '__new__');
  const [categoryName, setCategoryName] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [mode,setMode]=useState<"availability"|"quantity">(categories[0]?.id==="fresas"?"availability":"quantity"),[available,setAvailable]=useState(false);
  const [stock,setStock]=useState('0'),[tops,setTops]=useState(''),[syrups,setSyrups]=useState(''),[mt,setMt]=useState('0'),[ms,setMs]=useState('0');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const imageRequest = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const saving = useRef(false);

  const clear = () => {
    imageRequest.current++;
    setCategory(categories[0]?.id || '__new__'); setCategoryName(''); setName('');
    setDescription(''); setPrice(''); setStock('0');setAvailable(false);setMode(categories[0]?.id==='fresas'?'availability':'quantity');setTops('');setSyrups('');setMt('0');setMs('0'); setImage(''); setError(''); setLoading(false);
    if (fileInput.current) fileInput.current.value = '';
  };
  const selectImage = async (file?: File) => {
    const request = ++imageRequest.current;
    setImage(''); setError('');
    if (!file) { setLoading(false); return; }
    setLoading(true);
    try {
      const prepared = await prepareImage(file);
      if (request === imageRequest.current) setImage(prepared);
    } catch (err) {
      if (request === imageRequest.current) setError(err instanceof Error ? err.message : 'No se pudo cargar la imagen.');
    } finally {
      if (request === imageRequest.current) setLoading(false);
    }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || loading || saving.current) return;
    setError('');
    if (!name.trim() || !image || !price.trim() || !Number.isFinite(Number(price)) || Number(price) <= 0 || Number(price) > 100000) {
      setError('Completa la imagen, el nombre y un precio mayor a cero.'); return;
    }
    let newCategory: Category | undefined;
    if (category === '__new__') {
      const label = categoryName.trim();
      if (!categoryKey(label)) { setError('Escribe el nombre de la categoría.'); return; }
      if (categories.some(c => categoryKey(c.label) === categoryKey(label)) || categoryKey(label) === 'todos los productos') {
        setError('Esta categoría ya existe. Selecciónala en la lista.'); return;
      }
      newCategory = { id: `categoria-${newId()}`, label };
    } else if (!categories.some(c => c.id === category)) {
      setError('Selecciona una categoría válida.'); return;
    }
    saving.current = true;
    try {
      if (await onSave({
        id: `producto-${newId()}`, category: newCategory?.id || category,
        name: name.trim(), description: description.trim(), sizeDetail: '',
        price: Math.round(Number(price) * 100) / 100, image, inStock: mode==='availability'?available:Number(stock)>0, stock:mode==='quantity'?Number(stock):null, inventoryMode:mode, available:mode==='availability'?available:undefined,enabled:true, toppings:category==='fresas'?tops.split(',').map(s=>s.trim()).filter(Boolean):[],syrups:category==='fresas'?syrups.split(',').map(s=>s.trim()).filter(Boolean):[],maxToppings:category==='fresas'?Number(mt):0,maxSyrups:category==='fresas'?Number(ms):0
      }, newCategory)) {
        clear();
        setOpen(false);
      }
    } finally { saving.current = false; }
  };

  return <div className="mb-5">
    <button type="button" disabled={busy} onClick={() => { if (open) clear(); setOpen(!open); }}
      className="w-full bg-amber-400 hover:bg-amber-300 text-[#2C1810] font-black text-xs px-5 py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50">
      {open ? <><X size={15} /> Cancelar nuevo producto</> : <><Plus size={15} /> Agregar producto</>}
    </button>
    {open && <form onSubmit={submit} className="mt-3 bg-[#24130C] border border-[#351C13] p-4 rounded-2xl space-y-3">
      <div>
        <label htmlFor="new-product-image" className={labelClass}>Cargar imagen</label>
        <input id="new-product-image" ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" required
          onChange={e => void selectImage(e.target.files?.[0])} disabled={busy} className={inputClass} />
        {loading && <p className="text-xs text-[#A69085] mt-1">Preparando imagen...</p>}
        {image && <img src={image} alt="Vista previa del producto" className="mt-2 h-32 w-full object-contain rounded-xl bg-[#160D09]" />}
      </div>
      <div>
        <label htmlFor="new-product-category" className={labelClass}>Categoría</label>
        <select id="new-product-category" value={category} onChange={e => setCategory(e.target.value)} disabled={busy} className={inputClass}>
          {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          <option value="__new__">+ Crear nueva categoría</option>
        </select>
      </div>
      {category === '__new__' && <div>
        <label htmlFor="new-category-name" className={labelClass}>Nombre de la nueva categoría</label>
        <input id="new-category-name" required maxLength={80} value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="Ej. Raspadillas" disabled={busy} className={inputClass} />
      </div>}
      <div>
        <label htmlFor="new-product-name" className={labelClass}>Nombre del producto</label>
        <input id="new-product-name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Ej. Raspadilla de fresa" disabled={busy} className={inputClass} />
      </div>
      <div>
        <label htmlFor="new-product-description" className={labelClass}>Descripción (opcional)</label>
        <textarea id="new-product-description" maxLength={500} rows={3} value={description} onChange={e => setDescription(e.target.value)} disabled={busy} className={inputClass} />
      </div>
      <div>
        <label htmlFor="new-product-price" className={labelClass}>Precio (S/.)</label>
        <input id="new-product-price" type="number" step="0.01" min="0.01" max="100000" required value={price}
          onChange={e => setPrice(e.target.value)} placeholder="0.00" disabled={busy} className={inputClass} />
      </div>
      <div><label className={labelClass}>Tipo de inventario</label><select className={inputClass} value={mode} onChange={e=>setMode(e.target.value as "availability"|"quantity")}><option value="availability">Preparado al momento · disponibilidad</option><option value="quantity">Producto individual · unidades</option></select></div>
      {mode==='availability'?<label className={labelClass}><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/> Disponible para pedidos</label>:<div><label className={labelClass}>Stock inicial</label><input className={inputClass} type="number" min="0" step="1" required value={stock} onChange={e=>setStock(e.target.value)}/></div>}
      {category==='fresas'&&<><div><label className={labelClass}>Toppings nuevos para la lista común (separados por comas)</label><input className={inputClass} value={tops} onChange={e=>setTops(e.target.value)}/><label className={labelClass}>Máximo incluido</label><input className={inputClass} type="number" min="0" max="20" value={mt} onChange={e=>setMt(e.target.value)}/></div>
      <div><label className={labelClass}>Jarabes nuevos para la lista común (separados por comas)</label><input className={inputClass} value={syrups} onChange={e=>setSyrups(e.target.value)}/><label className={labelClass}>Máximo incluido</label><input className={inputClass} type="number" min="0" max="20" value={ms} onChange={e=>setMs(e.target.value)}/></div></>}
      {error && <p role="alert" className="text-xs font-bold text-red-400">{error}</p>}
      <button type="submit" disabled={busy || loading} className="w-full bg-[#E84A5F] hover:bg-[#D43B50] text-white py-3 rounded-xl text-xs font-bold disabled:opacity-50">
        {busy ? 'Guardando...' : 'Guardar producto'}
      </button>
    </form>}
  </div>;
}
