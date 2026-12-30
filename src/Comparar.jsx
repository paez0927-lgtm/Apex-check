import { useState } from 'react'
import Insignia from './Insignia'

async function traer(nombre, plat) {
  const r = await fetch(`/api/player?player=${encodeURIComponent(nombre.trim())}&platform=${plat}`)
  const j = await r.json()
  if (!r.ok) throw new Error(`${nombre}: ${j.error}`)
  return j
}
const COLORES = ['#ff4d57', '#4f8cff']

export default function Comparar({ d }) {
  const [jug, setJug] = useState([{ nombre: d.nombre, plat: d.plataforma }, { nombre: '', plat: d.plataforma }])
  const [res, setRes] = useState(null)
  const [msg, setMsg] = useState('')
  const [cargando, setCargando] = useState(false)
  const cambiar = (i, k, v) => { setJug(jug.map((j, n) => (n === i ? { ...j, [k]: v } : j))); setRes(null) }

  async function comparar() {
    setCargando(true); setMsg(''); setRes(null)
    try {
      // Una consulta después de la otra para respetar el límite de la API
      const uno = await traer(jug[0].nombre, jug[0].plat)
      setRes([uno, await traer(jug[1].nombre, jug[1].plat)])
      navigator.vibrate?.(60)
    } catch (e) { setMsg(e.message || 'No se pudo conectar.') }
    setCargando(false)
  }

  const filas = res ? [['Nivel', res[0].level, res[1].level], ['RP', res[0].score, res[1].score],
    ...res[0].totales.map(s => [s.nombre, s.valor, res[1].totales.find(t => t.nombre === s.nombre)?.valor])]
    .filter(f => f[1] != null && f[2] != null) : []
  const puntos = [1, 2].map(i => filas.filter(f => Number(f[i]) > Number(f[3 - i])).length)
  const ganador = puntos[0] === puntos[1] ? null : puntos[0] > puntos[1] ? 0 : 1

  return (
    <div className="pantalla space-y-4">
      <h2 className="text-2xl">Frente a frente</h2>
      {jug.map((j, i) => (
        <div key={i} className="panel" style={{ borderTopColor: COLORES[i] }}>
          <label className="block">Jugador {i + 1}<input className="campo" placeholder="Gamertag" value={j.nombre} onChange={e => cambiar(i, 'nombre', e.target.value)} /></label>
          <div className="flex gap-2 mt-2">
            {[['PC', 'PC'], ['PS4', 'PlayStation'], ['X1', 'Xbox']].map(([v, n]) =>
              <button key={v} aria-pressed={j.plat === v} onClick={() => cambiar(i, 'plat', v)} className="chip"
                style={j.plat === v ? { background: COLORES[i] } : undefined}>{n}</button>)}
          </div>
        </div>
      ))}
      <button className="btn" disabled={cargando || jug.some(j => !j.nombre.trim())} onClick={comparar}>{cargando ? 'Comparando…' : '¡A comparar!'}</button>
      <p aria-live="polite">{msg}</p>
      {res && <>
        <div className="grid grid-cols-2 gap-2 text-center">
          {res.map((r, i) => <div key={i} className={`panel ${ganador === i ? 'ganado' : ''}`}>
            <p style={{ color: COLORES[i] }}>{r.name}</p>
            <Insignia rango={r.rank} div={r.div} />
            <p className="num text-4xl">{puntos[i]}</p>
          </div>)}
        </div>
        <h2 className="text-xl text-center">{ganador === null ? 'Empate' : `Gana ${res[ganador].name}`}</h2>
        {filas.map(([n, a, b], k) => {
          const pct = (Number(a) / (Number(a) + Number(b) || 1)) * 100
          return <div key={k} className="panel">
            <div className="flex justify-between gap-2"><span className="num">{Number(a).toLocaleString('es-CO')}</span><span>{n}</span><span className="num">{Number(b).toLocaleString('es-CO')}</span></div>
            <div className="duelo"><i style={{ width: `${Number(a) + Number(b) ? pct : 50}%` }} /></div>
          </div>
        })}
      </>}
    </div>
  )
}
