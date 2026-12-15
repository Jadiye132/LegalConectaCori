import { useState, useRef, useEffect } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Search,
  MapPin,
  Scale,
  ShieldCheck,
  BriefcaseBusiness,
  UsersRound,
  Landmark,
  House,
  ScrollText,
  BookOpen,
  SlidersHorizontal,
  Heart,
  Star,
  ChevronRight,
  Gavel,
  Pause,
  Play,
} from 'lucide-react'
import {
  api,
  go,
  params,
  useDatos,
  Load,
  LinkBtn,
  Field,
  Empty,
  Stars,
  useSesion,
  useAccion,
  Upload,
  date,
  type Data,
} from './common'
const icons = [
  UsersRound,
  BriefcaseBusiness,
  Gavel,
  Scale,
  Landmark,
  House,
  ScrollText,
]
function icon(nombre: string) {
  const keys = [
    'familiar',
    'laboral',
    'penal',
    'civil',
    'comercial',
    'inmobiliario',
    'herencias',
  ]
  return icons[
    Math.max(
      0,
      keys.findIndex((k) => nombre.toLowerCase().includes(k)),
    )
  ]
}
function Foto({ id, nombre }: { id: number; nombre: string }) {
  const [error, set] = useState(false)
  return error ? (
    <div className="initial">{nombre[0]}</div>
  ) : (
    <img
      className="portrait"
      src={'/api/abogados/' + id + '/foto'}
      alt={nombre}
      onError={() => set(true)}
    />
  )
}
export function Card({ x }: { x: Data }) {
  return (
    <article className="card">
      <a href={'#perfil/' + x.id} className="cardpic">
        <Foto id={x.id} nombre={x.nombre} />
      </a>
      <div className="cardbody">
        <div className="caps">{x.areas[0] || 'Profesional'}</div>
        <h3>
          <a href={'#perfil/' + x.id}>{x.nombre}</a>
        </h3>
        <p className="muted">
          <MapPin size={15} />
          {x.ciudad} · {x.modalidad}
        </p>
        <p>
          {x.anios} años de experiencia ·{' '}
          {x.disponible ? 'Disponible' : 'Agenda cerrada'}
        </p>
        <p className="profileintro">{x.presentacion}</p>
        <Stars score={x.promedio} count={x.cantidad} />
        <a className="cardlink" href={'#perfil/' + x.id}>
          Ver perfil <ArrowUpRight size={17} />
        </a>
      </div>
    </article>
  )
}
const escenas = [
  {
    imagen: '/equipo.jpg',
    lineas: ['Encuentra a tu', 'abogado ideal'],
    accion: 'Explorar abogados',
    destino: '#explorar',
  },
  {
    imagen: '/acuerdo.jpg',
    lineas: ['Tu caso,', 'paso a paso'],
    accion: 'Abrir mis solicitudes',
    destino: '#panel/casos',
  },
  {
    imagen: '/justicia.jpg',
    lineas: ['Asesoría legal', 'en toda Bolivia'],
    accion: 'Cómo funciona',
    destino: '#funcionamiento',
  },
]
function Carrusel() {
  const [indice, mostrar] = useState(0)
  const [pausa, pausar] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [enFoco, enfocar] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const touch = useRef<number | null>(null)
  const { yo } = useSesion()
  const escena =
    indice === 1 && yo?.rol === 'Administrador'
      ? {
          ...escenas[1],
          lineas: ['Gestiona el', 'directorio'],
          accion: 'Abrir administración',
          destino: '#panel',
        }
      : escenas[indice]
  function mover(paso: number) {
    mostrar((i) => (i + paso + escenas.length) % escenas.length)
  }
  useEffect(() => {
    const elemento = video.current
    if (indice === 2 && !pausa && !enFoco) void elemento?.play().catch(() => {})
    else elemento?.pause()
    if (pausa || enFoco) return
    const timer = setTimeout(() => mover(1), 5000)
    return () => clearTimeout(timer)
  }, [indice, pausa, enFoco])
  return (
    <section
      className={'escenario' + (pausa || enFoco ? ' quieto' : '')}
      aria-label="Servicios de LegalConecta"
      aria-roledescription="carrusel"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current !== null) {
          const delta = e.changedTouches[0].clientX - touch.current
          if (Math.abs(delta) > 65) mover(delta > 0 ? -1 : 1)
          touch.current = null
        }
      }}
    >
      {escenas.map((e, i) => (
        <div
          className={'escena' + (indice === i ? ' visible' : '')}
          key={e.imagen}
          aria-hidden="true"
        >
          {i === 2 ? (
            <video
              ref={video}
              playsInline
              loop
              muted
              poster={e.imagen}
              src="/justicia-en-movimiento.mp4"
              preload="metadata"
            />
          ) : (
            <img
              src={e.imagen}
              alt=""
              fetchPriority={i === 0 ? 'high' : 'low'}
            />
          )}
        </div>
      ))}
      <div
        className="titular"
        onFocus={() => enfocar(true)}
        onBlur={() => enfocar(false)}
      >
        <h1 key={indice} aria-label={escena.lineas.join(' ') + '.'}>
          <span>{escena.lineas[0]}</span>{' '}
          <span>
            {escena.lineas[1]}
            <i>.</i>
          </span>
        </h1>
        <a href={escena.destino} className="portada-enlace">
          {escena.accion}
          <ArrowUpRight size={18} />
        </a>
      </div>
      <div className="wrap controles">
        <div>
          {escenas.map((e, i) => (
            <button
              type="button"
              key={e.imagen}
              aria-label={'Mostrar ' + e.lineas.join(' ')}
              aria-pressed={i === indice}
              onClick={() => mostrar(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <div>
          <button aria-label="Anterior" onClick={() => mover(-1)}>
            <ArrowLeft />
          </button>
          <button
            aria-label={pausa ? 'Reproducir animación' : 'Pausar animación'}
            onClick={() => pausar(!pausa)}
          >
            {pausa ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button aria-label="Siguiente" onClick={() => mover(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  )
}
function Cifra({ valor }: { valor?: number }) {
  const ref = useRef<HTMLElement>(null)
  const [actual, set] = useState<number>()
  useEffect(() => {
    if (valor === undefined || !ref.current) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(valor)
      return
    }
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const inicio = performance.now()
      function sumar(t: number) {
        const f = Math.max(0, Math.min(1, (t - inicio) / 1100))
        set(Math.round(valor! * (1 - (1 - f) ** 3)))
        if (f < 1) frame = requestAnimationFrame(sumar)
      }
      frame = requestAnimationFrame(sumar)
    })
    observer.observe(ref.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [valor])
  return <strong ref={ref}>{actual ?? '—'}</strong>
}
const ejemplos: Record<string, string> = {
  'Derecho familiar': 'Divorcio, guarda y asistencia familiar',
  'Derecho laboral': 'Contratos, despidos y finiquitos',
  'Derecho civil': 'Obligaciones y contratos entre particulares',
  'Derecho penal': 'Denuncias, defensa y asesoramiento a víctimas',
  'Derecho comercial': 'Empresas, sociedades y acuerdos',
  'Derecho inmobiliario': 'Alquileres, compraventa y propiedad',
  'Sucesiones y herencias': 'Testamentos y declaratoria de herederos',
}
export function Inicio() {
  const portada = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (
      !portada.current ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const observer = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas)
          if (e.isIntersecting) {
            e.target.classList.add('revelada')
            observer.unobserve(e.target)
          }
      },
      { rootMargin: '0px 0px 60px 0px' },
    )
    const observar = () =>
      portada.current
        ?.querySelectorAll('.specials a,.card,.steps>div,.prepara')
        .forEach((el, i) => {
          if (el.classList.contains('revelar')) return
          el.classList.add('revelar')
          el.setAttribute('style', '--retardo:' + (i % 4) * 65 + 'ms')
          observer.observe(el)
        })
    const cambios = new MutationObserver(observar)
    cambios.observe(portada.current, { childList: true, subtree: true })
    observar()
    return () => {
      observer.disconnect()
      cambios.disconnect()
    }
  }, [])
  const areas = useDatos('/especialidades'),
    ciudades = useDatos('/ciudades'),
    abogados = useDatos('/abogados')
  const [esp, se] = useState(''),
    [city, sc] = useState('')
  return (
    <div className="portada" ref={portada}>
      <Carrusel />
      <section className="areas-rojas">
        <div className="wrap block">
          <div className="cabecera-areas">
            <div>
              <div className="eyebrow">Directorio jurídico de Bolivia</div>
              <h2>Busca por especialidad</h2>
            </div>
            <form
              className="searchbar"
              onSubmit={(e) => {
                e.preventDefault()
                go(
                  'explorar?' +
                    new URLSearchParams({ especialidad: esp, ciudad: city }),
                )
              }}
            >
              <label>
                <Scale />
                <span>
                  Especialidad
                  <select value={esp} onChange={(e) => se(e.target.value)}>
                    <option value="">Todas las especialidades</option>
                    {areas.data?.map((x: Data) => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <label>
                <MapPin />
                <span>
                  Ubicación
                  <select value={city} onChange={(e) => sc(e.target.value)}>
                    <option value="">Toda Bolivia</option>
                    {ciudades.data?.map((s: string) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </span>
              </label>
              <button>
                <Search size={18} />
                Buscar
              </button>
            </form>
          </div>
          <Load s={areas}>
            {(arr) => (
              <div className="specials">
                {arr.map((x: Data) => {
                  const I = icon(x.nombre)
                  return (
                    <a key={x.id} href={'#explorar?especialidad=' + x.id}>
                      <I />
                      <span>
                        {x.nombre
                          .replace('Derecho ', '')
                          .replace(/^./, (s: string) => s.toUpperCase())}
                        <small>{ejemplos[x.nombre]}</small>
                      </span>
                      <ChevronRight size={15} />
                    </a>
                  )
                })}
                <a className="todas" href="#explorar">
                  <span>Ver todos los abogados</span>
                  <ArrowRight />
                </a>
              </div>
            )}
          </Load>
        </div>
      </section>
      <div className="directoryfacts">
        <div className="wrap">
          <div>
            <Cifra valor={abogados.data?.total} />
            <span>Profesionales</span>
          </div>
          <div>
            <Cifra valor={areas.data?.length} />
            <span>Especialidades</span>
          </div>
          <div>
            <Cifra valor={ciudades.data?.length} />
            <span>Ciudades</span>
          </div>
        </div>
      </div>
      <section className="tinted">
        <div className="wrap block">
          <div className="sectionhead">
            <div>
              <div className="eyebrow">Nuestro directorio</div>
              <h2>Abogados destacados</h2>
            </div>
            <a href="#explorar" className="textlink">
              Ver todos <ArrowRight size={16} />
            </a>
          </div>
          <Load s={abogados}>
            {(d) => (
              <div className="cards">
                {d.items.slice(0, 6).map((x: Data) => (
                  <Card key={x.id} x={x} />
                ))}
              </div>
            )}
          </Load>
        </div>
      </section>
      <section className="wrap block" id="como">
        <h2>Cómo funciona</h2>
        <div className="steps">
          {[
            [
              Search,
              'Encuentra un profesional',
              'Busca por ciudad y área de práctica.',
            ],
            [
              BookOpen,
              'Compara sus perfiles',
              'Consulta formación, experiencia y reseñas.',
            ],
            [
              ShieldCheck,
              'Solicita atención',
              'Envía tu consulta y sigue la respuesta en tu panel.',
            ],
          ].map(([I, t, p]) => {
            const Icon = I as typeof Search
            return (
              <article key={String(t)}>
                <Icon />
                <h3>{String(t)}</h3>
                <p>{String(p)}</p>
              </article>
            )
          })}
        </div>
        <section className="prepara">
          <img
            loading="lazy"
            src="/asesoria.jpg"
            alt="Revisión de documentos en una consulta"
          />
          <div>
            <div className="eyebrow">Antes de tu consulta</div>
            <h2>Prepara tu encuentro</h2>
            <details open>
              <summary>¿Qué cuento en mi solicitud?</summary>
              <p>
                Resume qué ocurrió, anota las fechas importantes e indica qué
                necesitas resolver. Añade tu ciudad y el horario en que puedes
                conversar.
              </p>
            </details>
            <details>
              <summary>¿Cuándo puedo llamar al abogado?</summary>
              <p>
                Cuando acepte tu caso, abre Mis chats. Elige el teléfono o la
                cámara y permite el acceso a tus dispositivos.
              </p>
            </details>
            <details>
              <summary>¿Cómo consulto mis pagos?</summary>
              <p>
                En el chat, abre Pagos. Allí verás las cuotas acordadas, los
                comprobantes enviados y el saldo pendiente de confirmación.
              </p>
            </details>
          </div>
        </section>
        <div className="cta">
          <div>
            <h2>¿Ejerces la abogacía?</h2>
            <p>Presenta tus credenciales para incorporarte al directorio.</p>
          </div>
          <LinkBtn to="postulacion" light>
            Postularme
          </LinkBtn>
        </div>
      </section>
    </div>
  )
}
export function Explorar({ favoritos = false }: { favoritos?: boolean }) {
  const initial = Object.fromEntries(params()),
    [f, set] = useState<Record<string, string>>(initial),
    [page, pg] = useState(1)
  const resultados = useRef<HTMLDivElement>(null)
  function cambiarPagina(p: number) {
    pg(p)
    resultados.current?.scrollIntoView({ block: 'start' })
  }
  const upd = (k: string, v: string) => {
    set({ ...f, [k]: v })
    pg(1)
  }
  const query = new URLSearchParams(
    Object.entries({
      ...f,
      pagina: String(page),
      favoritos: String(favoritos),
    }).filter(([, v]) => v !== ''),
  )
  const lista = useDatos('/abogados?' + query),
    areas = useDatos('/especialidades'),
    cities = useDatos('/ciudades')
  return (
    <div className="wrap block">
      <div className="eyebrow">Directorio jurídico</div>
      <h1>{favoritos ? 'Mis favoritos' : 'Explorar abogados'}</h1>
      <div className="filters">
        <SlidersHorizontal />
        <Field label="Nombre o asunto">
          <input
            placeholder="Ej. divorcio"
            value={f.q || ''}
            onChange={(e) => upd('q', e.target.value)}
          />
        </Field>
        <Field label="Especialidad">
          <select
            value={f.especialidad || ''}
            onChange={(e) => upd('especialidad', e.target.value)}
          >
            <option value="">Todas</option>
            {areas.data?.map((x: Data) => (
              <option key={x.id} value={x.id}>
                {x.nombre}
              </option>
            ))}
          </select>
        </Field>
        {[
          ['ciudad', 'Ciudad', cities.data || []],
          ['modalidad', 'Modalidad', ['Presencial', 'Virtual']],
          [
            'orden',
            'Ordenar por',
            [
              ['', 'Calificación'],
              ['experiencia', 'Experiencia'],
              ['nombre', 'Nombre'],
            ],
          ],
        ].map(([k, t, opts]) => (
          <Field key={String(k)} label={String(t)}>
            <select
              value={f[String(k)] || ''}
              onChange={(e) => upd(String(k), e.target.value)}
            >
              {k !== 'orden' && <option value="">Todas</option>}
              {(opts as any[]).map((o) => (
                <option
                  key={Array.isArray(o) ? o[0] : o}
                  value={Array.isArray(o) ? o[0] : o}
                >
                  {Array.isArray(o) ? o[1] : o}
                </option>
              ))}
            </select>
          </Field>
        ))}
        <label>
          <input
            type="checkbox"
            checked={f.disponible === 'true'}
            onChange={(e) => upd('disponible', e.target.checked ? 'true' : '')}
          />{' '}
          Disponible
        </label>
        <button
          className="link"
          onClick={() => {
            set({})
            pg(1)
          }}
        >
          Limpiar filtros
        </button>
      </div>
      <div ref={resultados} className="inicio-resultados" />
      <Load s={lista}>
        {(d) => (
          <>
            <p className="muted">{d.total} profesionales</p>
            {d.total ? (
              <div className="cards">
                {d.items.map((x: Data) => (
                  <Card key={x.id} x={x} />
                ))}
              </div>
            ) : (
              <Empty>
                {favoritos
                  ? 'Guarda un abogado desde su perfil para encontrarlo aquí.'
                  : 'No hay coincidencias. Prueba otra ciudad o especialidad.'}
              </Empty>
            )}
            {d.total > 6 && (
              <div className="actions">
                <button
                  disabled={page <= 1}
                  onClick={() => cambiarPagina(page - 1)}
                >
                  Anterior
                </button>
                Página {d.pagina} de {Math.ceil(d.total / 6)}
                <button
                  disabled={page * 6 >= d.total}
                  onClick={() => cambiarPagina(page + 1)}
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </Load>
    </div>
  )
}
export function Perfil({ id }: { id: number }) {
  const [rev, r] = useState(0),
    s = useDatos('/abogados/' + id, rev),
    { yo } = useSesion(),
    a = useAccion()
  return (
    <div className="wrap block">
      <a href="#explorar" className="textlink">
        ← Volver al directorio
      </a>
      <Load s={s}>
        {(x) => (
          <>
            <div className="profile">
              <Foto id={id} nombre={x.nombre} />
              <div>
                <span className="verified">
                  <ShieldCheck size={15} /> Perfil aprobado{' '}
                  {x.demo && '· Demostración'}
                </span>
                <h1>{x.nombre}</h1>
                <p>{x.areas.map((v: Data) => v.nombre).join(' · ')}</p>
                <p className="muted">
                  <MapPin size={16} />
                  {x.ciudad} · {x.modalidad} · {x.anios} años de experiencia
                </p>
                <Stars score={x.promedio} count={x.cantidad} />
                <div className="actions">
                  {(!yo || yo.rol === 'Cliente') && (
                    <button
                      disabled={!x.disponible}
                      onClick={() =>
                        go(
                          yo
                            ? 'solicitar/' + id
                            : 'login?volver=solicitar/' + id,
                        )
                      }
                    >
                      {x.disponible ? 'Solicitar atención' : 'Agenda cerrada'}
                      <ArrowRight size={16} />
                    </button>
                  )}
                  {yo?.rol === 'Cliente' && (
                    <button
                      className="outline"
                      disabled={a.busy}
                      onClick={() =>
                        a.run(async () => {
                          await api('/abogados/' + id + '/favorito', 'POST')
                          r(rev + 1)
                        })
                      }
                    >
                      <Heart
                        size={16}
                        fill={x.favorito ? 'currentColor' : 'none'}
                      />
                      {x.favorito ? 'Guardado' : 'Guardar'}
                    </button>
                  )}
                </div>
              </div>
            </div>
            {a.msg}
            <div className="twocol">
              <div className="panel">
                <h2>Sobre el profesional</h2>
                <p>{x.presentacion}</p>
                <h3>Formación académica</h3>
                {x.estudios.map((v: Data) => (
                  <p key={v.id}>
                    <b>{v.titulo}</b>
                    <br />
                    {v.universidad} · {v.pais}
                  </p>
                ))}
                <h3>Trayectoria profesional</h3>
                {x.empleos.map((v: Data) => (
                  <p key={v.id}>
                    <b>{v.cargo}</b> · {v.institucion}
                    <br />
                    {v.funciones}
                  </p>
                ))}
              </div>
              <div className="panel">
                <h2>Atención</h2>
                <p>{x.disponible ? 'Recibe nuevos casos' : 'Agenda cerrada'}</p>
                <p>{x.horarios}</p>
                <p>{x.direccion}</p>
                <h3>Idiomas</h3>
                <p>{x.idiomas}</p>
              </div>
            </div>
            <h2>Reseñas de clientes</h2>
            {!x.resenas.length && <Empty>Aún no hay reseñas publicadas.</Empty>}
            {x.resenas.map((v: Data) => (
              <article className="panel review" key={v.id}>
                <b>
                  {v.cliente} · <Star size={15} /> {v.puntos}/5
                </b>
                <small>{date(v.fecha)}</small>
                <p>{v.texto}</p>
                {v.respuesta && <blockquote>{v.respuesta}</blockquote>}
                {yo && (
                  <button
                    className="link"
                    onClick={() =>
                      a.run(async () => {
                        await api('/resenas/' + v.id + '/reportar', 'POST')
                      }, 'Reporte enviado a moderación.')
                    }
                  >
                    Reportar reseña
                  </button>
                )}
              </article>
            ))}
          </>
        )}
      </Load>
    </div>
  )
}
export function Solicitar({ id }: { id: number }) {
  const s = useDatos('/abogados/' + id),
    a = useAccion(),
    { yo } = useSesion(),
    [docs, sd] = useState<Data[]>([])
  return (
    <div className="narrow block">
      <h1>Solicitar atención</h1>
      <Load s={s}>
        {(x) => (
          <form
            className="panel grid"
            onSubmit={(e) => {
              e.preventDefault()
              const v = Object.fromEntries(new FormData(e.currentTarget))
              if (confirm('¿Enviar esta solicitud a ' + x.nombre + '?'))
                void a.run(async () => {
                  const c = await api('/casos', 'POST', {
                    ...v,
                    especialidadId: Number(v.especialidadId),
                    fichaId: id,
                    adjuntos: docs.map((d) => d.id),
                  })
                  go('caso/' + c.id)
                }, 'Solicitud enviada.')
            }}
          >
            <h3 className="full">{x.nombre}</h3>
            <Field label="Especialidad">
              <select name="especialidadId" required>
                {x.areas.map((v: Data) => (
                  <option key={v.id} value={v.id}>
                    {v.nombre}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Modalidad">
              <select name="modalidad">
                {(x.modalidad === 'Ambas'
                  ? ['Virtual', 'Presencial']
                  : [x.modalidad]
                ).map((v: string) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Asunto">
              <input name="asunto" maxLength={150} required />
            </Field>
            <Field label="Ciudad">
              <input
                name="ciudad"
                defaultValue={yo?.ciudad}
                maxLength={70}
                required
              />
            </Field>
            <Field label="Descripción del problema">
              <textarea name="descripcion" maxLength={4000} required />
            </Field>
            <Field label="Disponibilidad de contacto">
              <input name="contacto" required maxLength={200} />
            </Field>
            <div className="full">
              {docs.length < 5 && (
                <Upload tipo="Adjunto" done={(d) => sd([...docs, d])} />
              )}{' '}
              {docs.map((d) => (
                <p key={d.id}>
                  {d.nombre}{' '}
                  <button
                    type="button"
                    className="link"
                    onClick={() => sd(docs.filter((x) => x.id !== d.id))}
                  >
                    Quitar
                  </button>
                </p>
              ))}
            </div>
            {a.msg}
            <button disabled={a.busy}>Enviar solicitud</button>
          </form>
        )}
      </Load>
    </div>
  )
}
