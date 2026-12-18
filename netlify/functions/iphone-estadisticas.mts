// Página privada con cuántos iPhone usan la app instalada.
// Se abre con /api/iphone-estadisticas?clave=LA_CLAVE, donde LA_CLAVE es la
// variable de entorno ESTADISTICAS_CLAVE que se define en Netlify.
import { getStore } from "@netlify/blobs"
import type { Config, Context } from "@netlify/functions"
import { lastDays, RETENTION_DAYS, storeName, todayBogota } from "../lib/contador.mts"

const DAYS_SHOWN = 14

/** Compara la clave sin cortar en el primer carácter distinto */
function sameKey(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

function page(body: string, status = 200): Response {
  return new Response(
    `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>iPhone con la app — Ondas del Orteguaza</title>
<style>
  body{margin:0; font-family:system-ui,sans-serif; background:#071B3D; color:#F5F7FA; padding:28px 18px;}
  main{max-width:560px; margin:0 auto;}
  h1{font-size:1.4rem; margin:0 0 6px;} .sub{color:#9FB3D1; margin:0 0 24px; font-size:.9rem;}
  .grid{display:grid; grid-template-columns:repeat(2,1fr); gap:12px; margin-bottom:28px;}
  .card{background:#0B2A5B; border:1px solid rgba(245,247,250,.15); border-radius:10px; padding:16px;}
  .card b{display:block; font-size:2rem; color:#E8A33D;} .card span{font-size:.85rem; color:#C9D5E8;}
  table{width:100%; border-collapse:collapse; font-size:.9rem;}
  td,th{padding:8px 6px; border-bottom:1px solid rgba(245,247,250,.12); text-align:left;}
  td:last-child,th:last-child{text-align:right;}
  .note{color:#9FB3D1; font-size:.8rem; margin-top:20px; line-height:1.45;}
</style></head><body><main>${body}</main></body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex, nofollow",
      },
    },
  )
}

export default async (req: Request, context: Context) => {
  const expected = Netlify.env.get("ESTADISTICAS_CLAVE") ?? ""
  if (!expected) {
    return page("<h1>Falta configurar la clave</h1><p class=\"sub\">Define la variable ESTADISTICAS_CLAVE en Netlify y vuelve a publicar.</p>", 503)
  }
  const given = new URL(req.url).searchParams.get("clave") ?? ""
  if (!sameKey(given, expected)) return page("<h1>Clave incorrecta</h1>", 401)

  const store = getStore(storeName(context.deploy?.context))
  const today = todayBogota()
  const days = lastDays(today, 30)

  const [{ blobs: all }, ...perDay] = await Promise.all([
    store.list({ prefix: "dias/" }),
    ...days.map((d) => store.list({ prefix: `dias/${d}/` })),
  ])
  // Claves "dias/AAAA-MM-DD/<id>": el id es lo que va después de la segunda barra
  const yearDevices = new Set(all.map((b) => b.key.split("/")[2])).size

  const idsOf = (i: number) => perDay[i].blobs.map((b) => b.key.slice(`dias/${days[i]}/`.length))
  const uniqueIn = (n: number) => new Set(days.slice(0, n).flatMap((_, i) => idsOf(i))).size

  const rows = days
    .slice(0, DAYS_SHOWN)
    .map((d, i) => `<tr><td>${d}</td><td>${perDay[i].blobs.length}</td></tr>`)
    .join("")

  return page(`
    <h1>iPhone con la app instalada</h1>
    <p class="sub">Ondas del Orteguaza · datos hasta hoy, ${today} (hora de Colombia)</p>
    <div class="grid">
      <div class="card"><b>${yearDevices}</b><span>iPhone en los últimos ${RETENTION_DAYS / 365 === 1 ? "12 meses" : `${RETENTION_DAYS} días`}</span></div>
      <div class="card"><b>${uniqueIn(30)}</b><span>la abrieron en los últimos 30 días</span></div>
      <div class="card"><b>${uniqueIn(7)}</b><span>la abrieron en los últimos 7 días</span></div>
      <div class="card"><b>${perDay[0].blobs.length}</b><span>la abrieron hoy</span></div>
    </div>
    <table><thead><tr><th>Día</th><th>iPhone que la abrieron</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="note">Cuenta los iPhone y iPad que abren la app desde la pantalla de inicio, como mucho una vez al día.
    Si alguien borra los datos de Safari o reinstala la app, cuenta como un aparato nuevo.</p>`)
}

export const config: Config = {
  path: "/api/iphone-estadisticas",
  method: "GET",
}
