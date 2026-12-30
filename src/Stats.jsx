import { useEffect, useState } from 'react'
import Insignia from './Insignia'

export default function Stats({ nombre, plataforma, volver }) {
  const [j, setJ] = useState(null)
  const [msg, setMsg] = useState('')
  const [cargando, setCargando] = useState(false)

  async function actualizar() {
    setCargando(true); setMsg('')
    try {
      const r = await fetch(`/api/player?player=${encodeURIComponent(nombre)}&platform=${plataforma}`, { cache: 'no-store' })
      const data = await r.json()
      if (!r.ok) setMsg(data.error)
      else setJ({ ...data, hora: new Date().toLocaleTimeString('es-CO') })
    } catch { setMsg('No se pudo conectar con la API. Revisa tu internet e inténtalo de nuevo.') }
    setCargando(false)
  }
  useEffect(() => { actualizar() }, [])

  const lista = stats => stats.length
    ? <dl>{stats.map((s, i) => <div key={i} className="flex justify-between gap-4 py-2 border-b border-white/15">
        <dt>{s.nombre}</dt><dd className="num">{Number(s.valor).toLocaleString('es-CO')}</dd></div>)}</dl>
    : <p>La API no devolvió datos aquí. Equipa rastreadores en tu banner y vuelve a actualizar.</p>

  return (
    <>
      <h2 className="text-2xl">Stats en vivo de {nombre}</h2>
      <button className="btn" onClick={actualizar} disabled={cargando}>{cargando ? 'Actualizando…' : 'Actualizar'}</button>
      <p aria-live="polite">{msg}</p>
      {j && <>
        <p>Actualizado a las {j.hora}</p>
        <Insignia rango={j.rank} div={j.div} />
        <p>Nivel {j.level}. Ranked: {j.rank} {j.div || ''} {j.score != null && `(${j.score} RP)`}</p>
        <h2 className="text-xl">Totales</h2>
        {lista(j.totales)}
        {j.leyenda && <><h2 className="text-xl">Leyenda seleccionada: {j.leyenda}</h2>{lista(j.statsLeyenda)}</>}
      </>}
      <button className="underline" onClick={volver}>Volver al inicio</button>
    </>
  )
}
