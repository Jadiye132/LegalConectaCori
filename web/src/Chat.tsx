import { Fragment, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Paperclip,
  Mic,
  Square,
  Phone,
  Check,
  CheckCheck,
  PhoneMissed,
  Video,
  Send,
  Folder,
  FileText,
  MessageCircle,
  Wallet,
  Download,
  Search,
  X,
} from 'lucide-react'
import { api, Empty, useAccion, useSesion } from './common'
import { useLlamar } from './Llamadas'
import { iniciales, localDate, hora, useBandeja } from './Bandeja'
import { Pagos } from './Pagos'

type Archivo = { id: number; nombre: string; mime: string }
type Mensaje = {
  id: number
  autorId: number
  autor: string
  texto: string
  fecha: string
  videoLlamada: boolean | null
  segundos: number | null
  archivo: Archivo | null
}
type Sala = {
  asunto: string
  estado: string
  esAbogado: boolean
  interlocutor: string
  leidoPorOtro: number
  mensajes: Mensaje[]
}
const tipos = ['Todos', 'Imágenes', 'Videos', 'Audios', 'Archivos']
const categoria = (mime: string) =>
  ({ image: 'Imágenes', video: 'Videos', audio: 'Audios' })[
    mime.split('/')[0]
  ] || 'Archivos'
const fecha = (valor: string) =>
  new Date(
    /Z$|[+-]\d\d:\d\d$/.test(valor) ? valor : valor + 'Z',
  ).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })
