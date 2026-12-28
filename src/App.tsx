import React, { useState, useEffect, useRef } from 'react';
import AddProductForm from './AddProductForm';
import ClosedOverlay, { type StoreStatus } from './ClosedOverlay';
import AdminBusiness from './AdminBusiness';
import DemoPanel from './DemoPanel';
import { DEMO, demoCheckout } from './demo';
import { DEFAULT_CATEGORIES, catalogRequest, prepareImage } from './catalog';
import type { Category } from './catalog';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  Sliders,
  RefreshCw,
  X,
  Lock,
  Eye,
  EyeOff,
  Milk,
  ShoppingCart,
  MapPin,
  Send,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  ShoppingBag,
  Info,
  CreditCard,
  Banknote,
  Smartphone,
  ChevronRight
} from 'lucide-react';

// =============================================================
// 📱 CONFIGURACIÓN DEL NÚMERO DEL BOT (DESTINO DE PEDIDOS Y WEB)
// =============================================================
// Cambia este número si deseas enviar los pedidos a otro WhatsApp:
export const BOT_WHATSAPP_NUMBER = '51938955940'; // Con el 51 de Perú
export const BOT_WHATSAPP_DISPLAY = '938 955 940'; // Formato visual de la barra superior
// =============================================================

interface ProductItem {
  id: string;
  name: string;
  category: string;
  sizeDetail: string;
  description: string;
  price: number;
  image: string;
  badge?: string;
  inStock: boolean;
  stock?: number | null;
  availableStock?: number | null;
  inventoryMode?: "availability"|"quantity";
  available?: boolean;
  archived?: boolean;
  enabled?: boolean;
  syrups?: string[];
  toppings: string[];
  maxToppings?: number;
  maxSyrups?: number;
  nestleOption?: boolean;
}

interface CatalogData {
  products: ProductItem[];
  categories: Category[];
}
interface CatalogResponse {
  catalog: CatalogData | null;
  revision: string | null;
  token?: string;
  store?: StoreStatus;
  addonInventory?: {type:string;name:string;available:number|null;isAvailable?:boolean}[];
}
interface CartItem {
  id: string;
  productId: string;
  name: string;
  sizeDetail: string;
  price: number;
  quantity: number;
  selectedToppings: string[];
  selectedSyrups: string[];
  nestleChoice?: 'con' | 'sin';
  notes?: string;
}

const OFFICIAL_TOPPINGS = [
  'Chinchin',
  'Chocobombas',
  'Gomitas en Aro',
  'Gomitas Osito',
  'Gomitas Gusanito',
  'Gomitas en Cono',
  'Grajeas',
  'Chispas chocolate negro',
  'Chispas chocolate blanco',
  'Coco rayado',
  'Maní tostado',
  'Mini bombom',
  'Gomitas de perita',
  'Gomitas ácidas',
  'Galleta de Oreo',
  'Galleta Doña Pepa',
  'Casino menta'
];

const OFFICIAL_SYRUPS = [
  'Fudge Casero Artesanal',
  'Leche Condensada Cremosa',
  'Chantilly de la Casa',
  'Jalea de Fresa Natural'
];

