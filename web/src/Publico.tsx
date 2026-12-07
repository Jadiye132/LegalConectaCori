import { useState } from 'react'
import {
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
        <Stars score={x.promedio} count={x.cantidad} />
        <a className="cardlink" href={'#perfil/' + x.id}>
          Ver perfil <ArrowUpRight size={17} />
        </a>
      </div>
    </article>
  )
}
export function Inicio() {
  const areas = useDatos('/especialidades'),
    ciudades = useDatos('/ciudades'),
    abogados = useDatos('/abogados')
  const [esp, se] = useState(''),
    [city, sc] = useState('')
  return (
    <>
      <section className="hero">
        <div
          className="heroart"
          role="img"
          aria-label="Escultura de la Justicia con su balanza"
        />
        <div className="wrap heroInner">
          <div className="eyebrow">
            <span />
            Directorio jurídico de Bolivia
          </div>
          <h1>
            Encuentra a tu
            <br />
            abogado <em>ideal.</em>
          </h1>
          <p>
            Compara profesionales verificados y solicita atención según tu caso,
            tu ciudad y tus necesidades.
          </p>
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
      </section>
      <section className="wrap block">
        <div className="sectionhead">
          <div>
            <div className="eyebrow">Áreas de práctica</div>
            <h2>Explora por especialidad</h2>
          </div>
          <a className="textlink" href="#explorar">
            Ver directorio <ArrowRight size={16} />
          </a>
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
                    </span>
                    <ChevronRight size={15} />
                  </a>
                )
              })}
            </div>
          )}
        </Load>
      </section>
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
                {d.items.slice(0, 3).map((x: Data) => (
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
    </>
  )
}
export function Explorar({ favoritos = false }: { favoritos?: boolean }) {
  const initial = Object.fromEntries(params()),
    [f, set] = useState<Record<string, string>>(initial),
    [page, pg] = useState(1)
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
                <button disabled={page <= 1} onClick={() => pg(page - 1)}>
                  Anterior
                </button>
                Página {d.pagina}
                <button
                  disabled={page * 6 >= d.total}
                  onClick={() => pg(page + 1)}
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
