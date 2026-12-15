import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Video,
} from 'lucide-react'
import { api, go, useSesion } from './common'

interface Invitacion {
  id: string
  casoId: number
  entrante: boolean
  nombre: string
  video: boolean
  oferta: string | null
  respuesta: string | null
}
const Telefonia = createContext<
  (caso: number, video: boolean, nombre: string) => void
>(() => {})
export const useLlamar = () => useContext(Telefonia)
function Timbre({ entrada }: { entrada: boolean }) {
  const audio = useRef<HTMLAudioElement>(null)
  const [suena, setSuena] = useState(false)
  const [bloqueado, bloquear] = useState(false)
  function reproducir() {
    const elemento = audio.current
    if (!elemento) return
    void elemento.play().catch(() => {
      if (elemento === audio.current) bloquear(true)
    })
  }
  useEffect(() => {
    const elemento = audio.current
    reproducir()
    return () => {
      elemento?.pause()
    }
  }, [])
  return (
    <div className="ringbar">
      <audio
        ref={audio}
        src={entrada ? '/entrante.wav' : '/espera.wav'}
        loop
        onPlaying={() => {
          setSuena(true)
          bloquear(false)
        }}
        onPause={() => setSuena(false)}
      />
      <button
        type="button"
        className="ringtoggle"
        onClick={() => (suena ? audio.current?.pause() : reproducir())}
      >
        {suena ? <Volume2 size={16} /> : <VolumeX size={16} />}
        {suena ? 'Silenciar tono' : 'Activar tono'}
      </button>
      {bloqueado && (
        <small>El navegador necesita un clic para reproducir el tono.</small>
      )}
    </div>
  )
}

function Pantalla({
  stream,
  muted,
  small,
}: {
  stream: MediaStream | null
  muted?: boolean
  small?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return (
    <video
      className={small ? 'selfview' : 'otherview'}
      ref={ref}
      playsInline
      autoPlay
      muted={muted}
    />
  )
}
async function descripcion(
  pc: RTCPeerConnection,
  sdp: RTCSessionDescriptionInit,
) {
  await pc.setLocalDescription(sdp)
  if (pc.iceGatheringState !== 'complete')
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer)
        pc.removeEventListener('icegatheringstatechange', check)
        resolve()
      }
      const check = () => {
        if (
          pc.iceGatheringState === 'complete' ||
          pc.signalingState === 'closed'
        )
          done()
      }
      const timer = setTimeout(done, 6500)
      pc.addEventListener('icegatheringstatechange', check)
      check()
    })
  if (!pc.localDescription || pc.signalingState === 'closed')
    throw Error('Llamada cancelada.')
  return pc.localDescription.sdp
}

