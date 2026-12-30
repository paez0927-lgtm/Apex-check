import { useEffect, useState } from 'react'

async function pedir(url) {
  const r = await fetch(url)
  const j = await r.json()
  if (!r.ok) throw new Error(j.error)
  return j
}
function useInfo(tipo) {
  const [e, setE] = useState({})
  const cargar = () => pedir(`/api/info?tipo=${tipo}`).then(datos => setE({ datos }))
    .catch(x => setE({ error: x.message || 'No se pudo conectar.' }))
  useEffect(() => { cargar() }, [])
  return { ...e, cargar }
}
const Aviso = ({ e }) => <p aria-live="polite">{e.error || (e.datos ? '' : 'Cargando…')}</p>

function Mapas() {
  const e = useInfo('mapas')
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => { const id = setInterval(() => setAhora(Date.now()), 1000); return () => clearInterval(id) }, [])
  return <><Aviso e={e} />{[['battle_royale', 'Públicas'], ['ranked', 'Ranked']].map(([k, n]) => {
    const m = e.datos?.[k]
    if (!m?.current) return null
    const s = Math.max(0, Math.floor(m.current.end - ahora / 1000))
    const h = Math.floor(s / 3600), min = String(Math.floor(s / 60) % 60).padStart(2, '0'), seg = String(s % 60).padStart(2, '0')
    return <div key={k} className="panel">
      <p>{n}</p><p className="num text-2xl text-[#ffb020]">{m.current.map}</p>
      <p>Cambia en {h > 0 && `${h}:`}{min}:{seg}. Sigue {m.next?.map}.</p>
    </div>
  })}<button className="btn" onClick={e.cargar}>Actualizar</button></>
}

function Predator({ d }) {
  const e = useInfo('predator')
  const [rp, setRp] = useState('')
  const corte = e.datos?.RP?.[d.plataforma]?.val
  return <><Aviso e={e} />{corte != null && <div className="panel">
    <p>RP para Predator en tu plataforma</p>
    <p className="num text-4xl text-[#ff4d57]">{Number(corte).toLocaleString('es-CO')}</p>
    <label className="block mt-3">Tus RP<input className="campo" type="number" min="0" value={rp} onChange={x => setRp(x.target.value)} /></label>
    {rp !== '' && <><progress className="w-full mt-2" value={rp} max={corte} />
      <p>{corte > rp ? `Te faltan ${(corte - rp).toLocaleString('es-CO')} RP.` : 'Superas el corte actual.'}</p></>}
  </div>}</>
}

function Servidores() {
  const e = useInfo('servidores')
  return <><Aviso e={e} />{Object.entries(e.datos || {}).map(([servicio, regiones]) =>
    <div key={servicio} className="panel"><h2>{servicio.replaceAll('_', ' ')}</h2>
      {Object.entries(regiones || {}).map(([r, v]) => v?.Status && <p key={r} className="flex justify-between">
        <span>{r}</span><span style={{ color: v.Status === 'UP' ? '#5ee08a' : '#ff4d57' }}>{v.Status === 'UP' ? 'En línea' : 'Con fallas'}</span></p>)}
    </div>)}</>
}

function Progreso({ d, setD }) {
  const grupos = {}
  d.partidas.forEach(p => p.leyenda && (grupos[p.leyenda] ||= []).push(p))
  const prom = (l, k) => l.reduce((s, p) => s + p[k], 0) / l.length
  const orden = Object.entries(grupos).sort((x, y) => prom(y[1], 'kills') - prom(x[1], 'kills'))
  const semana = d.partidas.filter(p => p.fecha > Date.now() - 7 * 864e5)
  const kd = semana.reduce((s, p) => s + p.kills, 0) / Math.max(semana.filter(p => p.murio).length, 1)
  return <>
    <div className="panel"><h2>Meta de la semana</h2>
      <label className="block">K/D que quieres lograr<input className="campo" type="number" min="0" step="0.1" value={d.meta || ''} onChange={x => setD(v => ({ ...v, meta: x.target.value }))} /></label>
      {d.meta > 0 && <><progress className="w-full mt-2" value={Math.min(kd, d.meta)} max={d.meta} />
        <p>Llevas {kd.toFixed(2)} en {semana.length} partidas de los últimos 7 días.{kd >= d.meta && ' Meta cumplida.'}</p></>}
    </div>
    <div className="panel"><h2>Tus mejores leyendas</h2>
      {orden.length ? orden.slice(0, 3).map(([n, l]) => <p key={n}>{n}: {prom(l, 'kills').toFixed(1)} kills y {Math.round(prom(l, 'dano'))} de daño en promedio ({l.length} partidas)</p>)
        : <p>Registra partidas para saber con cuál rindes más.</p>}
    </div>
  </>
}

const SECCIONES = { 'Mi progreso': Progreso, Mapas, Predator, Servidores }

export default function Mas(props) {
  const [s, setS] = useState('Mi progreso')
  const Seccion = SECCIONES[s]
  return <>
    <div className="flex flex-wrap gap-2">{Object.keys(SECCIONES).map(k =>
      <button key={k} aria-pressed={s === k} onClick={() => setS(k)} className={`chip ${s === k ? 'bg-[#d9363e]' : ''}`}>{k}</button>)}
      <button className="chip" onClick={props.abrirQuiz}>Quiz</button></div>
    <Seccion {...props} />
  </>
}
