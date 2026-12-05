// Avisa a Atlas cuando alguien abre una cotización (sin tocar las páginas).
// Atlas ignora bots, vistas previas de WhatsApp y las visitas del propio Alonso.
// Abrir cualquier cotización con ?yo marca este navegador como de Alonso (cookie de un año).
const ATLAS = 'https://atlas-production-e86fb9e4.up.railway.app/api/vista'
const ESTATICO = /\.(css|js|mjs|png|jpe?g|gif|svg|webp|avif|ico|woff2?|ttf|otf|pdf|mp4|json|xml|txt|map)$/i

export default async (request, context) => {
  const res = await context.next()
  try {
    const url = new URL(request.url)
    const tipo = res.headers.get('content-type') || ''
    if (request.method !== 'GET' || res.status !== 200 || !tipo.includes('text/html') || ESTATICO.test(url.pathname)) return res
    if (url.searchParams.has('yo')) {
      const r = new Response(res.body, res)
      r.headers.append('set-cookie', 'atlas_yo=1; Max-Age=31536000; Path=/; Secure; SameSite=Lax')
      return r
    }
    if ((request.headers.get('cookie') || '').includes('atlas_yo=1')) return res
    if (request.headers.get('sec-purpose') || request.headers.get('purpose')) return res // precargas del navegador
    const secreto = Netlify.env.get('ATLAS_VISTAS_SECRET')
    if (!secreto) return res
    const envio = fetch(ATLAS, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-vistas-secret': secreto },
      body: JSON.stringify({ sitio: url.hostname, ruta: url.pathname, ip: context.ip, ua: request.headers.get('user-agent') || '', ciudad: context.geo?.city }),
    }).catch(() => {})
    if (context.waitUntil) context.waitUntil(envio)
    else await envio
  } catch {}
  return res
}

export const config = { path: '/*', excludedPath: ['/img/*', '/fonts/*', '/assets/*', '/*.css', '/*.js', '/*.ico', '/*.png', '/*.jpg', '/*.svg', '/*.webp', '/*.woff2'] }
