import { useState, useEffect } from 'react'
import { preguntas } from './preguntas'
import Stats from './Stats'

const RANGOS = ['Sin rango', 'Rookie', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master', 'Apex Predator']
const LEYENDAS = { Agresivo: 'Wraith', Estratega: 'Caustic', Apoyo: 'Lifeline' }
const CONSEJOS = {
  Agresivo: 'Antes de cargar, confirma que tu equipo puede seguirte.',
  Estratega: 'Ya piensas la partida; aprovecha las ventajas y presiona.',
  Apoyo: 'Cuida tu posición antes de ayudar a otros.',
}

function calcular(respuestas, d) {
  const quiz = (respuestas.reduce((s, r) => s + r[1], 0) / (preguntas.length * 10)) * 100
  const partes = []
  const i = RANGOS.indexOf(d.rank)
  if (i > 0) partes.push((i / (RANGOS.length - 1)) * 100)
  // Topes iniciales (ajustar con pruebas): K/D 3, daño 1000, victorias 15%
  for (const [v, tope] of [[d.kd, 3], [d.dano, 1000], [d.wins, 15]])
    if (v !== '') partes.push(Math.min(Math.max(Number(v) / tope, 0), 1) * 100)
  const stats = partes.length ? partes.reduce((a, b) => a + b) / partes.length : null
  const conteo = {}
  respuestas.forEach(r => (conteo[r[2]] = (conteo[r[2]] || 0) + 1))
  const estilo = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a])[0]
  return { puntaje: Math.round(stats === null ? quiz : (quiz + stats) / 2), estilo, soloQuiz: stats === null }
}

