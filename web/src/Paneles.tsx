import { Gestion } from './Gestion'
import { useEffect, useState } from 'react'
import {
  History,
  LayoutDashboard,
  UsersRound,
  Inbox,
  Heart,
  Bell,
  UserRound,
  BookOpen,
  Star,
  BriefcaseBusiness,
  Mail,
  MessageCircle,
  ArrowRight,
} from 'lucide-react'
import {
  api,
  useDatos,
  useSesion,
  useAccion,
  Load,
  Status,
  Field,
  Files,
  Empty,
  LinkBtn,
  date,
  go,
  type Data,
} from './common'
import { Bandeja, CuentaChats } from './Bandeja'
import { Tablero, Bitacora } from './Control'
export { Revision } from './Control'
export function Panel({ tab = 'resumen' }: { tab?: string }) {
  const { yo } = useSesion(),
    admin = yo?.rol === 'Administrador',
    ab = yo?.rol === 'Abogado'
  const menu: [string, string, typeof Inbox][] = [
    ['resumen', 'Resumen', LayoutDashboard],
    ...((admin
      ? [
          ['postulaciones', 'Postulaciones', Inbox],
          ['abogados', 'Abogados', BriefcaseBusiness],
          ['usuarios', 'Usuarios', UsersRound],
          ['especialidades', 'Especialidades', BookOpen],
          ['moderacion', 'Moderar reseñas', Star],
          ['actividad', 'Actividad', History],
        ]
      : [
          [
            'casos',
            ab ? 'Solicitudes y casos' : 'Mis solicitudes',
            BriefcaseBusiness,
          ],
          ...(ab
            ? [['postulacion', 'Perfil profesional', UserRound]]
            : [
                ['favoritos', 'Favoritos', Heart],
                ['explorar', 'Buscar abogado', UsersRound],
              ]),
          ['chats', 'Mis chats', MessageCircle],
          ['resenas', 'Mis reseñas', Star],
        ]) as [string, string, typeof Inbox][]),
    ['avisos', 'Notificaciones', Bell],
    ['cuenta', 'Mi cuenta', UserRound],
  ]
  const special = ['postulacion', 'favoritos', 'explorar']
  return (
    <div className={'wrap workspace' + (admin ? ' adminpanel' : '')}>
      <aside>
        <div className="eyebrow">Mi espacio</div>
        <h3>{yo?.nombre}</h3>
        <small>
          {yo?.rol}
          {yo?.demo ? ' · Demostración' : ''}
        </small>
        <nav>
          {menu.map(([k, l, I]) => (
            <a
              aria-current={k === tab ? 'page' : undefined}
              className={k === tab ? 'active' : ''}
              href={'#' + (special.includes(k) ? k : 'panel/' + k)}
              key={k}
            >
              <I size={17} />
              {l} {k === 'chats' && <CuentaChats />}
            </a>
          ))}
        </nav>
      </aside>
      <section className="workbody">
        <div className="eyebrow">Panel de {yo?.rol.toLowerCase()}</div>
        <h1>{menu.find((x) => x[0] === tab)?.[1] || 'Resumen'}</h1>
        {tab === 'resumen' ? (
          admin ? (
            <Tablero />
          ) : (
            <Resumen abogado={ab} />
          )
        ) : admin && tab === 'actividad' ? (
          <section className="ac-card">
            <Bitacora />
          </section>
        ) : tab === 'cuenta' ? (
          <Cuenta />
        ) : tab === 'avisos' ? (
          <Avisos />
        ) : tab === 'chats' && !admin ? (
          <Bandeja />
        ) : tab === 'casos' ? (
          <ListadoCasos />
        ) : tab === 'resenas' ? (
          <MisResenas />
        ) : admin ? (
          <Gestion key={tab} tab={tab} />
        ) : (
          <Empty>Sección no disponible.</Empty>
        )}
      </section>
    </div>
  )
}
function Resumen({ abogado }: { abogado: boolean }) {
  const s = useDatos('/casos')
  return (
    <Load s={s}>
      {(d) => {
        const groups: Data[] = Object.entries(
          (d as Data[]).reduce(
            (acc: Record<string, number>, c) => ({
              ...acc,
              [c.estado]: (acc[c.estado] || 0) + 1,
            }),
            {},
          ),
        ).map(([estado, cantidad]) => ({ estado, cantidad }))
        const metrics = [
          [
            d.filter((c: Data) => c.estado === 'Pendiente').length,
            abogado ? 'Nuevas solicitudes' : 'Pendientes',
          ],
          [
            d.filter((c: Data) => ['Aceptado', 'En curso'].includes(c.estado))
              .length,
            'Casos activos',
          ],
          [
            d.filter((c: Data) => c.estado === 'Finalizado').length,
            'Finalizados',
          ],
        ]
        return (
          <>
            <div className="stats">
              {metrics.map(([v, k]) => (
                <div key={k}>
                  <strong>{v}</strong>
                  <span>{k}</span>
                </div>
              ))}
            </div>
            <div className="panel">
              <h2>Solicitudes por estado</h2>
              {!groups.length ? (
                <Empty>Todavía no hay solicitudes.</Empty>
              ) : (
                groups.map((g) => (
                  <div className="chart" key={g.estado}>
                    <span>{g.estado}</span>
                    <i
                      style={{
                        width:
                          (g.cantidad /
                            Math.max(...groups.map((x) => x.cantidad))) *
                            60 +
                          '%',
                      }}
                    />
                    <b>{g.cantidad}</b>
                  </div>
                ))
              )}
            </div>
            <LinkBtn to={abogado ? 'panel/casos' : 'explorar'}>
              {abogado ? 'Ver solicitudes' : 'Buscar abogado'}
            </LinkBtn>
          </>
        )
      }}
    </Load>
  )
}
function Cuenta() {
  const { yo, actualizar } = useSesion(),
    a = useAccion()
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault()
        const v = Object.fromEntries(new FormData(e.currentTarget))
        void a.run(async () => {
          await api('/yo', 'PUT', v)
          await actualizar()
        }, 'Perfil guardado.')
      }}
    >
      <Field label="Nombre completo">
        <input
          name="nombre"
          defaultValue={yo?.nombre}
          required
          maxLength={120}
        />
      </Field>
      <Field label="Correo de acceso">
        <input value={yo?.email || ''} readOnly />
      </Field>
      <Field label="Ciudad">
        <input name="ciudad" defaultValue={yo?.ciudad} maxLength={70} />
      </Field>
      {a.msg}
      <button disabled={a.busy}>Guardar cambios</button>
    </form>
  )
}
function Avisos() {
  const [rev, r] = useState(0),
    s = useDatos('/avisos', rev),
    a = useAccion()
  return (
    <Load s={s}>
      {(rows) => (
        <>
          <button
            className="outline"
            disabled={!rows.some((x: Data) => !x.leido) || a.busy}
            onClick={() =>
              a.run(async () => {
                await api('/avisos/leidos', 'POST')
                r(rev + 1)
              })
            }
          >
            Marcar como leídas
          </button>
          {a.msg}
          {!rows.length && <Empty>No tienes notificaciones.</Empty>}
          {rows.map((x: Data) => (
            <article className="panel" key={x.id}>
              <Mail size={16} /> {x.texto}
              <small>
                {date(x.fecha)} · {x.leido ? 'Leída' : 'Nueva'}
              </small>
            </article>
          ))}
        </>
      )}
    </Load>
  )
}
function ListadoCasos() {
  const s = useDatos('/casos'),
    [estado, set] = useState('')
  return (
    <Load s={s}>
      {(rows) => (
        <>
          <Field label="Estado">
            <select value={estado} onChange={(e) => set(e.target.value)}>
              <option value="">Todos</option>
              {[...new Set<string>(rows.map((x: Data) => x.estado))].map(
                (v) => (
                  <option key={v}>{v}</option>
                ),
              )}
            </select>
          </Field>
          {!rows.filter((x: Data) => !estado || x.estado === estado).length && (
            <Empty>No hay solicitudes para este estado.</Empty>
          )}
          {rows
            .filter((x: Data) => !estado || x.estado === estado)
            .map((x: Data) => (
              <a className="listrow" href={'#caso/' + x.id} key={x.id}>
                <div>
                  <Status value={x.estado} />
                  <h3>{x.asunto}</h3>
                  <small>
                    {x.cliente} · {x.abogado} · {x.especialidad}
                  </small>
                </div>
                <span className="reviewlink">
                  {x.estado === 'Pendiente'
                    ? 'Ver solicitud'
                    : 'Ver expediente'}{' '}
                  <ArrowRight size={17} />
                </span>
              </a>
            ))}
        </>
      )}
    </Load>
  )
}
function MisResenas() {
  const s = useDatos('/mis-resenas')
  return (
    <Load s={s}>
      {(rows) =>
        rows.length ? (
          rows.map((x: Data) => (
            <a className="listrow" href={'#caso/' + x.casoId} key={x.id}>
              <div>
                <b>
                  ★ {x.puntos}/5 · {x.asunto}
                </b>
                <p>{x.texto}</p>
                <small>{x.oculta ? 'Oculta' : 'Publicada'}</small>
              </div>
              <ArrowRight size={16} />
            </a>
          ))
        ) : (
          <Empty>Las reseñas aparecerán al calificar un caso finalizado.</Empty>
        )
      }
    </Load>
  )
}
export function CasoView({ id }: { id: number }) {
  const [rev, r] = useState(0),
    s = useDatos('/casos/' + id, rev),
    a = useAccion(),
    base = '/casos/' + id
  const [rechazando, setRechazando] = useState(false)
  const esperando = s.data?.estado === 'Pendiente' && !s.data.esAbogado
  useEffect(() => {
    if (!esperando) return
    let vivo = true
    let timer: ReturnType<typeof setTimeout>
    async function consultar() {
      try {
        const caso = await api(base)
        if (!vivo) return
        if (caso.estado === 'Aceptado' || caso.estado === 'En curso')
          go('chat/' + id)
        else if (caso.estado !== 'Pendiente') r((v) => v + 1)
      } catch {
        /* La siguiente consulta reintenta mientras el expediente sigue abierto. */
      }
      if (vivo) timer = setTimeout(consultar, 3000)
    }
    timer = setTimeout(consultar, 3000)
    return () => {
      vivo = false
      clearTimeout(timer)
    }
  }, [id, base, esperando])
  function enviar(
    path: string,
    v: unknown,
    metodo = 'POST',
    abrirChat = false,
  ) {
    void a.run(async () => {
      await api(path, metodo, v)
      if (abrirChat) {
        go('chat/' + id)
        return
      }
      r(rev + 1)
    }, 'Cambios guardados.')
  }
  function editor(
    label: string,
    path: string,
    btn: string,
    metodo = 'POST',
    valor = '',
  ) {
    return (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          enviar(
            path,
            { texto: new FormData(e.currentTarget).get('texto') },
            metodo,
          )
        }}
      >
        <Field label={label}>
          <textarea
            name="texto"
            defaultValue={valor}
            required={metodo !== 'PUT'}
            maxLength={
              metodo === 'PUT'
                ? 2000
                : path.endsWith('/respuesta')
                  ? 1000
                  : 2000
            }
          />
        </Field>
        <button disabled={a.busy}>{btn}</button>
      </form>
    )
  }
  return (
    <div className="narrow block">
      <a className="textlink" href="#panel/casos">
        ← Solicitudes y casos
      </a>
      <Load s={s}>
        {(c) => (
          <>
            <div className="sectionhead">
              <div className="eyebrow">Expediente #{id}</div>
              <button className="link" onClick={() => r((v) => v + 1)}>
                Actualizar caso
              </button>
            </div>
            <h1>{c.asunto}</h1>
            <Status value={c.estado} />
            <div className="panel">
              <small>Recibida el {date(c.fecha)}</small>
              <h2>Solicitud de atención</h2>
              <p>{c.descripcion}</p>
              <dl>
                <div>
                  <dt>Cliente</dt>
                  <dd>
                    {c.cliente} · {c.correoCliente}
                  </dd>
                </div>
                <div>
                  <dt>Profesional</dt>
                  <dd>{c.abogado}</dd>
                </div>
                <div>
                  <dt>Atención</dt>
                  <dd>
                    {c.especialidad} · {c.modalidad} · {c.ciudad}
                  </dd>
                </div>
                <div>
                  <dt>Horario de contacto</dt>
                  <dd>{c.contacto}</dd>
                </div>
              </dl>
              <Files docs={c.documentos} />
              {c.esAbogado && c.estado === 'Pendiente' && (
                <div className="requestdecision">
                  <div className="actions">
                    <button
                      disabled={a.busy}
                      onClick={() =>
                        enviar(
                          base + '/estado',
                          { estado: 'Aceptado', motivo: '' },
                          'POST',
                          true,
                        )
                      }
                    >
                      Aceptar caso
                    </button>
                    <button
                      disabled={a.busy}
                      className="rejectcase"
                      aria-expanded={rechazando}
                      onClick={() => setRechazando(!rechazando)}
                    >
                      Rechazar caso
                    </button>
                  </div>
                  {rechazando && (
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault()
                        enviar(base + '/estado', {
                          estado: 'Rechazado',
                          motivo: new FormData(e.currentTarget).get('motivo'),
                        })
                      }}
                    >
                      <Field label="Motivo del rechazo">
                        <textarea
                          required
                          autoFocus
                          name="motivo"
                          maxLength={1500}
                        />
                      </Field>
                      <button disabled={a.busy}>Confirmar rechazo</button>
                    </form>
                  )}
                </div>
              )}
            </div>
            <div className="panel">
              <h2>Historial</h2>
              {c.historial.map((x: Data) => (
                <p key={x.id}>
                  <Status value={x.estado} /> {date(x.fecha)}
                  <br />
                  {x.texto}
                </p>
              ))}
              {(c.esAbogado
                ? ['Aceptado', 'En curso']
                : ['Pendiente']
              ).includes(c.estado) && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const form = Object.fromEntries(
                      new FormData(e.currentTarget),
                    )
                    if (confirm('¿Cambiar el estado a ' + form.estado + '?'))
                      enviar(
                        base + '/estado',
                        form,
                        'POST',
                        form.estado === 'Aceptado',
                      )
                  }}
                >
                  <Field label="Nuevo estado">
                    <select name="estado">
                      {(c.esAbogado
                        ? c.estado === 'Aceptado'
                          ? ['En curso']
                          : ['Finalizado']
                        : ['Cancelado']
                      ).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Comentario para el historial">
                    <textarea name="motivo" maxLength={1500} />
                  </Field>
                  <button disabled={a.busy}>Actualizar estado</button>
                </form>
              )}
            </div>
            {c.esAbogado && (
              <div className="panel">
                <h2>Observaciones privadas</h2>
                {editor(
                  'Solo visibles para ti',
                  base + '/nota',
                  'Guardar nota',
                  'PUT',
                  c.notaPrivada,
                )}
              </div>
            )}
            {['Aceptado', 'En curso', 'Finalizado'].includes(c.estado) && (
              <div className="panel">
                <h2>Conversación</h2>
                <LinkBtn to={'chat/' + id}>Abrir chat del caso</LinkBtn>
              </div>
            )}
            {c.estado === 'Finalizado' && (
              <div className="panel">
                <h2>Reseña del caso</h2>
                {c.resena ? (
                  <>
                    <b>★ {c.resena.puntos}/5</b>
                    <p>{c.resena.texto}</p>
                    {c.resena.oculta && <Status value="Oculta" />}
                    {c.resena.respuesta ? (
                      <blockquote>{c.resena.respuesta}</blockquote>
                    ) : (
                      c.esAbogado &&
                      !c.resena.oculta &&
                      editor(
                        'Respuesta pública',
                        '/resenas/' + c.resena.id + '/respuesta',
                        'Publicar respuesta',
                      )
                    )}
                  </>
                ) : c.esAbogado ? (
                  <p>El cliente aún no publicó su reseña.</p>
                ) : (
                  <form
                    className="stack"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const f = new FormData(e.currentTarget)
                      enviar(base + '/resena', {
                        puntos: Number(f.get('puntos')),
                        texto: f.get('texto'),
                      })
                    }}
                  >
                    <Field label="Puntuación">
                      <select name="puntos">
                        {[5, 4, 3, 2, 1].map((x) => (
                          <option key={x} value={x}>
                            {x} / 5
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Comentario">
                      <textarea required name="texto" maxLength={1400} />
                    </Field>
                    <button disabled={a.busy}>Publicar reseña</button>
                  </form>
                )}
              </div>
            )}
            {a.msg}
          </>
        )}
      </Load>
    </div>
  )
}