const DEFAULT_PRODUCTS: ProductItem[] = [
  // FRESAS CON CREMA
  {
    id: 'fresas-vaso-12oz',
    name: 'Fresas con Crema — 12 oz Mega',
    category: 'fresas',
    sizeDetail: '12 oz • 4 Toppings + 3 Jarabes',
    description: 'Tamaño supremo con abundante fresa seleccionada, crema de autor y combinación gigante de toppings.',
    price: 12.0,
    image: '/assets/fresas-real-12oz.jpg',
    badge: '👑 12 oz Mega',
    inStock: true,
    maxToppings: 4,
    maxSyrups: 3,
    toppings: OFFICIAL_TOPPINGS
  },
  {
    id: 'fresas-vaso-10oz',
    name: 'Fresas con Crema — 10 oz Especial',
    category: 'fresas',
    sizeDetail: '10 oz • 4 Toppings + 3 Jarabes',
    description: 'Doble capa de fresas frescas con abundante crema batida de la casa. Incluye 4 toppings y 3 jarabes.',
    price: 10.0,
    image: '/assets/fresas-real-10oz.jpg',
    badge: '🔥 10 oz',
    inStock: true,
    maxToppings: 4,
    maxSyrups: 3,
    toppings: OFFICIAL_TOPPINGS
  },
  {
    id: 'fresas-vaso-8oz',
    name: 'Fresas con Crema — 8 oz Mediano',
    category: 'fresas',
    sizeDetail: '8 oz • 2 Toppings + 2 Jarabes',
    description: 'La porción perfecta de fresas dulces con crema artesanal. Incluye 2 toppings y 2 jarabes a tu elección.',
    price: 8.0,
    image: '/assets/fresas-real-8oz.jpg',
    badge: '⭐ Más Pedido',
    inStock: true,
    maxToppings: 2,
    maxSyrups: 2,
    toppings: OFFICIAL_TOPPINGS
  },
  {
    id: 'fresas-vaso-5oz',
    name: 'Fresas con Crema — 5 oz Personal',
    category: 'fresas',
    sizeDetail: '5 oz • Vaso Personal',
    description: 'Fresas frescas del día con crema artesanal batida, chispas y jalea dulce.',
    price: 5.0,
    image: '/assets/fresas-real-5oz.jpg',
    badge: '🍓 5 oz',
    inStock: true,
    maxToppings: 1,
    maxSyrups: 1,
    toppings: ['Chispas de Chocolate', 'Fudge Casero', 'Leche Condensada', 'Chantilly']
  },

  // HELADOS EN TAZÓN DE COCO REAL
  {
    id: 'helado-coco-natural-bowl',
    name: 'Helado en Tazón de Coco Natural',
    category: 'coco_bowl',
    sizeDetail: 'Servido en coco 100% natural',
    description: 'Helado artesanal ultra cremoso servido directamente en cáscara real de coco con topping a elección.',
    price: 12.0,
    image: '/assets/coco-natural-real.jpg',
    badge: '🥥 100% Coco Real',
    inStock: true,
    maxToppings: 2,
    maxSyrups: 2,
    toppings: ['Coco Rallado', 'Fudge Casero', 'Leche Condensada', 'Maní Tostado']
  },
  {
    id: 'helado-coco-maracuya-bowl',
    name: 'Helado en Coco + Maracuyá',
    category: 'coco_bowl',
    sizeDetail: 'Servido en coco natural',
    description: 'Helado artesanal en coco bañado con jalea y semillas naturales de maracuyá agridulce.',
    price: 12.0,
    image: '/assets/coco-maracuya-real.jpg',
    badge: '🔥 Tropical',
    inStock: true,
    maxToppings: 2,
    maxSyrups: 2,
    toppings: ['Sirope Maracuyá', 'Coco Rallado', 'Fudge Casero', 'Leche Condensada']
  },

  // PALETAS ARTESANALES (CON O SIN LECHE NESTLÉ)
  {
    id: 'paleta-fudge-artesanal',
    name: 'Paleta Rellena de Fudge',
    category: 'paletas',
    sizeDetail: 'Centro de Fudge Casero',
    description: 'Helado cremoso con centro fluido de fudge de chocolate oscuro casero.',
    price: 6.0,
    image: '/assets/paleta-fudge-real.jpg',
    badge: '🍫 Fudge',
    inStock: true,
    nestleOption: false,
    toppings: ['Centro de Fudge Casero']
  },
  {
    id: 'paleta-oreo-nestle',
    name: 'Paleta de Oreo',
    category: 'paletas',
    sizeDetail: 'Con o Sin Leche Nestlé',
    description: 'Helado cremoso con trozos de galleta Oreo original y opción de relleno Nestlé.',
    price: 6.0,
    image: '/assets/paleta-oreo-real.jpg',
    badge: '🍪 Oreo',
    inStock: true,
    nestleOption: true,
    toppings: ['Con Leche Nestlé', 'Sin Leche Nestlé (Pura Fruta)']
  },
  {
    id: 'paleta-coco-nestle',
    name: 'Paleta de Coco',
    category: 'paletas',
    sizeDetail: 'Con o Sin Leche Nestlé',
    description: 'Paleta de coco natural. Disponible rellena con leche Nestlé adentro o pura fruta sin leche.',
    price: 6.0,
    image: '/assets/paleta-coco-real.jpg',
    badge: '🥥 Coco',
    inStock: true,
    nestleOption: true,
    toppings: ['Con Leche Nestlé', 'Sin Leche Nestlé']
  },
  {
    id: 'paleta-arandano-nestle',
    name: 'Paleta de Arándano',
    category: 'paletas',
    sizeDetail: 'Con o Sin Leche Nestlé',
    description: 'Paleta artesanal de arándanos frescos con corazón de leche Nestlé adentro o 100% fruta.',
    price: 6.0,
    image: '/assets/paleta-arandano-real.jpg',
    badge: '🫐 Arándano',
    inStock: true,
    nestleOption: true,
    toppings: ['Con Leche Nestlé', 'Sin Leche Nestlé']
  },
  {
    id: 'paleta-lucuma-nestle',
    name: 'Paleta de Lúcuma',
    category: 'paletas',
    sizeDetail: 'Con o Sin Leche Nestlé',
    description: 'Pura lúcuma de seda en paleta cremosa. Disponible rellena con leche Nestlé o sin leche.',
    price: 6.0,
    image: '/assets/paleta-lucuma-real.jpg',
    badge: '✨ Lúcuma',
    inStock: true,
    nestleOption: true,
    toppings: ['Con Leche Nestlé', 'Sin Leche Nestlé']
  },
  {
    id: 'paleta-tropical-mango-aguaje',
    name: 'Helado de Mango',
    category: 'paletas',
    sizeDetail: '100% Pulpa de Mango Natural',
    description: 'Paleta artesanal refrescante elaborada con pulpa 100% natural de mango de selección.',
    price: 6.0,
    image: '/assets/paleta-mango-real.jpg',
    badge: '🥭 Mango Natural',
    inStock: true,
    nestleOption: false,
    toppings: ['Pulpa 100% Natural']
  }
];