async function compartir(nombre, r) {
  const c = document.createElement('canvas'); c.width = c.height = 1080
  const x = c.getContext('2d')
  x.fillStyle = '#1b2033'; x.fillRect(0, 0, 1080, 1080)
  x.fillStyle = '#d9363e'; x.fillRect(0, 0, 40, 1080)
  const t = (s, y, size, color = '#eef0f6') => { x.fillStyle = color; x.font = `bold ${size}px sans-serif`; x.fillText(s, 100, y, 900) }
  t('Apex Check', 140, 60); t(nombre || 'Jugador', 260, 70)
  t(String(r.puntaje), 620, 340, '#ffb020'); t('de 100', 710, 50)
  t(`Estilo: ${r.estilo}`, 850, 60); t(`Leyenda: ${LEYENDAS[r.estilo]}`, 940, 60)
  const blob = await new Promise(ok => c.toBlob(ok))
  const file = new File([blob], 'apex-check.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {})
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click()
}

const VACIO = { nombre: '', plataforma: 'PC', rank: 'Sin rango', partidas: [] }
const CLAVE = 'apex-check'
function cargar() {
  try { return { ...VACIO, ...JSON.parse(localStorage.getItem(CLAVE)) } } catch { return VACIO }
}
const LEGENDS = {
  Asalto: ['Ash', 'Ballistic', 'Bangalore', 'Fuse', 'Mad Maggie'],
  Escaramuza: ['Alter', 'Axle', 'Horizon', 'Octane', 'Pathfinder', 'Revenant', 'Wraith'],
  Reconocimiento: ['Bloodhound', 'Crypto', 'Seer', 'Sparrow', 'Valkyrie', 'Vantage'],
  Control: ['Catalyst', 'Caustic', 'Rampart', 'Wattson'],
  Apoyo: ['Conduit', 'Gibraltar', 'Lifeline', 'Loba', 'Mirage', 'Newcastle'],
}
const MODOS = { publicas: 'Públicas', ranked: 'Ranked' }
function totales(partidas) {
  const kills = partidas.reduce((s, p) => s + p.kills, 0)
  const muertes = partidas.filter(p => p.murio).length
  const kd = partidas.length ? (kills / Math.max(muertes, 1)).toFixed(2) : ''
  const dano = partidas.length ? partidas.reduce((s, p) => s + p.dano, 0) / partidas.length : ''
  return { kills, muertes, kd, dano }
}
const PARTIDA = { leyenda: '', kills: '', dano: '', puesto: '', murio: true }

export default function App() {
  const [d, setD] = useState(cargar)
  const [paso, setPaso] = useState(() => (cargar().nombre ? 'inicio' : 'datos'))
  const [p, setP] = useState(PARTIDA)
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch {} }, [d])
  const [modo, setModo] = useState('publicas')
  // Las partidas guardadas antes de separar modos cuentan como públicas
  const delModo = d.partidas.filter(x => (x.modo || 'publicas') === modo)
  const t = totales(delModo)
  const general = totales(d.partidas)
  const ultima = delModo.at(-1)
  function guardarPartida() {
    const nueva = { modo, leyenda: p.leyenda, kills: Math.max(0, Math.floor(Number(p.kills))), dano: Math.max(0, Number(p.dano)), puesto: p.puesto, murio: p.murio }
    setD(v => ({ ...v, partidas: [...v.partidas, nueva] }))
    setP(PARTIDA)
  }
  const [resp, setResp] = useState([])
  const [msg, setMsg] = useState('')
  const set = k => e => setD(v => ({ ...v, [k]: e.target.value }))

  async function buscar() {
    setMsg('Buscando…')
    try {
      const r = await fetch(`/api/player?player=${encodeURIComponent(d.nombre)}&platform=${d.plataforma}`)
      const j = await r.json()
      if (!r.ok) return setMsg(j.error)
      const rank = RANGOS.find(n => n === j.rank)
      if (rank) setD(v => ({ ...v, rank }))
      setMsg(`Encontrado: ${j.name}, nivel ${j.level}. Completa lo que falte.`)
    } catch { setMsg('No se pudo conectar. Ingresa tus datos a mano.') }
  }

  const res = paso === 'fin' ? calcular(resp, { rank: d.rank, kd: general.kd, dano: general.dano, wins: '' }) : null
  return (
    <main className="max-w-md mx-auto p-5 space-y-4">
      <h1 className="text-3xl">Apex Check</h1>
      {paso === 'datos' && <>
        <label className="block">Gamertag<input className="campo" value={d.nombre} onChange={set('nombre')} /></label>
        <label className="block">Plataforma
          <select className="campo" value={d.plataforma} onChange={set('plataforma')}>
            <option value="PC">PC</option><option value="PS4">PlayStation</option><option value="X1">Xbox</option>
          </select></label>
        <button className="btn" disabled={!d.nombre} onClick={() => setPaso('inicio')}>Guardar</button>
      </>}
      {paso === 'inicio' && <>
        <h2 className="text-2xl">{d.nombre}</h2>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(MODOS).map(([k, n]) =>
            <button key={k} aria-pressed={modo === k} onClick={() => setModo(k)}
              className={`p-3 rounded ${modo === k ? 'bg-[#d9363e] font-semibold' : 'bg-[#2a3150]'}`}>{n}</button>)}
        </div>
        {modo === 'ranked' && <>
          <label className="block">Rango<select className="campo" value={d.rank} onChange={set('rank')}>{RANGOS.map(r => <option key={r}>{r}</option>)}</select></label>
          <button className="underline" onClick={buscar}>Traer mi rango</button>
          <p aria-live="polite">{msg}</p>
        </>}
        <p className="num text-7xl text-[#ffb020]">{t.kd || '0.00'}<span className="text-xl"> K/D</span></p>
        <p>{delModo.length} partidas, {t.kills} kills, {t.muertes} muertes</p>
        <h2 className="text-xl">Última partida</h2>
        {ultima
          ? <p>{ultima.leyenda && `${ultima.leyenda}: `}{ultima.kills} kills, {ultima.dano} de daño{ultima.puesto && `, puesto ${ultima.puesto}`}{ultima.murio ? '' : ', sin morir'}</p>
          : <p>Aún no has registrado ninguna.</p>}
        <label className="block">Leyenda
          <select className="campo" value={p.leyenda} onChange={e => setP({ ...p, leyenda: e.target.value })}>
            <option value="">Elige una leyenda</option>
            {Object.entries(LEGENDS).map(([clase, lista]) =>
              <optgroup key={clase} label={clase}>{lista.map(l => <option key={l}>{l}</option>)}</optgroup>)}
          </select></label>
        <div className="grid grid-cols-3 gap-2">
          {[['kills', 'Kills'], ['dano', 'Daño'], ['puesto', 'Puesto']].map(([k, n]) =>
            <label key={k}>{n}<input className="campo" type="number" min="0" value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} /></label>)}
        </div>
        <label className="flex gap-2"><input type="checkbox" checked={p.murio} onChange={e => setP({ ...p, murio: e.target.checked })} />Morí en esta partida</label>
        <button className="btn" disabled={p.kills === '' || !p.leyenda} onClick={guardarPartida}>Registrar partida en {MODOS[modo].toLowerCase()}</button>
        {ultima && <button className="underline block" onClick={() => setD(v => ({ ...v, partidas: v.partidas.filter(x => x !== ultima) }))}>Borrar última partida</button>}
        <button className="btn" onClick={() => { setResp([]); setPaso('quiz') }}>Empezar quiz</button>
        <button className="btn" onClick={() => setPaso('stats')}>Ver stats en vivo</button>
        <button className="underline" onClick={() => setPaso('datos')}>Editar mis datos</button>
      </>}
      {paso === 'stats' && <Stats nombre={d.nombre} plataforma={d.plataforma} volver={() => setPaso('inicio')} />}
      {paso === 'quiz' && <>
        <progress className="w-full" value={resp.length} max={preguntas.length} />
        <h2 className="text-xl">{preguntas[resp.length][0]}</h2>
        {preguntas[resp.length][1].map(o =>
          <button key={resp.length + o[0]} className="opcion" onClick={() => {
            const n = [...resp, o]; setResp(n); if (n.length === preguntas.length) setPaso('fin')
          }}>{o[0]}</button>)}
      </>}
      {res && <>
        <p className="num text-8xl text-[#ffb020]">{res.puntaje}<span className="text-2xl">/100</span></p>
        <h2 className="text-2xl">Estilo {res.estilo.toLowerCase()}, prueba con {LEYENDAS[res.estilo]}</h2>
        <p>{CONSEJOS[res.estilo]}</p>
        {res.soloQuiz && <p>Este puntaje sale solo del quiz. Agrega datos para que sea más completo.</p>}
        <button className="btn" onClick={() => compartir(d.nombre, res)}>Compartir resultado</button>
        <button className="underline" onClick={() => setPaso('inicio')}>Volver al inicio</button>
      </>}
      <footer className="text-sm opacity-70 pt-6">Datos de <a className="underline" href="https://apexlegendsstatus.com">Apex Legends Status</a>. App no oficial.</footer>
    </main>
  )
}
