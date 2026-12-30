const RUTAS = { mapas: 'maprotation?version=2', predator: 'predator', servidores: 'servers' }

export default async function handler(req, res) {
  const ruta = RUTAS[req.query.tipo]
  const key = process.env.APEX_API_KEY
  if (!ruta) return res.status(400).json({ error: 'Consulta no válida.' })
  if (!key) return res.status(503).json({ error: 'Aún no hay clave.' })
  try {
    const r = await fetch(`https://api.apexlegendsstatus.com/${ruta}`, { headers: { Authorization: key } })
    if (!r.ok) throw new Error()
    res.setHeader('Cache-Control', 's-maxage=60')
    res.status(200).json(await r.json())
  } catch {
    res.status(502).json({ error: 'La API no respondió. Inténtalo en un minuto.' })
  }
}
