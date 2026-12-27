import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { dirname } from 'node:path';

// The password and GitHub write token are server-only Vercel environment variables.
const LIMIT = 3_000_000;
const fail = (status, message) => Object.assign(new Error(message), { status });
const equal = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const secret = () => {
  if (!process.env.ADMIN_PASSWORD) throw fail(503, 'Falta configurar ADMIN_PASSWORD en Vercel.');
  return process.env.ADMIN_PASSWORD;
};
function sign(value) {
  return createHmac('sha256', secret()).update(value).digest('hex');
}
function token() {
  const payload = `${Date.now() + 8 * 60 * 60 * 1000}.${randomBytes(16).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}
function authorized(req) {
  const value = (req.headers.authorization || '').replace(/^Bearer /, '');
  const [expiry, nonce, signature, ...extra] = value.split('.');
  return !extra.length && !!nonce && !!signature && Number(expiry) > Date.now() &&
    equal(signature, sign(`${expiry}.${nonce}`));
}
function config() {
  const repo = process.env.GITHUB_CATALOG_REPO || '';
  const access = process.env.GITHUB_CATALOG_TOKEN;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !access) {
    throw fail(503, 'Falta configurar GITHUB_CATALOG_REPO y GITHUB_CATALOG_TOKEN en Vercel.');
  }
  const branch = process.env.GITHUB_CATALOG_BRANCH || 'main';
  const url = `https://api.github.com/repos/${repo}/contents/catalogo-datos.json`;
  const headers = { Authorization: `Bearer ${access}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'CocoRicco-Catalogo' };
  return { url, branch, headers };
}
async function remoteRead() {
  const local = process.env.CATALOG_LOCAL_FILE;
  if (local) {
    try {
      const raw = await readFile(local, 'utf8');
      return { catalog: JSON.parse(raw), revision: sign(raw) };
    } catch (err) {
      if (err.code === 'ENOENT') return { catalog: null, revision: null };
      throw err;
    }
  }
  const { url, branch, headers } = config();
  const endpoint = `${url}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(endpoint, { headers, cache: 'no-store' });
  if (response.status === 404) {
    // Distinguish an absent file from a missing/inaccessible branch or repository.
    const repo = process.env.GITHUB_CATALOG_REPO;
    const branchResponse = await fetch(`https://api.github.com/repos/${repo}/branches/${encodeURIComponent(branch)}`, { headers });
    if (!branchResponse.ok) throw fail(503, 'No se pudo acceder a la rama de GitHub indicada o el token no tiene permisos.');
    return { catalog: null, revision: null };
  }
  if (!response.ok) throw fail(503, 'No se pudo leer el catálogo compartido de GitHub.');
  const file = await response.json();
  let raw;
  if (file.encoding === 'base64' && file.content) raw = Buffer.from(file.content, 'base64').toString('utf8');
  else {
    const content = await fetch(endpoint, { headers: { ...headers, Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
    if (!content.ok) throw fail(503, 'No se pudo descargar el catálogo compartido.');
    raw = await content.text();
  }
  return { catalog: JSON.parse(raw), revision: file.sha };
}
function validate(catalog) {
  if (!catalog || !Array.isArray(catalog.products) || !Array.isArray(catalog.categories)) throw fail(400, 'Catálogo inválido.');
  const bounded = (value, max) => typeof value === 'string' && value.length <= max;
  const ids = new Set(), productIds = new Set();
  for (const c of catalog.categories) {
    if (!c || !bounded(c.id, 100) || !c.id || c.id === 'todos' || ids.has(c.id) || !bounded(c.label, 100) || !c.label.trim()) throw fail(400, 'Categoría inválida.');
    ids.add(c.id);
  }
  for (const p of catalog.products) {
    if (!p || !bounded(p.id, 120) || !p.id || productIds.has(p.id) || !ids.has(p.category) ||
      !bounded(p.name, 120) || !p.name.trim() || !bounded(p.description, 1000) || !bounded(p.sizeDetail, 200) ||
      typeof p.price !== 'number' || !Number.isFinite(p.price) || p.price < 0 || p.price > 100000 ||
      typeof p.inStock !== 'boolean' || !Array.isArray(p.toppings) || !p.toppings.every(t => bounded(t, 200)) ||
      typeof p.image !== 'string' || !(/^(?:\.?\/)?assets\/[\w.-]+$/.test(p.image) || /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image))) {
      throw fail(400, 'Uno de los productos contiene datos inválidos.');
    }
    productIds.add(p.id);
  }
  const raw = JSON.stringify(catalog);
  if (Buffer.byteLength(raw) > LIMIT) throw fail(413, 'El catálogo alcanzó el límite de almacenamiento de esta versión. Usa imágenes más pequeñas.');
  return raw;
}
async function remoteWrite(catalog, expectedRevision) {
  const raw = validate(catalog);
  const current = await remoteRead();
  if (current.revision !== expectedRevision) throw fail(409, 'El catálogo cambió desde otro dispositivo. Recarga la página antes de volver a editar.');
  const local = process.env.CATALOG_LOCAL_FILE;
  if (local) {
    await mkdir(dirname(local), { recursive: true });
    const temporary = `${local}.${randomBytes(8).toString('hex')}.tmp`;
    await writeFile(temporary, raw);
    await rename(temporary, local);
    return sign(raw);
  }
  const { url, branch, headers } = config();
  const response = await fetch(url, {
    method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      branch, message: 'Actualizar catálogo Coco Ricco desde el panel',
      content: Buffer.from(raw).toString('base64'),
      ...(current.revision ? { sha: current.revision } : {})
    })
  });
  if (response.status === 409 || response.status === 422) throw fail(409, 'No fue posible guardar en GitHub: verifica que la rama permita cambios y recarga el catálogo.');
  if (!response.ok) throw fail(503, 'No se pudo guardar el catálogo en GitHub. Verifica los permisos de escritura.');
  const result = await response.json();
  return result.content.sha;
}
async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > LIMIT + 10000) throw fail(413, 'El catálogo es demasiado grande.');
    chunks.push(Buffer.from(chunk));
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw fail(400, 'Solicitud inválida.'); }
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const send = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)); };
  try {
    if (req.method === 'GET') return send(200, await remoteRead());
    if (req.method !== 'POST') return send(405, { error: 'Método no permitido.' });
    const data = await body(req);
    if (data.action === 'login') {
      if (typeof data.password !== 'string' || !equal(data.password, secret())) throw fail(401, 'Contraseña incorrecta. Inténtalo de nuevo.');
      return send(200, { token: token(), ...await remoteRead() });
    }
    if (!authorized(req)) throw fail(401, 'Sesión expirada. Vuelve a iniciar sesión.');
    if (data.action !== 'save') throw fail(400, 'Acción inválida.');
    const revision = await remoteWrite(data.catalog, data.revision);
    return send(200, { revision });
  } catch (err) {
    return send(err.status || 500, { error: err.status ? err.message : 'No se pudo completar la operación del catálogo.' });
  }
}
