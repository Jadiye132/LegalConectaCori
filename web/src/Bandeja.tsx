import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { PhoneCall, PhoneMissed, MessageCircle, Video, X } from 'lucide-react'
import { api, Empty, useSesion } from './common'
import { useLlamar } from './Llamadas'

interface Ultimo {
  id: number
  autorId: number
  texto: string
  fecha: string
  archivo: string | null
  videoLlamada: boolean | null
}
interface Hilo {
  id: number
  nombre: string
  asunto: string
  estado: string
  nuevos: number
  ultimo: Ultimo | null
}
const Contexto = createContext<{
  hilos: Hilo[]
  cargando: boolean
  error: string
  actualizar: () => void
}>({ hilos: [], cargando: true, error: '', actualizar: () => {} })
export const useBandeja = () => useContext(Contexto)
export const iniciales = (nombre: string) =>
  nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
export const localDate = (fecha: string) =>
  new Date(/Z$|[+-]\d\d:\d\d$/.test(fecha) ? fecha : fecha + 'Z')
export const hora = (fecha: string) =>
  localDate(fecha).toLocaleTimeString('es-BO', {
    hour: '2-digit',
    minute: '2-digit',
  })
function resumen(m: Ultimo, uid?: number) {
  if (m.videoLlamada != null) return m.texto
  return (
    (m.autorId === uid ? 'Tú · ' : '') + (m.texto || m.archivo || 'Archivo')
  )
}
function Devolver({ h, ocultar }: { h: Hilo; ocultar?: () => void }) {
  const llamar = useLlamar()
  if (h.estado === 'Finalizado' || h.ultimo?.videoLlamada == null) return null
  return (
    <button
      className="redial"
      onClick={() => {
        llamar(h.id, !!h.ultimo?.videoLlamada, h.nombre)
        ocultar?.()
      }}
    >
      {h.ultimo.videoLlamada ? <Video size={16} /> : <PhoneCall size={16} />}
      Volver a llamar
    </button>
  )
}
export function ActividadChat({ children }: { children: ReactNode }) {
  const { yo } = useSesion()
  const [hilos, set] = useState<Hilo[]>([]),
    [error, setError] = useState(''),
    [cargando, setCarga] = useState(true)
  const [aviso, notificar] = useState<Hilo | null>(null)
  const recargar = useRef(() => {})
  useEffect(() => {
    let vivo = true,
      ocupado = false,
      repetir = false,
      timer: ReturnType<typeof setTimeout>
    let anteriores: Map<number, number> | null = null
    set([])
    setCarga(true)
    setError('')
    notificar(null)
    if (!yo || yo.rol === 'Administrador') return
    async function cargar() {
      if (!vivo) return
      if (ocupado) {
        repetir = true
        return
      }
      clearTimeout(timer)
      ocupado = true
      try {
        const filas = await api<Hilo[]>('/chats')
        if (!vivo) return
        if (anteriores) {
          const nueva = filas.find(
            (h) =>
              h.ultimo &&
              h.ultimo.id > (anteriores!.get(h.id) ?? 0) &&
              (h.ultimo.videoLlamada != null || h.ultimo.autorId !== yo?.id) &&
              (location.hash.split('?')[0] !== '#chat/' + h.id ||
                document.hidden ||
                !document.querySelector('.messagefeed')),
          )
          if (nueva) notificar(nueva)
        }
        anteriores = new Map(filas.map((h) => [h.id, h.ultimo?.id ?? 0]))
        set(filas)
        setError('')
      } catch {
        if (vivo) setError('No se pudieron actualizar tus chats. Reintentando…')
      } finally {
        ocupado = false
        if (vivo) {
          setCarga(false)
          timer = setTimeout(cargar, repetir ? 0 : 2500)
          repetir = false
        }
      }
    }
    recargar.current = () => void cargar()
    void cargar()
    const cerrar = () => notificar(null)
    window.addEventListener('hashchange', cerrar)
    return () => {
      vivo = false
      clearTimeout(timer)
      window.removeEventListener('hashchange', cerrar)
    }
  }, [yo?.id, yo?.rol])
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => notificar(null), 8500)
    return () => clearTimeout(timer)
  }, [aviso])
  return (
    <Contexto.Provider
      value={{ hilos, error, cargando, actualizar: () => recargar.current() }}
    >
      {children}
      {aviso?.ultimo && (
        <section className="chatnotice" role="status">
          <a href={'#chat/' + aviso.id} onClick={() => notificar(null)}>
            <strong>{aviso.nombre}</strong>
            <span>{resumen(aviso.ultimo, yo?.id)}</span>
          </a>
          <Devolver h={aviso} ocultar={() => notificar(null)} />
          <button
            className="dismiss"
            aria-label="Cerrar notificación"
            onClick={() => notificar(null)}
          >
            <X size={16} />
          </button>
        </section>
      )}
    </Contexto.Provider>
  )
}
export function CuentaChats() {
  const { hilos } = useBandeja()
  const total = hilos.reduce((s, h) => s + h.nuevos, 0)
  return total > 0 ? (
    <span className="unread" aria-label={total + ' sin leer'}>
      {total}
    </span>
  ) : null
}
export function Bandeja() {
  const { yo } = useSesion()
  const { hilos, error, cargando } = useBandeja()
  if (cargando) return <p>Cargando conversaciones…</p>
  if (error && !hilos.length) return <p className="error">{error}</p>
  if (!hilos.length)
    return (
      <Empty>
        Tu chat aparecerá aquí cuando el abogado acepte la solicitud.
      </Empty>
    )
  return (
    <div className="conversaciones">
      {hilos.map((h) => (
        <article className="inboxitem" key={h.id}>
          <a href={'#chat/' + h.id}>
            <span className="personmark">{iniciales(h.nombre)}</span>
            <div className="rowtext">
              <strong>{h.nombre}</strong>
              <small>{h.asunto}</small>
              <p>
                {h.ultimo?.videoLlamada != null ? (
                  h.ultimo.texto.includes('perdida') ? (
                    <PhoneMissed size={15} />
                  ) : (
                    <PhoneCall size={15} />
                  )
                ) : (
                  <MessageCircle size={15} />
                )}
                {h.ultimo ? resumen(h.ultimo, yo?.id) : 'Iniciar conversación'}
              </p>
            </div>
            <div className="rowmeta">
              {h.ultimo && <time>{hora(h.ultimo.fecha)}</time>}
              {h.nuevos > 0 && <span className="unread">{h.nuevos}</span>}
            </div>
          </a>
          <Devolver h={h} />
        </article>
      ))}
    </div>
  )
}