export default function App() {
  const [products, setProducts] = useState<ProductItem[]>(DEFAULT_PRODUCTS);
  const [storeStatus,setStoreStatus]=useState<StoreStatus>({open:false,nextOpening:null});
  const [offline,setOffline]=useState(true);
  const [checkoutBusy,setCheckoutBusy]=useState(false);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMessage, setAdminMessage] = useState('');
  const [adminError, setAdminError] = useState('');
  const adminToken = useRef('');
  const revision = useRef<string | null>(null);
  const saving = useRef(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('todos');
  const [appMode, setAppMode] = useState<'catalogo' | 'delivery'>('catalogo');
  
  // Cart & Delivery state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [customizingProduct, setCustomizingProduct] = useState<ProductItem | null>(null);
  const [tempToppings, setTempToppings] = useState<string[]>([]);
  const [tempSyrups, setTempSyrups] = useState<string[]>([]);
  const [tempNestle, setTempNestle] = useState<'con' | 'sin'>('con');
  const [tempNotes, setTempNotes] = useState('');
  const [tempQty, setTempQty] = useState(1);

  // Delivery Form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Yape' | 'Plin' | 'Efectivo Contra Entrega' | 'Tarjeta Contra Entrega'>('Yape');
  const [cashAmount, setCashAmount] = useState('');

  // Admin state
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [selectedProductView, setSelectedProductView] = useState<ProductItem | null>(null);

  const [addons,setAddons]=useState<NonNullable<CatalogResponse['addonInventory']>>([]);
  const isAddonAvailable=(type:string,name:string)=>!addons.some(a=>a.type===type&&a.name===name&&(a.isAvailable===false||a.available===0));
  const applyCatalog = (data: CatalogResponse) => {
    if(data.addonInventory)setAddons(data.addonInventory);
    revision.current = data.revision;
    if (data.catalog) { setProducts(data.catalog.products); setCategories(data.catalog.categories); }
    if (data.store) {setStoreStatus(data.store);setOffline(false);}
  };
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('mode') === 'delivery') setAppMode('delivery');
    let active=true;
    const refresh=()=>void catalogRequest<CatalogResponse>().then(data=>{if(active&&!saving.current) applyCatalog(data)}).catch(()=>{if(active){setOffline(true);setStoreStatus({open:false,nextOpening:null})}});
    refresh();const tick=setInterval(refresh,10000);
    const changed=()=>refresh();
    window.addEventListener('focus',refresh);
    if(DEMO) window.addEventListener('coco-demo-change',changed);
    return()=>{active=false;clearInterval(tick);window.removeEventListener('focus',refresh);window.removeEventListener('coco-demo-change',changed)};
  },[]);
  useEffect(()=>{if(!storeStatus.open){setIsCartOpen(false);setCustomizingProduct(null);setSelectedProductView(null)}},[storeStatus.open]);
  const saveCatalog = async (updated: ProductItem[], nextCategories = categories) => {
    if (saving.current || !adminToken.current) return false;
    saving.current = true;
    setAdminBusy(true);
    setAdminError('');
    setAdminMessage('');
    try {
      const result = await catalogRequest<CatalogResponse>({
        action: 'save', catalog: { products: updated, categories: nextCategories }, revision: revision.current
      }, adminToken.current);
      applyCatalog(result);
      setAdminMessage('Cambios guardados en la carta para todos los clientes.');
      return true;
    } catch (error) {
      setAdminError(error instanceof Error ? error.message : 'No se pudo guardar el catálogo.');
      return false;
    } finally {
      saving.current = false;
      setAdminBusy(false);
    }
  };

  const resetToDefault = async () => {
    if (!window.confirm('¿Restaurar el catálogo original? Se quitarán los productos y categorías añadidos y se restablecerán precios y stock.')) return;
    if (await saveCatalog(DEFAULT_PRODUCTS.map(p=>({...p,stock:null,inStock:false,enabled:true,syrups:p.maxSyrups?OFFICIAL_SYRUPS:[]})), DEFAULT_CATEGORIES)) setActiveCategory('todos');
  };

  const handleOpenAdmin = () => {
    if (isAuthenticated) {
      setIsAdminOpen(true);
    } else {
      setPasswordInput('');
      setAuthError('');
      setIsAuthModalOpen(true);
    }
  };

  const handleVerifyPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError('');
    try {
      const data = await catalogRequest<CatalogResponse>({ action: 'login', password: passwordInput });
      if (!data.token) throw new Error('No se pudo iniciar sesión.');
      adminToken.current = data.token;
      applyCatalog(data);
      if (data.catalog) {
        setProducts(data.catalog.products);
        setCategories(data.catalog.categories);
        setActiveCategory('todos');
      }
      setIsAuthenticated(true);
      setPasswordInput('');
      setShowPassword(false);
      setIsAuthModalOpen(false);
      setIsAdminOpen(true);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setAuthBusy(false);
    }
  };

  const toggleStock = (id: string) => {
    const updated = products.map((p) =>
      p.id === id ? { ...p, enabled: p.enabled === false } : p
    );
    void saveCatalog(updated);
  };

  const updatePrice = async (id: string, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice < 0 || newPrice > 100000) {
      setAdminError('Ingresa un precio válido.');
      return false;
    }
    const updated = products.map((p) =>
      p.id === id ? { ...p, price: Math.round(newPrice * 100) / 100 } : p
    );
    return saveCatalog(updated);
  };

  // Customization & Cart handlers
  const openCustomizer = (product: ProductItem) => {
    if(!storeStatus.open||!product.inStock)return;
    setCustomizingProduct(product);
    setTempToppings([]);
    setTempSyrups([]);
    setTempNestle('con');
    setTempNotes('');
    setTempQty(1);
  };

  const toggleTopping = (topping: string, max: number) => {
    if (tempToppings.includes(topping)) {
      setTempToppings(tempToppings.filter((t) => t !== topping));
    } else {
      if (tempToppings.length < max) {
        setTempToppings([...tempToppings, topping]);
      }
    }
  };

  const toggleSyrup = (syrup: string, max: number) => {
    if (tempSyrups.includes(syrup)) {
      setTempSyrups(tempSyrups.filter((s) => s !== syrup));
    } else {
      if (tempSyrups.length < max) {
        setTempSyrups([...tempSyrups, syrup]);
      }
    }
  };

  const addToCart = () => {
    if (!customizingProduct || !storeStatus.open) return;
    const already=cart.filter(i=>i.productId===customizingProduct.id).reduce((a,i)=>a+i.quantity,0);
    const current=products.find(p=>p.id===customizingProduct.id);
    if(!current?.inStock||current.inventoryMode!=='availability'&&already+tempQty>(current.availableStock??0)){alert("No hay suficientes unidades disponibles.");return;}
    if(tempToppings.some(x=>!isAddonAvailable("toppings",x))||tempSyrups.some(x=>!isAddonAvailable("syrups",x))){alert("Un complemento se agotó. Selecciona otra opción.");return;}
    const newItem: CartItem = {
      id: `${customizingProduct.id}-${Date.now()}`,
      productId: customizingProduct.id,
      name: customizingProduct.name,
      sizeDetail: customizingProduct.sizeDetail,
      price: customizingProduct.price,
      quantity: tempQty,
      selectedToppings: tempToppings,
      selectedSyrups: tempSyrups,
      nestleChoice: customizingProduct.nestleOption ? tempNestle : undefined,
      notes: tempNotes
    };
    setCart([...cart, newItem]);
    setCustomizingProduct(null);
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const updateCartQty = (id: string, delta: number) => {
    const item=cart.find(i=>i.id===id);
    if(!item)return;
    if(delta>0){
      const current=products.find(p=>p.id===item.productId);
      const total=cart.filter(i=>i.productId===item.productId).reduce((sum,i)=>sum+i.quantity,0);
      if(!current?.inStock||item.quantity+delta>100||(current.inventoryMode!=='availability'&&total+delta>(current.availableStock??0))){alert('No hay suficientes unidades disponibles.');return;}
    }
    setCart(
      cart
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Send WhatsApp Order
  const handleSendOrderWhatsApp = async () => {
    if(!storeStatus.open||checkoutBusy)return;
    if (cart.length === 0) {
      alert('Tu carrito está vacío. Agrega al menos un producto.');
      return;
    }
    if (!customerAddress.trim()) {
      alert('Por favor, ingresa tu dirección exacta de entrega en Jaén.');
      return;
    }

    if(paymentMethod==='Tarjeta Contra Entrega'){alert('Por el momento selecciona Yape, Plin o efectivo.');return;}
    const changed=cart.some(i=>{const p=products.find(x=>x.id===i.productId);return !p?.inStock||p.price!==i.price});if(changed){setCart(cart.flatMap(i=>{const p=products.find(x=>x.id===i.productId);return p?.inStock?[{...i,price:p.price}]:[]}));alert('La carta cambió. Revisa el carrito actualizado antes de confirmar.');return;}
    setCheckoutBusy(true);
    try{
      const r=await catalogRequest<{id:string;subtotal:number}>({action:'checkout',items:cart,address:customerAddress,name:customerName,contact:customerPhone,payment:paymentMethod});
      const message='🍓 Hola Corri, quiero continuar con mi pedido '+r.id+'. Productos S/ '+r.subtotal.toFixed(2)+'.';
      if(DEMO){demoCheckout(r.id);alert('Pedido de prueba '+r.id+' enviado al simulador. Abre Simular WhatsApp o el administrador.');}
      else window.location.href='https://wa.me/'+BOT_WHATSAPP_NUMBER+'?text='+encodeURIComponent(message);
      setCart([]);setIsCartOpen(false);
    }catch(e){alert((e as Error).message)}
    finally{setCheckoutBusy(false);void catalogRequest<CatalogResponse>().then(applyCatalog).catch(()=>{})}
  };

  const filteredProducts = products.filter(p => !p.archived && (activeCategory === 'todos' || p.category === activeCategory));

  return (
    <div className="min-h-screen bg-[#120A07] text-[#FFF5EB] font-sans selection:bg-[#E84A5F] selection:text-white pb-28">
      <div inert={!storeStatus.open ? true : undefined}>
      {/* TOP NOTIFICATION BAR */}
      <div className="bg-[#0A0503] text-[#E0D0C5] px-4 py-2 text-xs md:text-sm font-medium flex items-center justify-between border-b border-[#2A1710]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-[#D6C7BC]">🍓 Fresas con Crema, Helados en Coco & Paletas • Jaén</span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href={`https://wa.me/${BOT_WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-amber-400 hover:text-amber-300 font-bold transition-colors"
          >
            <Phone size={14} />
            <span className="hidden sm:inline">WhatsApp:</span> {BOT_WHATSAPP_DISPLAY}
          </a>
          <button
            onClick={handleOpenAdmin}
            className="text-xs bg-[#24130C] hover:bg-[#341B12] px-2.5 py-1 rounded-lg text-amber-200/80 border border-[#3D2015] flex items-center gap-1 transition-colors"
          >
            <Sliders size={12} />
            <span className="hidden md:inline">Admin</span>
          </button>
        </div>
      </div>

      {/* HEADER WITH NATIVE DARK MINIMALIST TOGGLE */}
      <header className="sticky top-0 z-40 bg-[#160D09]/95 backdrop-blur-md border-b border-[#2E1811] px-4 py-3 shadow-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#E84A5F]/80 shadow-md bg-[#24130C] p-0.5">
              <img src="./assets/logo.png" alt="Coco Ricco Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-[#FFF5EB] flex items-center gap-1.5">
                COCO RICCO <span className="text-[#E84A5F]">🍓</span>
              </h1>
              <p className="text-[11px] text-[#A69085] font-medium">Fresas con Crema & Heladería Artesanal</p>
            </div>
          </div>

          {/* MODE TOGGLE: CARTA vs DELIVERY */}
          <div className="flex items-center bg-[#22130D] p-1 rounded-2xl border border-[#3A1F16]">
            <button
              onClick={() => setAppMode('catalogo')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                appMode === 'catalogo'
                  ? 'bg-[#3D2015] text-amber-200 shadow-sm border border-amber-500/20'
                  : 'text-[#968075] hover:text-[#FFF5EB]'
              }`}
            >
              📋 Carta
            </button>
            <button
              onClick={() => setAppMode('delivery')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                appMode === 'delivery'
                  ? 'bg-[#E84A5F] text-white shadow-md'
                  : 'text-[#968075] hover:text-[#E84A5F]'
              }`}
            >
              🛵 Delivery
              {cart.length > 0 && (
                <span className="bg-white text-[#E84A5F] px-1.5 py-0.2 rounded-full text-[10px] font-black">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* HERO BANNER */}
      <section className="max-w-6xl mx-auto px-4 pt-5 pb-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#20100A] via-[#331910] to-[#20100A] border border-[#3E2016] text-[#FFF5EB] p-6 md:p-8 shadow-2xl">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E84A5F]/20 text-[#FF758F] border border-[#E84A5F]/40 text-xs font-bold tracking-wide uppercase mb-3">
              <Sparkles size={13} className="text-[#FF758F]" /> {appMode === 'delivery' ? 'Delivery Express Jaén' : 'Recetas 100% Artesanales'}
            </span>
            <h2 className="text-2xl md:text-3xl font-black leading-tight mb-2 text-[#FFF5EB]">
              {appMode === 'delivery' ? (
                <>Arma tu pedido y recíbelo en tu puerta 🛵🍓</>
              ) : (
                <>Fresas seleccionadas con crema y helados reales 🍨✨</>
              )}
            </h2>
            <p className="text-[#C4B2A7] text-xs md:text-sm mb-4">
              {appMode === 'delivery'
                ? 'Elige tus vasos, selecciona tus toppings favoritos, coloca tu dirección y te lo despachamos en 20-30 min.'
                : '17 toppings oficiales, cáscaras reales de coco y paletas rellenas con leche Nestlé.'}
            </p>
            {appMode === 'catalogo' ? (
              <button
                onClick={() => setAppMode('delivery')}
                className="bg-[#E84A5F] hover:bg-[#D43B50] text-white font-bold px-5 py-2.5 rounded-2xl text-xs md:text-sm flex items-center gap-2 shadow-lg transition-all"
              >
                <ShoppingBag size={16} /> Hacer Pedido para Delivery
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-xl backdrop-blur-sm w-fit">
                <MapPin size={14} className="text-[#E84A5F]" /> Envíos a todo Jaén • Pagos con Yape/Plin o Contra Entrega
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CATEGORY FILTER */}
      <section className="max-w-6xl mx-auto px-4 py-2 sticky top-[62px] z-30 bg-[#120A07]/90 backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'todos', label: '⭐ Todos los Productos' },
            ...categories
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-2xl text-xs md:text-sm font-bold whitespace-nowrap transition-all ${
                activeCategory === cat.id
                  ? 'bg-[#E84A5F] text-white shadow-md'
                  : 'bg-[#22130D] text-[#A69085] hover:bg-[#2C1911] border border-[#351C14]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {/* PRODUCTS GRID */}
      <main className="max-w-6xl mx-auto px-4 py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <motion.div
              layout
              key={product.id}
              className={`group bg-[#1D100A] rounded-3xl overflow-hidden border border-[#331C13] shadow-lg hover:border-[#E84A5F]/40 transition-all flex flex-col justify-between ${
                !product.inStock ? 'opacity-50 grayscale-[50%]' : ''
              }`}
            >
              {/* Image & Badge */}
              <div
                className="relative h-72 sm:h-80 bg-[#160D09] flex items-center justify-center p-2.5 overflow-hidden cursor-pointer"
                onClick={() => setSelectedProductView(product)}
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500 rounded-2xl drop-shadow-md"
                />
                {product.badge && (
                  <span className="absolute top-3 left-3 bg-[#E84A5F] text-white text-xs font-black px-3 py-1 rounded-full shadow-md">
                    {product.badge}
                  </span>
                )}
                {!product.inStock && (
                  <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center rounded-2xl">
                    <span className="bg-red-600 text-white font-black text-xs px-4 py-2 rounded-full uppercase tracking-wider shadow-lg">
                      Agotado Temporalmente
                    </span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <h3 className="font-extrabold text-base md:text-lg text-[#FFF5EB] leading-tight">{product.name}</h3>
                    <span className="text-xl font-black text-[#E84A5F] whitespace-nowrap ml-2">
                      S/. {product.price.toFixed(2)}
                    </span>
                  </div>
                  {product.sizeDetail && <span className="inline-block text-[11px] font-semibold text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-0.5 rounded-lg mb-2">
                    {product.sizeDetail}
                  </span>}
                  <p className="text-xs text-[#BAA79C] leading-relaxed mb-4">{product.description}</p>
                </div>

                {/* Toppings / Actions */}
                <div className="pt-3 border-t border-[#2D1810]">
                  {product.category === 'fresas' && Boolean(product.maxToppings || product.maxSyrups) && (
                    <div className="mb-3">
                      <p className="text-[11px] font-bold text-amber-400/90 uppercase tracking-wider mb-0.5 flex items-center gap-1">
                        <Sparkles size={12} className="text-amber-400" />
                        Toppings & Jarabes incluidos:
                      </p>
                      <p className="text-xs text-[#D6C7BC] font-medium">
                        {product.maxToppings} toppings + {product.maxSyrups} jarabes a elección
                      </p>
                    </div>
                  )}

                  {appMode === 'delivery' ? (
                    <button
                      disabled={!product.inStock || !storeStatus.open}
                      onClick={() => openCustomizer(product)}
                      className={`w-full py-2.5 px-4 rounded-2xl font-bold text-xs md:text-sm flex items-center justify-center gap-2 shadow-sm transition-all ${
                        product.inStock
                          ? 'bg-[#E84A5F] hover:bg-[#D43B50] text-white shadow-md active:scale-98'
                          : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingCart size={16} /> Personalizar & Agregar
                    </button>
                  ) : (
                    <button
                      onClick={() => setSelectedProductView(product)}
                      className="w-full py-2.5 px-4 rounded-2xl font-bold text-xs text-[#FFF5EB] bg-[#2A160F] hover:bg-[#381D14] border border-[#3E2117] transition-all flex items-center justify-center gap-1.5"
                    >
                      <Info size={15} className="text-amber-400" /> Ver Detalles & Fotos
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>

      {/* FLOATING CART BAR FOR MOBILE & DESKTOP (DELIVERY MODE) */}
      {appMode === 'delivery' && cart.length > 0 && (
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-4 left-0 right-0 z-40 max-w-lg mx-auto px-4"
        >
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-[#E84A5F] hover:bg-[#D43B50] text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border border-white/20 transition-transform active:scale-95"
          >
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <ShoppingCart size={20} />
              </div>
              <div className="text-left">
                <p className="text-[11px] font-medium text-white/80">
                  {cart.reduce((a, b) => a + b.quantity, 0)} ítem(s) en tu carrito
                </p>
                <p className="text-sm font-black">Continuar con mi Pedido</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-black bg-white text-[#E84A5F] px-3 py-1 rounded-xl shadow">
                S/. {cartTotal.toFixed(2)}
              </span>
              <ChevronRight size={18} />
            </div>
          </button>
        </motion.div>
      )}

      {/* CUSTOMIZE MODAL (DARK MINIMAL) */}
      <AnimatePresence>
        {customizingProduct && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-[#1C100B] text-[#FFF5EB] border border-[#381F17] rounded-t-3xl sm:rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex gap-3">
                    <img
                      src={customizingProduct.image}
                      alt={customizingProduct.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#381F17]"
                    />
                    <div>
                      <h3 className="font-extrabold text-base md:text-lg text-[#FFF5EB]">{customizingProduct.name}</h3>
                      <p className="text-xs text-[#A69085]">{customizingProduct.sizeDetail}</p>
                      <p className="text-sm font-black text-[#E84A5F]">S/. {customizingProduct.price.toFixed(2)}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setCustomizingProduct(null)}
                    className="p-1 rounded-full bg-[#2A160F] text-[#C4B2A7] hover:bg-[#381D14]"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* TOPPINGS SELECTION */}
                {customizingProduct.maxToppings && customizingProduct.maxToppings > 0 && (
                  <div className="mb-5 bg-[#24130C] p-4 rounded-2xl border border-[#351C13]">
                    <div className="flex justify-between items-center mb-2.5">
                      <label className="text-xs font-black text-[#FFF5EB] uppercase tracking-wider">
                        Elige tus Toppings ({tempToppings.length}/{customizingProduct.maxToppings})
                      </label>
                      <span className="text-[11px] text-amber-400 font-bold">
                        Máx. {customizingProduct.maxToppings}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
                      {customizingProduct.toppings.map((top) => {
                        const isSelected = tempToppings.includes(top);
                        return (
                          <button
                            key={top}
                            disabled={!isAddonAvailable("toppings",top)&&!isSelected}
                            onClick={() => toggleTopping(top, customizingProduct.maxToppings || 2)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-[#E84A5F] text-white shadow-sm'
                                : 'bg-[#190C07] text-[#C4B2A7] border border-[#331B12] hover:border-[#E84A5F]/50'
                            }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {top}{!isAddonAvailable("toppings",top)?" · Agotado":""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SYRUPS SELECTION */}
                {customizingProduct.maxSyrups && customizingProduct.maxSyrups > 0 && (
                  <div className="mb-5 bg-[#24130C] p-4 rounded-2xl border border-[#351C13]">
                    <div className="flex justify-between items-center mb-2.5">
                      <label className="text-xs font-black text-[#FFF5EB] uppercase tracking-wider">
                        Elige tus Jarabes ({tempSyrups.length}/{customizingProduct.maxSyrups})
                      </label>
                      <span className="text-[11px] text-amber-400 font-bold">Máx. {customizingProduct.maxSyrups}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(customizingProduct.syrups || []).map((syr) => {
                        const isSelected = tempSyrups.includes(syr);
                        return (
                          <button
                            key={syr}
                            disabled={!isAddonAvailable("syrups",syr)&&!isSelected}
                            onClick={() => toggleSyrup(syr, customizingProduct.maxSyrups || 2)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-[#E84A5F] text-white shadow-sm'
                                : 'bg-[#190C07] text-[#C4B2A7] border border-[#331B12] hover:border-[#E84A5F]/50'
                            }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {syr}{!isAddonAvailable("syrups",syr)?" · Agotado":""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* PALETAS NESTLE OPTION */}
                {customizingProduct.nestleOption && (
                  <div className="mb-4 bg-[#24130C] p-4 rounded-2xl border border-[#351C13]">
                    <label className="block text-xs font-black text-[#FFF5EB] uppercase tracking-wider mb-2">
                      Tipo de Relleno
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setTempNestle('con')}
                        className={`p-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          tempNestle === 'con'
                            ? 'bg-[#E84A5F] text-white shadow-sm'
                            : 'bg-[#190C07] text-[#C4B2A7] border border-[#331B12]'
                        }`}
                      >
                        <Milk size={14} /> Con Leche Nestlé
                      </button>
                      <button
                        onClick={() => setTempNestle('sin')}
                        className={`p-2.5 rounded-xl text-xs font-bold transition-all ${
                          tempNestle === 'sin'
                            ? 'bg-[#E84A5F] text-white shadow-sm'
                            : 'bg-[#190C07] text-[#C4B2A7] border border-[#331B12]'
                        }`}
                      >
                        Pura Fruta (Sin Leche)
                      </button>
                    </div>
                  </div>
                )}

                {/* NOTES */}
                <div className="mb-4">
                  <label className="block text-xs font-bold text-[#A69085] mb-1">
                    Instrucciones Especiales (Opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Poco dulce, chantilly aparte, etc."
                    value={tempNotes}
                    onChange={(e) => setTempNotes(e.target.value)}
                    className="w-full text-xs p-3 rounded-xl border border-[#351C13] bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]"
                  />
                </div>
              </div>

              {/* QUANTITY & ADD BUTTON */}
              <div className="pt-4 border-t border-[#2E1811] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 bg-[#24130C] px-3 py-1.5 rounded-2xl border border-[#351C13]">
                  <button
                    onClick={() => setTempQty(Math.max(1, tempQty - 1))}
                    className="p-1 text-[#C4B2A7] hover:text-white"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="font-black text-sm w-6 text-center text-[#FFF5EB]">{tempQty}</span>
                  <button
                    onClick={() => {
                      const current=products.find(p=>p.id===customizingProduct.id);
                      const already=cart.filter(i=>i.productId===customizingProduct.id).reduce((sum,i)=>sum+i.quantity,0);
                      if(!current?.inStock||tempQty>=100||(current.inventoryMode!=='availability'&&already+tempQty+1>(current.availableStock??0))){alert('No hay más unidades disponibles.');return;}
                      setTempQty(tempQty+1);
                    }}
                    className="p-1 text-[#C4B2A7] hover:text-white"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  onClick={addToCart}
                  className="flex-1 bg-[#E84A5F] hover:bg-[#D43B50] text-white font-bold py-3 px-4 rounded-2xl text-xs md:text-sm shadow-lg flex items-center justify-center gap-2"
                >
                  <ShoppingCart size={16} /> Agregar (S/. {(customizingProduct.price * tempQty).toFixed(2)})
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CART & DELIVERY CHECKOUT MODAL (DRAWER OPTIMIZADO) */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-[#1C100B] text-[#FFF5EB] border border-[#381F17] rounded-t-3xl sm:rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-3.5 border-b border-[#2E1811] mb-4">
                  <h3 className="text-lg md:text-xl font-black text-[#FFF5EB] flex items-center gap-2">
                    <ShoppingCart className="text-[#E84A5F]" /> Tu Pedido de Delivery
                  </h3>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="p-1.5 rounded-full bg-[#2A160F] text-[#C4B2A7] hover:bg-[#381D14]"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* CART ITEMS LIST */}
                {cart.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-sm text-[#A69085] font-medium mb-3">Tu carrito está vacío.</p>
                    <button
                      onClick={() => setIsCartOpen(false)}
                      className="bg-[#E84A5F] text-white text-xs font-bold px-5 py-2.5 rounded-xl"
                    >
                      Explorar la Carta
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 mb-5 max-h-56 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#24130C] p-3 rounded-2xl border border-[#351C13] flex items-center justify-between gap-3"
                      >
                        <div className="flex-1">
                          <h4 className="text-xs font-black text-[#FFF5EB]">{item.name}</h4>
                          <p className="text-[11px] text-[#A69085]">{item.sizeDetail}</p>
                          {item.selectedToppings.length > 0 && (
                            <p className="text-[10px] text-[#FF758F] font-bold">
                              Toppings: {item.selectedToppings.join(', ')}
                            </p>
                          )}
                          {item.selectedSyrups.length > 0 && (
                            <p className="text-[10px] text-amber-300/90 font-semibold">
                              Jarabes: {item.selectedSyrups.join(', ')}
                            </p>
                          )}
                          {item.nestleChoice && (
                            <p className="text-[10px] text-stone-300 font-semibold">
                              {item.nestleChoice === 'con' ? '✓ Con Leche Nestlé' : '✓ Sin Leche'}
                            </p>
                          )}
                          <p className="text-xs font-black text-[#E84A5F] mt-1">
                            S/. {(item.price * item.quantity).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 bg-[#170C07] px-2 py-1 rounded-xl border border-[#331B12]">
                          <button
                            onClick={() => updateCartQty(item.id, -1)}
                            className="text-[#C4B2A7] hover:text-white p-0.5"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="text-xs font-black w-4 text-center text-[#FFF5EB]">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(item.id, 1)}
                            className="text-[#C4B2A7] hover:text-white p-0.5"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-400 hover:text-red-300 p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* DELIVERY ADDRESS FORM */}
                {cart.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-[#2E1811]">
                    <h4 className="text-xs font-black text-[#FFF5EB] uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin size={15} className="text-[#E84A5F]" /> Datos de Entrega en Jaén
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#A69085] mb-1">Tu Nombre:</label>
                        <input
                          type="text"
                          placeholder="Ej. Juan Pérez"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-xl border border-[#351C13] bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#A69085] mb-1">Tu Teléfono:</label>
                        <input
                          type="tel"
                          placeholder="Ej. 999 999 999"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-xl border border-[#351C13] bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-[#FF758F] mb-1">
                        Dirección Exacta & Referencia en Jaén (*Obligatorio para Delivery):
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Jr. San Martín 450 (Frente al parque, portón marrón)"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        className="w-full text-xs p-3 rounded-xl border-2 border-[#E84A5F]/50 bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F] font-medium"
                      />
                    </div>

                    {/* PAYMENT METHOD (INCLUYE CONTRA ENTREGA) */}
                    <div>
                      <label className="block text-[11px] font-bold text-[#A69085] mb-1.5">Método de Pago:</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: 'Yape', label: '💳 Yape (938 955 940)', icon: Smartphone },
                          { id: 'Plin', label: '📱 Plin (938 955 940)', icon: Smartphone },
                          { id: 'Efectivo Contra Entrega', label: '💵 Efectivo Contra Entrega', icon: Banknote },
                          { id: 'Tarjeta Contra Entrega', label: '💳 Tarjeta / POS Contra Entrega', icon: CreditCard }
                        ].map((m) => {
                          const isSel = paymentMethod === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMethod(m.id as any)}
                              className={`p-2.5 rounded-xl text-[11px] font-bold text-left transition-all flex items-center gap-1.5 ${
                                isSel
                                  ? 'bg-[#E84A5F] text-white shadow-sm border border-white/20'
                                  : 'bg-[#24130C] text-[#C4B2A7] border border-[#351C13] hover:border-[#E84A5F]/40'
                              }`}
                            >
                              <m.icon size={14} className={isSel ? 'text-white' : 'text-amber-400'} />
                              <span className="truncate">{m.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {paymentMethod === 'Efectivo Contra Entrega' && (
                        <div className="mt-2.5 bg-[#24130C] p-2.5 rounded-xl border border-[#351C13]">
                          <label className="block text-[11px] font-bold text-amber-300 mb-1">
                            ¿Con cuánto vas a pagar? (Para que el motorizado lleve tu vuelto exacto):
                          </label>
                          <input
                            type="text"
                            placeholder="Ej. S/ 20 o S/ 50"
                            value={cashAmount}
                            onChange={(e) => setCashAmount(e.target.value)}
                            className="w-full text-xs p-2 rounded-lg border border-[#351C13] bg-[#170C07] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* TOTAL & CONFIRM BUTTON */}
              {cart.length > 0 && (
                <div className="pt-4 border-t border-[#2E1811] mt-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-bold text-[#A69085]">Total a Pagar (Productos):</span>
                    <span className="text-2xl font-black text-[#E84A5F]">S/. {cartTotal.toFixed(2)}</span>
                  </div>

                  <button
                    disabled={checkoutBusy || !storeStatus.open}
                    onClick={handleSendOrderWhatsApp}
                    className="w-full bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black py-3.5 px-6 rounded-2xl text-sm shadow-xl flex items-center justify-center gap-2 transition-all transform active:scale-98"
                  >
                    <Send size={18} /> Confirmar y Enviar Pedido a WhatsApp
                  </button>
                  <p className="text-[10px] text-center text-[#A69085] mt-2 font-medium">
                    ⚡ Nuestro Bot 24/7 procesará tu orden y notificará de inmediato al motorizado en Jaén.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DETAIL MODAL (CATALOG MODE) */}
      <AnimatePresence>
        {selectedProductView && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#1C100B] text-[#FFF5EB] border border-[#381F17] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
            >
              <div className="relative h-80 sm:h-96 bg-[#160D09] flex items-center justify-center p-3 overflow-hidden">
                <img
                  src={selectedProductView.image}
                  alt={selectedProductView.name}
                  className="w-full h-full object-contain rounded-2xl"
                />
                <button
                  onClick={() => setSelectedProductView(null)}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 backdrop-blur-sm"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6">
                <div className="flex justify-between items-baseline mb-2">
                  <h3 className="font-extrabold text-xl text-[#FFF5EB]">{selectedProductView.name}</h3>
                  <span className="text-2xl font-black text-[#E84A5F]">
                    S/. {selectedProductView.price.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs font-bold text-amber-400 mb-3">{selectedProductView.sizeDetail}</p>
                <p className="text-sm text-[#C4B2A7] leading-relaxed mb-6">{selectedProductView.description}</p>

                <button
                  onClick={() => {
                    setSelectedProductView(null);
                    setAppMode('delivery');
                    openCustomizer(selectedProductView);
                  }}
                  className="w-full bg-[#E84A5F] hover:bg-[#D43B50] text-white font-bold py-3 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <ShoppingCart size={16} /> Pedir este Producto para Delivery
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      </div>
      {!storeStatus.open && <ClosedOverlay store={storeStatus} offline={offline} onAdmin={handleOpenAdmin}/>}
      {DEMO && <DemoPanel/>}
      {/* ADMIN CONTROL PANEL */}
      <AnimatePresence>
        {isAdminOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#1C100B] text-[#FFF5EB] rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl border border-amber-500/30"
            >
              <div className="flex items-center justify-between pb-4 border-b border-stone-800 mb-6">
                <div className="flex items-center gap-2">
                  <Sliders className="text-amber-400" />
                  <h3 className="font-black text-lg text-amber-300">Panel de Control & Precios (Dueño)</h3>
                </div>
                <button
                  disabled={adminBusy}
                  onClick={() => setIsAdminOpen(false)}
                  className="p-1 rounded-full bg-stone-800 text-stone-300 hover:bg-stone-700"
                >
                  <X size={18} />
                </button>
              </div>

              <AdminBusiness token={adminToken.current} onChange={applyCatalog}/>
              <AddProductForm categories={categories} busy={adminBusy} onSave={async (product, category) => {
                const saved = await saveCatalog([...products, product], category ? [...categories, category] : categories);
                if (saved) setActiveCategory(product.category);
                return saved;
              }} />
              {adminError && <p role="alert" className="text-xs font-bold text-red-400 mb-3">{adminError}</p>}
              {adminMessage && <p role="status" className="text-xs font-bold text-emerald-400 mb-3">{adminMessage}</p>}
              {adminBusy && <p role="status" className="text-xs font-bold text-amber-300 mb-3">Guardando cambios...</p>}
              <div className="space-y-4 mb-6">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-stone-900/80 border border-stone-800 gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div>
                        <p className="text-xs font-bold text-white">{p.name}</p>
                        <p className="text-[11px] text-stone-400">{p.sizeDetail}</p><label className="block text-[11px] text-amber-300 mt-1">Cambiar foto<input type="file" accept="image/jpeg,image/png,image/webp" disabled={adminBusy} className="block w-full text-[10px] text-stone-400" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{const image=await prepareImage(file);await saveCatalog(products.map(x=>x.id===p.id?{...x,image}:x))}catch(err){setAdminError((err as Error).message)}}}/></label><details className="text-xs mt-1"><summary>Complementos</summary><form className="space-y-1" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const split=(k:string)=>String(f.get(k)||'').split(',').map(x=>x.trim()).filter(Boolean);void saveCatalog(products.map(x=>x.id===p.id?{...x,toppings:split('toppings'),syrups:split('syrups'),maxToppings:Number(f.get('maxToppings')),maxSyrups:Number(f.get('maxSyrups')),nestleOption:f.get('nestle')==='on'}:x))}}><label>Toppings<input name="toppings" defaultValue={p.toppings.join(', ')} className="w-full bg-stone-800 p-1 rounded"/></label><label>Máximo<input name="maxToppings" type="number" min="0" max="20" defaultValue={p.maxToppings||0} className="w-14 bg-stone-800 p-1 rounded"/></label><label>Jarabes<input name="syrups" defaultValue={(p.syrups||[]).join(', ')} className="w-full bg-stone-800 p-1 rounded"/></label><label>Máximo<input name="maxSyrups" type="number" min="0" max="20" defaultValue={p.maxSyrups||0} className="w-14 bg-stone-800 p-1 rounded"/></label><label><input name="nestle" type="checkbox" defaultChecked={p.nestleOption}/> Opción Nestlé</label><button className="bg-amber-500 text-black p-1 rounded" type="submit">Guardar complementos</button></form></details>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-[11px] text-stone-400">Tipo<select disabled={adminBusy} className="block bg-stone-800 text-xs rounded p-1" value={p.inventoryMode||'quantity'} onChange={e=>{const mode=e.target.value as "availability"|"quantity";if(window.confirm("Cambiar tipo de inventario: deberás configurar la nueva disponibilidad."))void saveCatalog(products.map(x=>x.id===p.id?{...x,inventoryMode:mode,available:false,stock:null}:x))}}><option value="availability">Preparado al momento</option><option value="quantity">Unidades</option></select></label>
                      {p.inventoryMode==='availability'?<button disabled={adminBusy} type="button" className={`p-2 rounded text-xs font-bold ${p.available?'bg-emerald-700':'bg-rose-700'}`} onClick={()=>void saveCatalog(products.map(x=>x.id===p.id?{...x,available:!x.available}:x))}>{p.available?'🟢 Disponible':'🔴 No disponible'}</button>:<label className="text-[11px] text-stone-400">Stock total
                        <input type="number" min="0" step="1" key={String(p.stock)} defaultValue={p.stock??''} placeholder="Sin definir" aria-label={'Stock de '+p.name} className="w-20 bg-stone-800 border border-stone-700 rounded-lg text-xs p-1.5 block" onBlur={e=>{const n=Number(e.target.value);if(e.target.value!==''&&n!==p.stock)void saveCatalog(products.map(x=>x.id===p.id?{...x,stock:n}:x))}} onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur()}}/>
                        <small>{p.availableStock??0} disponibles</small>
                      </label>}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-stone-400">S/.</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100000"
                          key={p.price}
                          defaultValue={p.price}
                          disabled={adminBusy}
                          aria-label={`Precio de ${p.name}`}
                          onBlur={async (e) => {
                            const input = e.currentTarget;
                            const price = input.value.trim() === '' ? NaN : Number(input.value);
                            if (price !== p.price && !(await updatePrice(p.id, price))) input.value = String(p.price);
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                          className="w-16 bg-stone-800 border border-stone-700 rounded-lg text-xs font-bold p-1.5 text-center text-amber-300 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <button
                        disabled={adminBusy}
                        onClick={() => toggleStock(p.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          p.inStock ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {p.enabled === false ? 'Pausado' : 'Habilitado'}
                      </button>
                      <button disabled={adminBusy} className="px-2 py-1 text-xs text-stone-300 border border-stone-600 rounded" onClick={()=>{if(window.confirm(p.archived?"¿Reactivar producto?":"¿Retirar producto de la carta? Se conserva su historial."))void saveCatalog(products.map(x=>x.id===p.id?{...x,archived:!x.archived,enabled:!!x.archived}:x))}}>{p.archived?'Reactivar':'Retirar'}</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3 justify-between items-center pt-4 border-t border-stone-800">
                <button
                  disabled={adminBusy}
                  onClick={resetToDefault}
                  className="text-xs text-stone-400 hover:text-white flex items-center gap-1.5"
                >
                  <RefreshCw size={13} /> Restaurar Catálogo Original
                </button>
                <button type="button" disabled={adminBusy} onClick={() => {
                  adminToken.current = '';
                  setIsAuthenticated(false);
                  setIsAdminOpen(false);
                  setAdminError('');
                  setAdminMessage('');
                }} className="text-xs text-stone-400 hover:text-white">Cerrar sesión</button>
                <button
                  disabled={adminBusy}
                  onClick={() => setIsAdminOpen(false)}
                  className="bg-amber-400 hover:bg-amber-300 text-[#2C1810] font-black text-xs px-5 py-2.5 rounded-xl"
                >
                  Guardar y Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AUTH MODAL */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#1C100B] text-[#FFF5EB] border border-[#381F17] rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-amber-400/20 text-amber-400 border border-amber-400/30 mx-auto flex items-center justify-center mb-3">
                <Lock size={20} />
              </div>
              <h3 className="font-extrabold text-lg text-[#FFF5EB] mb-1">Acceso Administrativo</h3>
              <p className="text-xs text-[#A69085] mb-4">Ingresa tu contraseña de administrador para gestionar la carta.</p>

              <form onSubmit={handleVerifyPassword}>
                <div className="relative mb-3">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Contraseña Admin"
                    autoComplete="current-password"
                    disabled={authBusy}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full text-center text-lg tracking-widest font-black p-3 rounded-2xl border border-[#351C13] bg-[#24130C] text-[#FFF5EB] focus:outline-none focus:border-[#E84A5F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-stone-400 hover:text-stone-300"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {authError && <p className="text-xs text-red-400 font-bold mb-3">{authError}</p>}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => setIsAuthModalOpen(false)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#2A160F] text-stone-300 hover:bg-[#381D14]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#E84A5F] text-white hover:bg-[#D43B50]"
                  >
                    {authBusy ? 'Entrando...' : 'Entrar'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
