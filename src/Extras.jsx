import { useEffect, useState } from 'react'

const vibrar = ms => navigator.vibrate?.(ms)

export function Numero({ valor, decimales = 0 }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let id; const inicio = performance.now()
    const paso = t => {
      const p = Math.min(Math.max((t - inicio) / 700, 0), 1)
      setN(Number(valor) * (1 - (1 - p) ** 3))
      if (p < 1) id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [valor])
  return n.toFixed(decimales)
}

export function Grafica({ partidas }) {
  const [sel, setSel] = useState(null)
  const ult = partidas.slice(-10)
  if (!ult.length) return null
  const max = Math.max(...ult.map(p => p.kills), 1)
  const p = ult[sel]
  return (
    <div className="panel">
      <h2>Kills en tus últimas {ult.length} partidas</h2>
      <div className="flex items-end gap-1 h-28 mt-2">
        {ult.map((x, i) => <button key={i} aria-label={`${x.kills} kills`} onClick={() => setSel(i)}
          className={`barra flex-1 ${sel === i ? 'bg-[#ffb020]' : 'bg-[#d9363e]'}`}
          style={{ height: `${Math.max((x.kills / max) * 100, 4)}%` }} />)}
      </div>
      <p className="mt-2">{p ? `${p.leyenda || 'Sin leyenda'}: ${p.kills} kills, ${p.dano} de daño` : 'Toca una barra para ver el detalle.'}</p>
    </div>
  )
}

const LOGROS = [
  ['Primer salto', 'Registra tu primera partida', p => p.length, 1],
  ['Constante', 'Registra 10 partidas', p => p.length, 10],
  ['Cazador', 'Suma 25 kills', p => p.reduce((s, x) => s + x.kills, 0), 25],
  ['Demoledor', 'Haz 1000 de daño en una partida', p => Math.max(0, ...p.map(x => x.dano)), 1000],
  ['Campeón', 'Queda en el puesto 1', p => p.filter(x => Number(x.puesto) === 1).length, 1],
  ['Versátil', 'Juega 5 leyendas distintas', p => new Set(p.map(x => x.leyenda).filter(Boolean)).size, 5],
  ['Intocable', 'Termina 3 partidas sin morir', p => p.filter(x => !x.murio).length, 3],
]

export function Logros({ partidas }) {
  return (
    <>
      <h2 className="text-2xl">Logros</h2>
      {LOGROS.map(([nombre, desc, medir, meta]) => {
        const v = Math.min(medir(partidas), meta)
        return (
          <div key={nombre} className={`panel ${v >= meta ? 'ganado' : ''}`}>
            <h2>{nombre} {v >= meta && '✓'}</h2>
            <p>{desc} ({v} de {meta})</p>
            <progress className="w-full" value={v} max={meta} />
          </div>
        )
      })}
    </>
  )
}

const RETOS = ['Haz ping a todo lo que veas', 'Aterriza en una zona caliente', 'Solo dos armas sin mira', 'Revive o recupera a un compañero', 'Sé el último en usar tu definitiva', 'Termina en el top 5', 'Haz 500 de daño o más']

export function Ruleta({ leyendas }) {
  const [clase, setClase] = useState('Todas')
  const [sale, setSale] = useState({ leyenda: '¿?', reto: 'Gira para saber con quién jugar.' })
  const [girando, setGirando] = useState(false)
  const azar = l => l[Math.floor(Math.random() * l.length)]
  function girar() {
    const lista = clase === 'Todas' ? Object.values(leyendas).flat() : leyendas[clase]
    setGirando(true); let vueltas = 0
    const id = setInterval(() => {
      setSale({ leyenda: azar(lista), reto: '' }); vibrar(10)
      if (++vueltas === 18) { clearInterval(id); setSale(s => ({ ...s, reto: azar(RETOS) })); setGirando(false); vibrar(80) }
    }, 90)
  }
  return (
    <>
      <h2 className="text-2xl">Ruleta de leyendas</h2>
      <div className="flex flex-wrap gap-2">
        {['Todas', ...Object.keys(leyendas)].map(c =>
          <button key={c} aria-pressed={clase === c} onClick={() => setClase(c)} disabled={girando}
            className={`chip ${clase === c ? 'bg-[#d9363e]' : ''}`}>{c}</button>)}
      </div>
      <div className="panel text-center py-10">
        <p className="num text-4xl text-[#ffb020]">{sale.leyenda}</p>
        <p className="mt-3" aria-live="polite">{sale.reto}</p>
      </div>
      <button className="btn" onClick={girar} disabled={girando}>{girando ? 'Girando…' : 'Girar'}</button>
    </>
  )
}
