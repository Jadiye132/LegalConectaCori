import { useState } from 'react'
import {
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
import { FichaResumen, Historial } from './Postulacion'
export function Panel({ tab = 'resumen' }: { tab?: string }) {
  const { yo } = useSesion(),
    admin = yo?.rol === 'Administrador',
    ab = yo?.rol === 'Abogado'
  const menu: [string, string, typeof Inbox][] = [
    ['resumen', 'Resumen', LayoutDashboard],
    ...((admin
      ? [
          ['postulaciones', 'Postulaciones', Inbox],
          ['usuarios', 'Usuarios', UsersRound],
          ['especialidades', 'Especialidades', BookOpen],
          ['moderacion', 'Moderar reseñas', Star],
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
          ['resenas', 'Mis reseñas', Star],
        ]) as [string, string, typeof Inbox][]),
    ['avisos', 'Notificaciones', Bell],
    ['cuenta', 'Mi cuenta', UserRound],
  ]
  const special = ['postulacion', 'favoritos', 'explorar']
  return (
    <div className="wrap workspace">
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
              className={k === tab ? 'active' : ''}
              href={'#' + (special.includes(k) ? k : 'panel/' + k)}
              key={k}
            >
              <I size={17} />
              {l}
            </a>
          ))}
        </nav>
      </aside>
      <section className="workbody">
        <div className="eyebrow">Panel de {yo?.rol.toLowerCase()}</div>
        <h1>{menu.find((x) => x[0] === tab)?.[1] || 'Resumen'}</h1>
        {tab === 'resumen' ? (
          <Resumen admin={admin} abogado={ab} />
        ) : tab === 'cuenta' ? (
          <Cuenta />
        ) : tab === 'avisos' ? (
          <Avisos />
        ) : tab === 'casos' ? (
          <ListadoCasos />
        ) : tab === 'resenas' ? (
          <MisResenas />
        ) : admin ? (
          <Gestion tab={tab} />
        ) : (
          <Empty>Sección no disponible.</Empty>
        )}
      </section>
    </div>
  )
}
function Resumen({ admin, abogado }: { admin: boolean; abogado: boolean }) {
  const s = useDatos(admin ? '/admin/resumen' : '/casos')
  return (
    <Load s={s}>
      {(d) => {
        const groups: Data[] = admin
          ? d.casos
          : Object.entries(
              (d as Data[]).reduce(
                (acc: Record<string, number>, c) => ({
                  ...acc,
                  [c.estado]: (acc[c.estado] || 0) + 1,
                }),
                {},
              ),
            ).map(([estado, cantidad]) => ({ estado, cantidad }))
        const metrics = admin
          ? [
              [d.pendientes, 'Postulaciones pendientes'],
              [d.aprobados, 'Abogados aprobados'],
              [d.clientes, 'Clientes registrados'],
            ]
          : [
              [
                d.filter((c: Data) => c.estado === 'Pendiente').length,
                abogado ? 'Nuevas solicitudes' : 'Pendientes',
              ],
              [
                d.filter((c: Data) =>
                  ['Aceptado', 'En curso'].includes(c.estado),
                ).length,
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
            <LinkBtn
              to={
                admin
                  ? 'panel/postulaciones'
                  : abogado
                    ? 'panel/casos'
                    : 'explorar'
              }
            >
              {admin
                ? 'Revisar postulaciones'
                : abogado
                  ? 'Ver solicitudes'
                  : 'Buscar abogado'}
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
                <ArrowRight size={17} />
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
  function enviar(path: string, v: unknown, metodo = 'POST') {
    void a.run(async () => {
      await api(path, metodo, v)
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
                ? ['Pendiente', 'Aceptado', 'En curso']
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
                      enviar(base + '/estado', form)
                  }}
                >
                  <Field label="Nuevo estado">
                    <select name="estado">
                      {(c.esAbogado
                        ? c.estado === 'Pendiente'
                          ? ['Aceptado', 'Rechazado']
                          : c.estado === 'Aceptado'
                            ? ['En curso']
                            : ['Finalizado']
                        : ['Cancelado']
                      ).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Respuesta al cliente (obligatoria para rechazar)">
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
                {c.mensajes.length === 0 && <p>Aún no hay mensajes.</p>}
                {c.mensajes.map((m: Data, i: number) => (
                  <blockquote key={i}>
                    <b>{m.autor}</b>
                    <p>{m.texto}</p>
                    <small>{date(m.fecha)}</small>
                  </blockquote>
                ))}
                {c.estado !== 'Finalizado' &&
                  editor('Mensaje', base + '/mensajes', 'Enviar mensaje')}
                <button className="link" onClick={() => r(rev + 1)}>
                  Actualizar conversación
                </button>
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
function Gestion({ tab }: { tab: string }) {
  const key = tab === 'moderacion' ? 'resenas' : tab,
    [rev, r] = useState(0),
    s = useDatos('/admin/' + key, rev),
    [search, ss] = useState(''),
    [estado, se] = useState(''),
    [detail, sd] = useState<Data | null>(null),
    a = useAccion()
  const exec = (path: string, v: unknown, m = 'POST') =>
    a.run(async () => {
      await api(path, m, v)
      sd(null)
      r(rev + 1)
    }, 'Cambios guardados.')
  const especial = (item?: Data) => (
    <form
      className="grid"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        void exec(
          '/admin/especialidades' + (item ? '/' + item.id : ''),
          { nombre: f.get('nombre'), activa: f.has('activa') },
          item ? 'PUT' : 'POST',
        )
      }}
    >
      <Field label="Nombre de especialidad">
        <input
          defaultValue={item?.nombre}
          name="nombre"
          required
          maxLength={80}
        />
      </Field>
      <label>
        <input
          name="activa"
          type="checkbox"
          defaultChecked={item ? item.activa : true}
        />{' '}
        Activa
      </label>
      <button disabled={a.busy}>
        {item ? 'Guardar especialidad' : 'Crear especialidad'}
      </button>
    </form>
  )
  return (
    <>
      <div className="filters">
        <Field label="Buscar">
          <input
            value={search}
            placeholder="Buscar registro…"
            onChange={(e) => ss(e.target.value)}
          />
        </Field>
        {tab === 'postulaciones' && (
          <Field label="Estado">
            <select value={estado} onChange={(e) => se(e.target.value)}>
              <option value="">Todos</option>
              {[
                'Borrador',
                'Pendiente',
                'Requiere correcciones',
                'Aprobada',
                'Rechazada',
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {tab === 'especialidades' && <div className="panel">{especial()}</div>}
      <Load s={s}>
        {(rows) => {
          const hits = rows.filter(
            (x: Data) =>
              JSON.stringify(x).toLowerCase().includes(search.toLowerCase()) &&
              (!estado || x.estado === estado),
          )
          return hits.length ? (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>{tab === 'moderacion' ? 'Reseña' : 'Nombre'}</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {hits.map((x: Data) => (
                    <tr key={x.id}>
                      <td>
                        <b>{x.nombre || x.texto}</b>
                        <small>{x.email || x.abogado}</small>
                      </td>
                      <td>
                        <Status
                          value={
                            x.estado ||
                            (tab === 'usuarios'
                              ? x.activo
                                ? 'Activa'
                                : 'Suspendida'
                              : tab === 'especialidades'
                                ? x.activa
                                  ? 'Activa'
                                  : 'Inactiva'
                                : x.oculta
                                  ? 'Oculta'
                                  : 'Reportada')
                          }
                        />
                      </td>
                      <td>
                        <button
                          className="link"
                          onClick={() =>
                            tab === 'postulaciones'
                              ? go('revision/' + x.id)
                              : sd(x)
                          }
                        >
                          {tab === 'especialidades' ? 'Editar' : 'Ver detalle'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No hay registros que coincidan.</Empty>
          )
        }}
      </Load>
      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detalle del registro"
          className="overlay"
          onKeyDown={(e) => {
            if (e.key === 'Escape') sd(null)
          }}
        >
          <article className="panel modal">
            <button className="link" autoFocus onClick={() => sd(null)}>
              Cerrar ×
            </button>
            <h2>{detail.nombre || 'Moderar reseña'}</h2>
            {tab === 'especialidades' ? (
              especial(detail)
            ) : tab === 'usuarios' ? (
              <>
                <p>
                  {detail.email} · {detail.rol} · {detail.ciudad}
                </p>
                {detail.rol !== 'Administrador' && (
                  <button
                    disabled={a.busy}
                    onClick={() => {
                      if (confirm('¿Cambiar el estado de la cuenta?'))
                        void exec(
                          '/admin/usuarios/' + detail.id,
                          { activo: !detail.activo },
                          'PUT',
                        )
                    }}
                  >
                    {detail.activo ? 'Suspender cuenta' : 'Activar cuenta'}
                  </button>
                )}
              </>
            ) : (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  void exec(
                    '/admin/resenas/' + detail.id,
                    Object.fromEntries(new FormData(e.currentTarget)),
                  )
                }}
              >
                <p>{detail.texto}</p>
                <p>
                  {detail.cliente} · {detail.puntos}/5
                </p>
                <Field label="Decisión">
                  <select name="estado">
                    <option>Ocultar</option>
                    <option>Publicar</option>
                  </select>
                </Field>
                <Field label="Motivo de moderación">
                  <input
                    name="motivo"
                    defaultValue={detail.motivo}
                    maxLength={500}
                  />
                </Field>
                <button>Guardar decisión</button>
              </form>
            )}
            {a.msg}
          </article>
        </div>
      )}
      {!detail && a.msg}
    </>
  )
}
export function Revision({ id }: { id: number }) {
  const s = useDatos('/admin/postulaciones/' + id),
    areas = useDatos('/admin/especialidades'),
    a = useAccion()
  return (
    <div className="narrow block">
      <a href="#panel/postulaciones">← Postulaciones</a>
      <Load s={s}>
        {(f) => (
          <div className="panel">
            <div className="eyebrow">Revisión administrativa</div>
            <h1>{f.nombre}</h1>
            <Status value={f.estado} />
            <FichaResumen f={f} areas={areas.data || []} />
            <Historial rows={f.revisiones} />
            {f.estado === 'Pendiente' && (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  const v = Object.fromEntries(new FormData(e.currentTarget))
                  if (confirm('¿Registrar esta decisión: ' + v.estado + '?'))
                    void a.run(async () => {
                      await api('/admin/postulaciones/' + id, 'POST', v)
                      go('panel/postulaciones')
                    }, 'Decisión registrada.')
                }}
              >
                <h2>Decisión</h2>
                <Field label="Resultado">
                  <select name="estado">
                    {['Aprobada', 'Requiere correcciones', 'Rechazada'].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      ),
                    )}
                  </select>
                </Field>
                <Field label="Observaciones o motivo">
                  <textarea name="motivo" maxLength={1000} />
                </Field>
                <button disabled={a.busy}>Registrar decisión</button>
                {a.msg}
              </form>
            )}
          </div>
        )}
      </Load>
    </div>
  )
}
