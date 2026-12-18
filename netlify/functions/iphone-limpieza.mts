// Borra los avisos del contador de iPhone con más de un año, como promete la política
// de privacidad. Corre el día 1 de cada mes a las 3:00 a.m. de Colombia (8:00 UTC;
// Colombia no cambia de hora en el año). Solo se ejecuta en la versión publicada.
import { getStore } from "@netlify/blobs"
import type { Config } from "@netlify/functions"
import { lastDays, RETENTION_DAYS, storeName, todayBogota } from "../lib/contador.mts"

export default async () => {
  const store = getStore(storeName("production"))
  const cutoff = lastDays(todayBogota(), RETENTION_DAYS + 1).at(-1)! // fecha más vieja que se conserva
  const { directories } = await store.list({ prefix: "dias/", directories: true })
  // Cada carpeta es "dias/AAAA-MM-DD" (sin depender de si trae la barra final)
  const old = directories
    .map((dir) => dir.replace(/\/$/, ""))
    .filter((dir) => dir.slice("dias/".length) < cutoff)

  let deleted = 0
  for (const dir of old) {
    const { blobs } = await store.list({ prefix: `${dir}/` })
    await Promise.all(blobs.map((b) => store.delete(b.key)))
    deleted += blobs.length
  }
  console.log(`Limpieza del contador: ${old.length} días y ${deleted} avisos borrados (se conserva desde ${cutoff})`)
}

export const config: Config = {
  schedule: "0 8 1 * *",
}
