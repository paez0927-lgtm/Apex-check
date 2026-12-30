export default async function handler(req, res) {
  const { player, platform = 'PC' } = req.query
  const key = process.env.APEX_API_KEY
  if (!player) return res.status(400).json({ error: 'Escribe tu usuario.' })
  if (!['PC', 'PS4', 'X1'].includes(platform)) return res.status(400).json({ error: 'Plataforma no válida.' })
  if (!key) return res.status(503).json({ error: 'Aún no hay clave. Ingresa tus datos a mano.' })
  try {
    const url = `https://api.apexlegendsstatus.com/bridge?player=${encodeURIComponent(player)}&platform=${platform}`
    const r = await fetch(url, { headers: { Authorization: key } })
    const data = await r.json()
    if (!r.ok || !data.global) return res.status(404).json({ error: 'No pudimos traer tus datos. Ingrésalos a mano.' })
    const { name, level, rank } = data.global
    // La API usa -1 cuando no tiene el dato
    const limpiar = lista => lista.filter(s => s && s.value !== undefined && Number(s.value) >= 0)
      .map(s => ({ nombre: s.name, valor: s.value }))
    const sel = data.legends?.selected
    // Victorias y K/D solo vienen si el jugador tiene esos rastreadores
    const total = data.total || {}
    const num = v => (Number(v) >= 0 && v !== null && v !== '' ? Number(v) : null)
    const victorias = Object.entries(total).filter(([k]) => /(^|_)wins?($|_)/i.test(k))
      .map(([, s]) => num(s?.value)).filter(v => v !== null)
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json({
      name, level, rank: rank?.rankName, div: rank?.rankDiv, score: rank?.rankScore,
      totales: limpiar(Object.values(data.total || {})),
      wins: victorias.length ? Math.max(...victorias) : null,
      kd: num(total.kd?.value),
      leyenda: sel?.LegendName,
      statsLeyenda: limpiar(Object.values(sel?.data || {})),
    })
  } catch {
    res.status(502).json({ error: 'La API no respondió. Ingresa tus datos a mano.' })
  }
}
