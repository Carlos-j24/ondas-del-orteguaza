// Recibe un aviso anónimo cuando la app instalada se abre en un iPhone o iPad.
// Guarda solo un identificador al azar que crea el propio aparato y la fecha;
// nada de nombre, teléfono ni IP. Sirve para saber cuántos iPhone usan la app.
import { getStore } from "@netlify/blobs"
import type { Config, Context } from "@netlify/functions"
import { storeName, todayBogota } from "../lib/contador.mts"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export default async (req: Request, context: Context) => {
  let id = ""
  try {
    const body = await req.json()
    id = String(body?.id ?? "").toLowerCase()
  } catch {
    return new Response("Cuerpo inválido", { status: 400 })
  }
  if (!UUID.test(id)) return new Response("Identificador inválido", { status: 400 })

  const store = getStore(storeName(context.deploy?.context))
  const today = todayBogota()
  // Una clave por aparato y día. onlyIfNew: si ya existe no se reescribe.
  // La función iphone-limpieza borra los días de hace más de un año.
  await store.set(`dias/${today}/${id}`, "", { onlyIfNew: true })
  return new Response(null, { status: 204 })
}

export const config: Config = {
  path: "/api/iphone-ping",
  method: "POST",
  // Frena a quien intente inflar el conteo enviando avisos sin parar
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
