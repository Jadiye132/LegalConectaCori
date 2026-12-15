import {
  useState,
  useEffect,
  createContext,
  useContext,
  type ReactNode,
} from 'react'
import {
  Scale,
  ArrowRight,
  LoaderCircle,
  FileText,
  CheckCircle2,
} from 'lucide-react'
export type Data = Record<string, any>
export type User = {
  id: number
  nombre: string
  email: string
  rol: string
  ciudad: string
  demo: boolean
}
export const Sesion = createContext<{
  yo: User | null
  actualizar: () => Promise<void>
  avisar: (s: string) => void
}>({ yo: null, actualizar: async () => {}, avisar: () => {} })
export const useSesion = () => useContext(Sesion)
export const go = (ruta: string) => {
  location.hash = ruta
}
export const ruta = () =>
  decodeURI(location.hash.slice(1).split('?')[0] || 'inicio')
export const params = () => new URLSearchParams(location.hash.split('?')[1])
export async function api<T = any>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const multipart = body instanceof FormData
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: {
      'X-LegalConecta': 'web',
      ...(!multipart && body !== undefined
        ? { 'Content-Type': 'application/json' }
        : {}),
    },
    body:
      body === undefined ? undefined : multipart ? body : JSON.stringify(body),
  })
  const raw = await res.text()
  let data
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    throw new Error(
      'La API no está disponible. Revisa la conexión con el servidor.',
    )
  }
  if (!res.ok)
    throw new Error(
      data?.error ||
        (
          {
            401: 'Inicia sesión para continuar.',
            403: 'Tu cuenta no tiene permiso para esta acción.',
            404: 'Registro no disponible.',
          } as Record<number, string>
        )[res.status] ||
        'No se pudo completar la operación.',
    )
  return data
}
export function useDatos<T = any>(path: string, rev = 0, intervalo = 0) {
  const [s, set] = useState<{ data?: T; error?: string; key: string }>({
    key: '',
  })
  const key = path + '|' + rev
  useEffect(() => {
    let live = true,
      ocupado = false
    const cargar = async () => {
      if (ocupado) return
      ocupado = true
      try {
        const data = await api<T>(path)
        if (live) set({ key, data })
      } catch (e) {
        if (live)
          set({
            key,
            error:
              e instanceof Error
                ? e.message
                : 'No se pudieron cargar los datos.',
          })
      } finally {
        ocupado = false
      }
    }
    void cargar()
    const timer = intervalo ? window.setInterval(cargar, intervalo) : undefined
    if (intervalo) window.addEventListener('focus', cargar)
    return () => {
      live = false
      window.clearInterval(timer)
      if (intervalo) window.removeEventListener('focus', cargar)
    }
  }, [key, path, intervalo])
  return s.key === key ? s : { key }
}
export function Load({
  s,
  children,
}: {
  s: { data?: any; error?: string }
  children: (d: any) => ReactNode
}) {
  if (s.error)
    return (
      <p className="error" role="alert">
        {s.error}
      </p>
    )
  if (s.data === undefined)
    return (
      <p className="loading">
        <LoaderCircle size={18} /> Cargando…
      </p>
    )
  return <>{children(s.data)}</>
}
export function useAccion() {
  const [error, set] = useState(''),
    [busy, b] = useState(false)
  const { avisar } = useSesion()
  async function run(fn: () => Promise<void>, ok = '') {
    if (busy) return
    b(true)
    set('')
    try {
      await fn()
      if (ok) avisar(ok)
    } catch (e) {
      set(e instanceof Error ? e.message : 'No se pudo completar la operación.')
    } finally {
      b(false)
    }
  }
  return {
    run,
    busy,
    error,
    msg: error ? (
      <p role="alert" className="error">
        {error}
      </p>
    ) : null,
  }
}
export const Brand = () => (
  <a className="brand" href="#inicio" aria-label="LegalConecta, inicio">
    <i>
      <Scale size={24} />
    </i>
    <span>
      Legal<span>Conecta</span>
    </span>
  </a>
)
export const LinkBtn = ({
  to,
  children,
  light = false,
}: {
  to: string
  children: ReactNode
  light?: boolean
}) => (
  <a href={'#' + to} className={'btn ' + (light ? 'outline' : '')}>
    {children}
    <ArrowRight size={16} />
  </a>
)
export const Field = ({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) => (
  <label className="field">
    <span>{label}</span>
    {children}
  </label>
)
export const Empty = ({ children }: { children: ReactNode }) => (
  <div className="empty">{children}</div>
)
export const Status = ({ value }: { value: string }) => (
  <span
    className={
      'status ' +
      (['Aprobada', 'Finalizado', 'Aceptado', 'En curso'].includes(value)
        ? 'green'
        : '')
    }
  >
    {value}
  </span>
)
export const Stars = ({
  score,
  count,
}: {
  score: number | null
  count: number
}) => (
  <span className="rating">
    <b>★</b> {score == null ? 'Sin calificar' : score.toFixed(1)}{' '}
    <small>
      ({count} {count === 1 ? 'reseña' : 'reseñas'})
    </small>
  </span>
)
export const date = (s: string) =>
  new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium' }).format(
    new Date(s.endsWith('Z') ? s : s.length > 10 ? s + 'Z' : s + 'T12:00:00'),
  )
export const Files = ({ docs }: { docs: Data[] }) => (
  <div className="files">
    {docs.map((d) => (
      <a
        key={d.id}
        href={'/api/documentos/' + d.id}
        target="_blank"
        rel="noreferrer"
      >
        <FileText size={16} />
        {d.tipo} · Ver archivo ↗
      </a>
    ))}
  </div>
)
export function Upload({
  tipo,
  done,
  existe,
}: {
  tipo: string
  done: (d: Data) => void
  existe?: Data
}) {
  const a = useAccion()
  return (
    <div className="upload">
      <Field
        label={
          tipo === 'Titulo'
            ? 'Título profesional'
            : tipo === 'Foto'
              ? 'Fotografía profesional'
              : tipo === 'Matricula'
                ? 'Respaldo de matrícula'
                : tipo === 'CV'
                  ? 'Currículum en PDF'
                  : tipo === 'Adicional'
                    ? 'Certificado adicional (opcional)'
                    : tipo.replace('Certificado', 'Certificado adicional ')
        }
      >
        <input
          type="file"
          disabled={a.busy}
          accept={
            tipo === 'CV'
              ? '.pdf'
              : tipo === 'Foto'
                ? '.jpg,.jpeg,.png'
                : '.pdf,.jpg,.jpeg,.png'
          }
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f)
              void a.run(async () => {
                if (f.size > 5242880)
                  throw new Error('Máximo 5 MB por archivo.')
                const fd = new FormData()
                fd.set('tipo', tipo)
                fd.set('archivo', f)
                done(await api('/documentos', 'POST', fd))
              }, 'Archivo guardado.')
          }}
        />
      </Field>
      {a.busy && <small>Guardando…</small>}
      {existe && (
        <a
          href={'/api/documentos/' + existe.id}
          target="_blank"
          rel="noreferrer"
        >
          <CheckCircle2 size={14} /> Ver archivo cargado
        </a>
      )}
      {a.msg}
    </div>
  )
}
export const preguntas = [
  '¿En qué tipos de casos tienes mayor experiencia?',
  '¿Cómo explicas un proceso a alguien sin conocimientos jurídicos?',
  '¿Cómo mantienes informado al cliente?',
  '¿Cómo manejas desacuerdos o expectativas difíciles?',
  '¿Qué caracteriza tu forma de trabajar?',
  'Describe una experiencia relevante sin revelar información confidencial.',
]