export function Llamadas({ children }: { children: ReactNode }) {
  const { yo, avisar } = useSesion()
  const peer = useRef<RTCPeerConnection | null>(null),
    local = useRef<MediaStream | null>(null)
  const actual = useRef(''),
    ocupado = useRef(false),
    version = useRef(0)
  const [inv, setInv] = useState<Invitacion | null>(null),
    [etapa, setEtapa] = useState('')
  const [nombre, setNombre] = useState(''),
    [video, setVideo] = useState(false),
    [silencio, setSilencio] = useState(false)
  const [remoto, setRemoto] = useState<MediaStream | null>(null),
    [propio, setPropio] = useState<MediaStream | null>(null)
  const activo = yo?.rol === 'Abogado' || yo?.rol === 'Cliente'
  function limpiar() {
    version.current++
    if (peer.current) {
      peer.current.onconnectionstatechange = null
      peer.current.close()
      peer.current = null
    }
    local.current?.getTracks().forEach((t) => t.stop())
    local.current = null
    actual.current = ''
    ocupado.current = false
    setPropio(null)
    setRemoto(null)
    setInv(null)
    setEtapa('')
    setSilencio(false)
  }
  function terminar(id = actual.current, rechazar = false) {
    limpiar()
    if (id)
      void api(
        '/llamadas/' + id + (rechazar ? '?rechazar=true' : ''),
        'DELETE',
      ).catch(() => avisar('El cierre se registrará al vencer la conexión.'))
  }
  useEffect(() => {
    if (!activo) return
    let fallos = 0
    let vivo = true
    let timer: ReturnType<typeof setTimeout>
    async function leer() {
      const turno = version.current
      const llamadaConsultada = actual.current
      try {
        const s = llamadaConsultada
          ? await api<Invitacion | null>(
              '/llamadas/sincronizar?activa=' + llamadaConsultada,
              'POST',
            )
          : await api<Invitacion | null>('/llamadas')
        fallos = 0
        if (!vivo || turno !== version.current) return
        if (
          llamadaConsultada &&
          llamadaConsultada === actual.current &&
          s &&
          s.id !== llamadaConsultada
        ) {
          limpiar()
          if (s.entrante && !s.respuesta) setInv(s)
          return
        }
        if (!s) {
          setInv(null)
          if (llamadaConsultada && llamadaConsultada === actual.current) {
            limpiar()
            avisar('La llamada terminó.')
          }
        } else if (
          s.id === actual.current &&
          s.respuesta &&
          peer.current?.signalingState === 'have-local-offer'
        ) {
          setEtapa('Conectando…')
          await peer.current.setRemoteDescription({
            type: 'answer',
            sdp: s.respuesta,
          })
        } else if (!ocupado.current)
          setInv(s.entrante && !s.respuesta ? s : null)
      } catch (e) {
        if (
          ++fallos >= 3 &&
          vivo &&
          actual.current &&
          turno === version.current
        ) {
          terminar()
          avisar(e instanceof Error ? e.message : 'Se perdió la conexión.')
        }
      } finally {
        if (vivo) timer = setTimeout(leer, 1500)
      }
    }
    void leer()
    const salir = () => {
      if (actual.current)
        void fetch('/api/llamadas/' + actual.current, {
          method: 'DELETE',
          headers: { 'X-LegalConecta': 'web' },
          keepalive: true,
        }).catch(() => {})
    }
    window.addEventListener('pagehide', salir)
    return () => {
      vivo = false
      clearTimeout(timer)
      window.removeEventListener('pagehide', salir)
      terminar()
    }
  }, [activo, yo?.id])
  async function conectar(
    caso: number,
    conVideo: boolean,
    otro: string,
    entrada?: Invitacion,
  ) {
    if (ocupado.current) {
      const anterior = actual.current
      if (!anterior) return
      try {
        const pendiente = await api<Invitacion | null>('/llamadas')
        if (
          pendiente ||
          (actual.current && actual.current !== anterior) ||
          (ocupado.current && !actual.current)
        )
          return
        limpiar()
      } catch {
        avisar('No se pudo comprobar el estado de la llamada anterior.')
        return
      }
    }
    ocupado.current = true
    const turno = ++version.current
    setInv(null)
    setNombre(otro)
    setVideo(conVideo)
    setEtapa('Preparando dispositivos…')
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          'Abre LegalConecta en localhost o mediante HTTPS para usar el micrófono.',
        )
      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: conVideo,
      })
      if (turno !== version.current) {
        localStream.getTracks().forEach((t) => t.stop())
        return
      }
      local.current = localStream
      setPropio(localStream)
      const ice = await api<RTCIceServer[]>('/llamadas/ice')
      if (turno !== version.current) return
      const pc = new RTCPeerConnection({ iceServers: ice })
      peer.current = pc
      pc.ontrack = (e) => setRemoto(e.streams[0])
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') setEtapa('En comunicación')
        if (pc.connectionState === 'failed') {
          terminar()
          avisar(
            'La llamada no pudo conectarse. Revisa la red o el servidor TURN.',
          )
        }
      }
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream))
      if (entrada) {
        actual.current = entrada.id
        await pc.setRemoteDescription({ type: 'offer', sdp: entrada.oferta! })
        const sdp = await descripcion(pc, await pc.createAnswer())
        await api('/llamadas/' + entrada.id + '/respuesta', 'POST', { sdp })
        if (turno === version.current) {
          setEtapa(
            pc.connectionState === 'connected'
              ? 'En comunicación'
              : 'Conectando…',
          )
          go('chat/' + caso)
        }
      } else {
        const sdp = await descripcion(pc, await pc.createOffer())
        const res = await api<{ id: string }>('/llamadas', 'POST', {
          casoId: caso,
          video: conVideo,
          sdp,
        })
        if (turno !== version.current) {
          void api('/llamadas/' + res.id, 'DELETE').catch(() => {})
          return
        }
        actual.current = res.id
        setEtapa('Llamando…')
      }
    } catch (e) {
      if (turno !== version.current) return
      terminar(entrada?.id || actual.current)
      avisar(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Permite el acceso al micrófono y, para video, a la cámara.'
          : e instanceof Error
            ? e.message
            : 'No se pudo iniciar la llamada.',
      )
    }
  }
  return (
    <Telefonia.Provider value={(c, v, n) => void conectar(c, v, n)}>
      {children}
      {(inv || etapa) && (
        <section
          className="callbox"
          role="dialog"
          aria-label="Llamada del caso"
        >
          {video && etapa && (
            <div className="callviews">
              <Pantalla stream={remoto} />
              <Pantalla stream={propio} muted small />
            </div>
          )}
          {!video && etapa && (
            <audio
              autoPlay
              ref={(n) => {
                if (n) n.srcObject = remoto
              }}
            />
          )}
          <div className="callheading">
            {(inv?.video ?? video) ? <Video /> : <Phone />}
            <div>
              <strong>{inv?.nombre || nombre}</strong>
              <small>
                {inv
                  ? inv.video
                    ? 'Videollamada entrante'
                    : 'Llamada de voz entrante'
                  : etapa}
              </small>
            </div>
          </div>
          {(inv || etapa === 'Llamando…') && (
            <Timbre key={inv?.id || 'salida'} entrada={!!inv} />
          )}
          <div className="actions">
            {inv ? (
              <button
                onClick={() =>
                  void conectar(inv.casoId, inv.video, inv.nombre, inv)
                }
              >
                <Phone size={16} /> Contestar
              </button>
            ) : (
              <button
                className="outline"
                disabled={!propio}
                onClick={() => {
                  local.current
                    ?.getAudioTracks()
                    .forEach((t) => (t.enabled = silencio))
                  setSilencio(!silencio)
                }}
              >
                {silencio ? <MicOff /> : <Mic />}
                {silencio ? 'Activar micrófono' : 'Silenciar'}
              </button>
            )}
            <button
              className="colgar"
              onClick={() => terminar(inv?.id || actual.current, !!inv)}
            >
              <PhoneOff size={17} />
              {inv ? 'Rechazar' : 'Colgar'}
            </button>
          </div>
        </section>
      )}
    </Telefonia.Provider>
  )
}
