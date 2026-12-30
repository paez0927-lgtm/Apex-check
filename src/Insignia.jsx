// Diseño propio: hexágono con el color del rango y una barra por cada escalón
const RANGOS = {
  Rookie: '#6b7280', Bronze: '#b8733e', Silver: '#c3cad6', Gold: '#f2c14e',
  Platinum: '#3fd0d4', Diamond: '#4f8cff', Master: '#a66bff', 'Apex Predator': '#ff4d57',
}
const ROMANOS = ['', 'I', 'II', 'III', 'IV']

export default function Insignia({ rango, div }) {
  const nivel = Object.keys(RANGOS).indexOf(rango) + 1
  const color = RANGOS[rango] || '#4b5270'
  const conDiv = nivel > 0 && nivel <= 6 && ROMANOS[div]
  const texto = nivel ? `${rango}${conDiv ? ` ${ROMANOS[div]}` : ''}` : 'Sin rango'
  return (
    <figure className="pantalla flex flex-col items-center">
      <svg viewBox="0 0 100 110" width="130" role="img" aria-label={texto}>
        <path d="M50 3 95 29v52L50 107 5 81V29Z" fill="#242b47" stroke={color} strokeWidth="6" />
        {Array.from({ length: nivel }, (_, i) =>
          <rect key={i} x="30" y={55 + nivel * 4 - 4 - i * 8} width="40" height="5" rx="2" fill={color} />)}
      </svg>
      <figcaption className="num text-xl" style={{ color }}>{texto}</figcaption>
    </figure>
  )
}