function Adjunto({ f, base }: { f: Archivo; base: string }) {
  const url = '/api' + base + '/archivos/' + f.id
  return (
    <div className="sharedfile">
      {f.mime.startsWith('image/') ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={f.nombre} loading="lazy" />
        </a>
      ) : f.mime.startsWith('audio/') ? (
        <audio controls preload="metadata" src={url} />
      ) : f.mime.startsWith('video/') ? (
        <video controls playsInline preload="metadata" src={url} />
      ) : (
        <FileText size={21} />
      )}
      <a
        className="filecaption"
        href={url + '?descargar=true'}
        download={f.nombre}
      >
        <Download size={15} />
        {f.nombre}
      </a>
    </div>
  )
}
function Componer({ base, onSent }: { base: string; onSent: () => void }) {
  const [texto, setTexto] = useState(''),
    [archivos, setArchivos] = useState<File[]>([]),
    [advertencia, advertir] = useState('')
  const [grabando, setGrabando] = useState(false),
    a = useAccion(),
    pick = useRef<HTMLInputElement>(null)
  const rec = useRef<MediaRecorder | null>(null),
    mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (rec.current?.state === 'recording') rec.current.stop()
      rec.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])
  async function grabar() {
    if (rec.current?.state === 'recording') {
      rec.current.stop()
      return
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
      throw Error(
        'La grabación requiere un navegador con micrófono y localhost o HTTPS.',
      )
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (!mounted.current) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }
    try {
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(
        (m) => MediaRecorder.isTypeSupported(m),
      )
      const r = new MediaRecorder(
          stream,
          mime ? { mimeType: mime } : undefined,
        ),
        partes: Blob[] = []
      rec.current = r
      r.ondataavailable = (e) => {
        if (e.data.size) partes.push(e.data)
      }
      const timer = window.setTimeout(() => {
        if (r.state === 'recording') r.stop()
      }, 120000)
      r.onstop = () => {
        clearTimeout(timer)
        stream.getTracks().forEach((t) => t.stop())
        if (!mounted.current) return
        const tipo = r.mimeType.split(';')[0],
          ext = tipo.includes('mp4')
            ? 'm4a'
            : tipo.includes('ogg')
              ? 'ogg'
              : 'weba'
        setArchivos((prev) => [
          ...prev,
          new File(partes, 'Nota-de-voz-' + Date.now() + '.' + ext, {
            type: tipo,
          }),
        ])
        setGrabando(false)
        rec.current = null
      }
      r.start()
      setGrabando(true)
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop())
      throw e
    }
  }
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        if (a.busy || grabando || (!archivos.length && !texto.trim())) return
        void a.run(async () => {
          if (archivos.length) {
            if (archivos.some((f) => f.size > 20 * 1024 * 1024))
              throw Error('El archivo supera los 20 MB.')
            const f = new FormData()
            archivos.forEach((archivo) => f.append('archivo', archivo))
            f.append('texto', texto)
            await api(base + '/archivo', 'POST', f)
          } else
            await api(base.replace(/\/sala$/, '') + '/mensajes', 'POST', {
              texto,
            })
          setArchivos([])
          advertir('')
          setTexto('')
          onSent()
        })
      }}
    >
      {advertencia && (
        <p className="error" role="alert">
          {advertencia}
        </p>
      )}
      {archivos.length > 0 && (
        <section className="batchpreview">
          <strong role="status">
            {a.busy ? 'Enviando… ' : ''}
            {archivos.length} de 10 archivos
          </strong>
          {archivos.map((f, i) => (
            <div className="picked" key={i}>
              <Paperclip size={15} />
              <span>{f.name}</span>
              <button
                type="button"
                disabled={a.busy}
                aria-label={'Quitar ' + f.name}
                onClick={() => {
                  setArchivos(archivos.filter((_, pos) => pos !== i))
                  advertir('')
                }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </section>
      )}
      {grabando && (
        <small role="status">
          Grabando nota de voz… pulsa detener para enviarla.
        </small>
      )}
      <div className="composebar">
        <button
          className="iconbtn"
          type="button"
          title="Adjuntar archivo"
          aria-label="Adjuntar archivo"
          disabled={grabando || a.busy || archivos.length >= 10}
          onClick={() => pick.current?.click()}
        >
          <Paperclip />
        </button>
        <input
          ref={pick}
          multiple
          disabled={a.busy || grabando || archivos.length >= 10}
          type="file"
          hidden
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,audio/*,.pdf,.txt"
          onChange={(e) => {
            const nuevos = Array.from(e.target.files || [])
            if (archivos.length + nuevos.length > 10)
              advertir('Puedes enviar hasta 10 archivos por envío.')
            else if (nuevos.some((f) => !f.size || f.size > 20 * 1024 * 1024))
              advertir('Cada archivo debe tener contenido y pesar hasta 20 MB.')
            else {
              advertir('')
              setArchivos([...archivos, ...nuevos])
            }
            e.target.value = ''
          }}
        />
        <textarea
          aria-label="Mensaje"
          disabled={a.busy}
          placeholder="Escribe un mensaje…"
          rows={1}
          maxLength={2000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button
          type="button"
          className="iconbtn"
          disabled={a.busy || archivos.length >= 10}
          aria-label={grabando ? 'Detener grabación' : 'Grabar audio'}
          title={grabando ? 'Detener' : 'Grabar audio'}
          onClick={() => void a.run(grabar)}
        >
          {grabando ? <Square /> : <Mic />}
        </button>
        <button
          aria-label="Enviar mensaje"
          title="Enviar mensaje"
          disabled={a.busy || grabando || (!texto.trim() && !archivos.length)}
        >
          <Send size={18} />
        </button>
      </div>
      {a.msg}
    </form>
  )
}
export function Chat({ id }: { id: number }) {
  const base = '/casos/' + id + '/sala',
    { yo } = useSesion(),
    llamar = useLlamar()
  const [sala, setSala] = useState<Sala | null>(null),
    [mensajes, setMensajes] = useState<Mensaje[]>([]),
    [error, setError] = useState('')
  const [tab, setTab] = useState('Chat'),
    [tipo, setTipo] = useState('Todos'),
    [busca, setBusca] = useState('')
  const bandeja = useBandeja()
  const [alFinal, seguir] = useState(true)
  const visto = useRef(0)
  const ultimoId = mensajes[mensajes.length - 1]?.id ?? 0
  useEffect(() => {
    if (tab !== 'Chat' || !ultimoId || !alFinal) return
    let vivo = true
    let timer: ReturnType<typeof setTimeout>
    async function marcar() {
      if (!vivo || document.hidden || visto.current >= ultimoId) return
      try {
        await api(base + '/leido/' + ultimoId, 'POST')
        visto.current = Math.max(visto.current, ultimoId)
        bandeja.actualizar()
      } catch {
        if (vivo) timer = setTimeout(marcar, 3000)
      }
    }
    void marcar()
    document.addEventListener('visibilitychange', marcar)
    return () => {
      vivo = false
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', marcar)
    }
  }, [base, tab, ultimoId, alFinal])
  const feed = useRef<HTMLDivElement>(null),
    pegado = useRef(true),
    actualizar = useRef(() => {})
  useEffect(() => {
    let vivo = true,
      ocupado = false,
      ultimo = 0,
      timer: ReturnType<typeof setTimeout>
    async function leer() {
      if (ocupado || !vivo) return
      clearTimeout(timer)
      ocupado = true
      try {
        let lote: Sala
        do {
          lote = await api<Sala>(base + '?desde=' + ultimo)
          if (!vivo) return
          const nuevos = lote.mensajes
          setSala(lote)
          setError('')
          if (nuevos.length) {
            ultimo = nuevos[nuevos.length - 1].id
            setMensajes((v) => [...v, ...nuevos])
          }
        } while (lote.mensajes.length === 100)
      } catch (e) {
        if (vivo)
          setError(e instanceof Error ? e.message : 'Error al cargar el chat.')
      } finally {
        ocupado = false
        if (vivo) timer = setTimeout(leer, 2200)
      }
    }
    actualizar.current = () => {
      pegado.current = true
      void leer()
    }
    void leer()
    return () => {
      vivo = false
      clearTimeout(timer)
    }
  }, [base])
  function irAlFinal() {
    const lista = feed.current
    if (lista && pegado.current) lista.scrollTop = lista.scrollHeight
  }
  useEffect(irAlFinal, [mensajes, tab])
  useEffect(() => {
    if (tab === 'Chat') {
      pegado.current = true
      seguir(true)
      irAlFinal()
    }
  }, [tab])
  const archivos = mensajes.filter(
    (m) =>
      m.archivo &&
      (tipo === 'Todos' || categoria(m.archivo.mime) === tipo) &&
      (m.archivo.nombre + ' ' + m.texto + ' ' + m.autor)
        .toLocaleLowerCase()
        .includes(busca.toLocaleLowerCase()),
  )
  return (
    <div className="wrap chatpage">
      <a className="backchat" href="#panel/chats">
        <ArrowLeft size={16} /> Mis chats
      </a>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!sala ? (
        !error && <p>Cargando conversación…</p>
      ) : (
        <div className="chatcard">
          <div className="chathead">
            <span className="personmark">{iniciales(sala.interlocutor)}</span>
            <div>
              <small>
                Expediente #{id} · {sala.estado}
              </small>
              <h1>{sala.interlocutor}</h1>
              <a href={'#caso/' + id}>
                {sala.asunto} <ArrowUpRight size={14} />
              </a>
            </div>
            {sala.estado !== 'Finalizado' && (
              <div className="callactions">
                <button
                  aria-label="Llamada de voz"
                  title="Llamada de voz"
                  onClick={() => llamar(id, false, sala.interlocutor)}
                >
                  <Phone size={19} />
                </button>
                <button
                  aria-label="Videollamada"
                  title="Videollamada"
                  onClick={() => llamar(id, true, sala.interlocutor)}
                >
                  <Video size={20} />
                </button>
              </div>
            )}
          </div>
          <nav className="chattabs" aria-label="Secciones del caso">
            {[
              ['Chat', MessageCircle],
              ['Multimedia', Folder],
              ['Pagos', Wallet],
            ].map(([n, I]) => {
              const Icon = I as typeof Wallet
              return (
                <button
                  key={String(n)}
                  aria-pressed={tab === n}
                  onClick={() => setTab(String(n))}
                >
                  <Icon size={16} />
                  {String(n)}
                </button>
              )
            })}
          </nav>
          {tab === 'Chat' ? (
            <>
              <div
                className="messagefeed"
                ref={feed}
                onLoadCapture={irAlFinal}
                onLoadedMetadataCapture={irAlFinal}
                onScroll={(e) => {
                  const t = e.currentTarget
                  pegado.current =
                    t.scrollHeight - t.scrollTop - t.clientHeight < 90
                  seguir(pegado.current)
                }}
              >
                {!mensajes.length && (
                  <div className="chatempty">
                    <MessageCircle size={36} />
                    <h2>Comienza la conversación</h2>
                    <p>
                      Comparte el primer mensaje de este caso con{' '}
                      {sala.interlocutor}.
                    </p>
                  </div>
                )}
                {mensajes.map((m, i) => (
                  <Fragment key={m.id}>
                    {(i === 0 ||
                      localDate(m.fecha).toDateString() !==
                        localDate(mensajes[i - 1].fecha).toDateString()) && (
                      <time className="daymark">
                        {localDate(m.fecha).toDateString() ===
                        new Date().toDateString()
                          ? 'Hoy'
                          : localDate(m.fecha).toLocaleDateString('es-BO', {
                              dateStyle: 'medium',
                            })}
                      </time>
                    )}
                    <article
                      className={
                        'bubble ' + (m.autorId === yo?.id ? 'mine' : '')
                      }
                      key={m.id}
                    >
                      {m.archivo && <Adjunto f={m.archivo} base={base} />}
                      {m.videoLlamada != null ? (
                        <button
                          className="callentry"
                          disabled={sala.estado === 'Finalizado'}
                          onClick={() =>
                            llamar(id, !!m.videoLlamada, sala.interlocutor)
                          }
                        >
                          <span className={m.segundos == null ? 'missed' : ''}>
                            {m.segundos == null ? (
                              <PhoneMissed size={20} />
                            ) : m.videoLlamada ? (
                              <Video size={20} />
                            ) : (
                              <Phone size={20} />
                            )}
                          </span>
                          <div>
                            <strong>{m.texto}</strong>
                            <small>
                              {m.segundos != null
                                ? Math.floor(m.segundos / 60) +
                                  ':' +
                                  String(m.segundos % 60).padStart(2, '0') +
                                  ' · '
                                : ''}
                              {sala.estado === 'Finalizado'
                                ? 'Historial'
                                : 'Toca para volver a llamar'}
                            </small>
                          </div>
                        </button>
                      ) : (
                        m.texto && <p>{m.texto}</p>
                      )}
                      <small className="messagetime">
                        {hora(m.fecha)}
                        {m.autorId === yo?.id &&
                          (m.id <= sala.leidoPorOtro ? (
                            <CheckCheck
                              aria-label="Leído"
                              color="#007599"
                              size={15}
                            />
                          ) : (
                            <Check aria-label="Enviado" size={15} />
                          ))}
                      </small>
                    </article>
                  </Fragment>
                ))}
              </div>
              {!alFinal && (
                <button
                  className="jumpchat"
                  onClick={() => {
                    pegado.current = true
                    irAlFinal()
                    seguir(true)
                  }}
                >
                  Ir al último mensaje ↓
                </button>
              )}
              {sala.estado === 'Finalizado' ? (
                <p className="archivado">
                  Caso finalizado · Conversación archivada
                </p>
              ) : (
                <Componer base={base} onSent={() => actualizar.current()} />
              )}
            </>
          ) : tab === 'Multimedia' ? (
            <section className="gallery">
              <h2>Multimedia y archivos</h2>
              <label className="findfile">
                <Search size={17} />
                <input
                  aria-label="Buscar archivo"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por nombre, mensaje o persona"
                />
              </label>
              <div className="chips">
                {tipos.map((t) => (
                  <button
                    key={t}
                    aria-pressed={t === tipo}
                    onClick={() => setTipo(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {archivos.length ? (
                <div className="filegrid">
                  {archivos
                    .slice()
                    .reverse()
                    .map((m) => (
                      <article key={m.id}>
                        <Adjunto f={m.archivo!} base={base} />
                        <small>
                          {m.autor} · {fecha(m.fecha)}
                        </small>
                      </article>
                    ))}
                </div>
              ) : (
                <Empty>
                  {busca
                    ? 'Ningún archivo coincide con tu búsqueda.'
                    : 'Aún no hay archivos de este tipo.'}
                </Empty>
              )}
            </section>
          ) : (
            <Pagos
              base={base}
              abogado={sala.esAbogado}
              activo={sala.estado !== 'Finalizado'}
            />
          )}
        </div>
      )}
    </div>
  )
}
