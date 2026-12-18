// Utilidades compartidas por las funciones del contador de iPhone.

/** Fecha de hoy en Colombia como "AAAA-MM-DD" */
export function todayBogota(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(now)
}

/** Las vistas previas escriben en otro almacén para no mezclar pruebas con los datos reales */
export function storeName(deployContext: string | undefined): string {
  return deployContext === "production" ? "app-iphone" : "app-iphone-pruebas"
}

/** Días que se guardan los avisos (la política de privacidad promete máximo 12 meses) */
export const RETENTION_DAYS = 365

/** Las fechas "AAAA-MM-DD" de los últimos n días, de hoy hacia atrás */
export function lastDays(today: string, n: number): string[] {
  const base = new Date(`${today}T12:00:00Z`)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base)
    d.setUTCDate(base.getUTCDate() - i)
    return d.toISOString().slice(0, 10)
  })
}
