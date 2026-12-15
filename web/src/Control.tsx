import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Clock3,
  FileText,
  History,
  LockKeyhole,
  ShieldCheck,
  Inbox,
  UsersRound,
  BriefcaseBusiness,
  MessageSquareWarning,
  Undo2,
  X,
  ArrowUpRight,
  Search,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Mail,
  Phone,
  GraduationCap,
  ClipboardCheck,
  ExternalLink,
} from 'lucide-react'
import {
  api,
  go,
  Load,
  Field,
  Empty,
  useAccion,
  useDatos,
  preguntas,
  type Data,
} from './common'
import { Historial } from './Postulacion'

const cuando = (s: string) =>
  new Date(s.endsWith('Z') ? s : s + 'Z').toLocaleString('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
const tono = (t: string) =>
  ['Aprobada', 'Desbloqueo', 'Activa'].includes(t)
    ? 'verde'
    : ['Rechazada', 'Bloqueo', 'Bloqueada'].includes(t)
      ? 'rojo'
      : 'ambar'
const iniciales = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
export function Chip({ valor }: { valor: string }) {
  return <span className={'ac-chip ' + tono(valor)}>{valor}</span>
}

export function Bitacora({
  usuario,
  breve = false,
}: {
  usuario?: number
  breve?: boolean
}) {
  const [q, buscar] = useState(''),
    [modulo, cambiar] = useState(usuario ? 'Usuarios' : ''),
    [pagina, ir] = useState(1)
  const s = useDatos(
    '/admin/actividad?' +
      new URLSearchParams({
        modulo,
        q,
        pagina: String(pagina),
        ...(usuario ? { registro: String(usuario) } : {}),
      }),
  )
  return (
    <div className="ac-bit">
      {!usuario && !breve && (
        <div className="gfiltros">
          <label>
            <Search size={17} />
            <input
              aria-label="Buscar en actividad"
              placeholder="Buscar persona, acción o motivo"
              value={q}
              maxLength={120}
              type="search"
              onChange={(e) => {
                buscar(e.target.value)
                ir(1)
              }}
            />
          </label>
          <select
            aria-label="Módulo"
            value={modulo}
            onChange={(e) => {
              cambiar(e.target.value)
              ir(1)
            }}
          >
            <option value="">Todos los módulos</option>
            {[
              'Usuarios',
              'Abogados',
              'Especialidades',
              'Postulaciones',
              'Reseñas',
            ].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </div>
      )}
      <Load s={s}>
        {(d) =>
          !d.total ? (
            <div className="ac-vacio">
              <History size={25} />
              <strong>
                {q || (modulo && !usuario)
                  ? 'Sin coincidencias'
                  : 'Sin movimientos registrados'}
              </strong>
              <small>
                {usuario
                  ? 'Aquí aparecerán los cambios de esta cuenta.'
                  : 'Cada nueva decisión mostrará su fecha y responsable.'}
              </small>
            </div>
          ) : (
            <>
              {d.items.slice(0, breve ? 4 : 12).map((v: Data) => (
                <div className="ac-log" key={v.id}>
                  <span className={'ac-sign ' + tono(v.accion)}>
                    {v.accion === 'Bloqueo' ? (
                      <LockKeyhole size={16} />
                    ) : (
                      <ClipboardCheck size={16} />
                    )}
                  </span>
                  <div>
                    <b>{v.accion}</b>
                    {!usuario && <> · {v.referencia}</>}
                    <small>
                      {v.responsable} · {cuando(v.fecha)}
                    </small>
                    {!breve && (
                      <>
                        <small>
                          {v.modulo} · #{v.registroId}
                        </small>
                        {v.motivo && <p>{v.motivo}</p>}
                      </>
                    )}
                  </div>
                </div>
              ))}
              {!breve && d.total > 12 && (
                <div className="gpie">
                  <small>
                    {pagina} de {Math.ceil(d.total / 12)}
                  </small>
                  <button
                    type="button"
                    aria-label="Actividad anterior"
                    disabled={pagina < 2}
                    onClick={() => ir(pagina - 1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Actividad siguiente"
                    disabled={pagina * 12 >= d.total}
                    onClick={() => ir(pagina + 1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )
        }
      </Load>
    </div>
  )
}
export function Tablero() {
  const s = useDatos('/admin/resumen', 0, 9000)
  const enlaces: [string, string, string, typeof Inbox][] = [
    ['pendientes', 'Por revisar', 'postulaciones?estado=Pendiente', Inbox],
    ['aprobados', 'Abogados', 'abogados', BriefcaseBusiness],
    ['clientes', 'Clientes', 'usuarios?rol=Cliente', UsersRound],
    ['bloqueadas', 'Bloqueos', 'usuarios?estado=Bloqueado', LockKeyhole],
  ]
  return (
    <Load s={s}>
      {(d) => {
        const total = d.casos.reduce((a: number, x: Data) => a + x.cantidad, 0)
        return (
          <div className="ac-tablero">
            <div className="ac-kpis">
              {enlaces.map(([k, l, r, I]) => (
                <a key={k} href={'#panel/' + r}>
                  <span>
                    <I size={19} />
                    {l}
                    <ArrowUpRight size={16} />
                  </span>
                  <strong>{d[k]}</strong>
                </a>
              ))}
            </div>
            <div className="ac-cols">
              <div className="ac-pila">
                <section className="ac-card">
                  <div className="ac-head">
                    <h2>Postulaciones pendientes</h2>
                    <a href="#panel/postulaciones">
                      Ver todas <ArrowRight size={14} />
                    </a>
                  </div>
                  {d.enEspera.length === 0 ? (
                    <div className="ac-vacio">
                      <ShieldCheck />
                      Sin postulaciones pendientes
                    </div>
                  ) : (
                    d.enEspera.map((x: Data) => (
                      <div key={x.id} className="ac-pend">
                        <span className="ac-avatar">{iniciales(x.nombre)}</span>
                        <div>
                          <strong>{x.nombre}</strong>
                          <small>
                            {x.ciudad} · {x.matricula}
                          </small>
                          <small>{cuando(x.actualizada)}</small>
                        </div>
                        <a href={'#revision/' + x.id}>
                          Revisar <ArrowRight size={15} />
                        </a>
                      </div>
                    ))
                  )}
                </section>
                <section className="ac-card">
                  <div className="ac-head">
                    <h2>Estado de los casos</h2>
                    <small>{total} en total</small>
                  </div>
                  {d.casos.map((x: Data) => (
                    <div className="ac-bar" key={x.estado}>
                      <span>{x.estado}</span>
                      <div>
                        <i
                          style={{ width: (x.cantidad * 100) / total + '%' }}
                        />
                      </div>
                      <b>{x.cantidad}</b>
                    </div>
                  ))}
                  {!total && <Empty>Sin casos registrados.</Empty>}
                </section>
              </div>
              <div className="ac-pila">
                <a className="ac-report" href="#panel/moderacion">
                  <MessageSquareWarning />
                  <span>
                    Reseñas reportadas <b>{d.reportes}</b>
                  </span>
                  <ArrowRight size={17} />
                </a>
                <section className="ac-card">
                  <div className="ac-head">
                    <h2>Actividad reciente</h2>
                    <a href="#panel/actividad">
                      Historial <History size={14} />
                    </a>
                  </div>
                  <Bitacora breve />
                </section>
              </div>
            </div>
          </div>
        )
      }}
    </Load>
  )
}

const decisiones = [
  {
    estado: 'Aprobada',
    texto: 'Aceptar postulación',
    descripcion: 'Se publicará el perfil y se habilitará el acceso de abogado.',
    icono: Check,
    clase: 'aceptar',
  },
  {
    estado: 'Requiere correcciones',
    texto: 'Solicitar correcciones',
    descripcion: 'Indica qué debe corregir antes de reenviar su ficha.',
    icono: Undo2,
    clase: 'corregir',
  },
  {
    estado: 'Rechazada',
    texto: 'Rechazar postulación',
    descripcion: 'La ficha quedará rechazada. Explica el motivo al postulante.',
    icono: X,
    clase: 'rechazar',
  },
]
function Confirmar({
  f,
  op,
  cerrar,
}: {
  f: Data
  op: (typeof decisiones)[number]
  cerrar: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    a = useAccion(),
    [nota, poner] = useState('')
  const obligatoria = op.estado !== 'Aprobada'
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="geditor ac-confirm"
      ref={dialog}
      aria-labelledby="confirmar-decision"
      onCancel={(e) => {
        e.preventDefault()
        if (!a.busy) cerrar()
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (obligatoria && !nota.trim()) return
          void a.run(async () => {
            await api('/admin/postulaciones/' + f.id, 'POST', {
              estado: op.estado,
              motivo: nota.trim(),
              version: f.actualizada,
            })
            go('panel/postulaciones')
          }, 'Decisión guardada y notificada.')
        }}
      >
        <div className="ghead">
          <div className="eyebrow">Expediente #{f.id}</div>
          <button
            className="gclose"
            type="button"
            aria-label="Cerrar"
            disabled={a.busy}
            onClick={cerrar}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="confirmar-decision">{op.texto}</h2>
        <strong>{f.nombre}</strong>
        <p>{op.descripcion}</p>
        <Field
          label={
            obligatoria
              ? 'Motivo para el postulante'
              : 'Mensaje al postulante (opcional)'
          }
        >
          <textarea
            required={obligatoria}
            maxLength={1000}
            rows={4}
            value={nota}
            onChange={(e) => poner(e.target.value)}
            placeholder={
              obligatoria
                ? 'Describe el motivo de tu decisión…'
                : 'Escribe una observación…'
            }
          />
        </Field>
        <small>
          Se enviará una notificación y se guardará tu decisión en el historial.
          · {nota.length}/1000
        </small>
        {a.msg}
        <div className="gfin">
          <button
            type="button"
            className="gclose"
            disabled={a.busy}
            onClick={cerrar}
          >
            Cancelar
          </button>
          <button
            className={op.clase}
            type="submit"
            disabled={a.busy || (obligatoria && !nota.trim())}
          >
            {a.busy ? 'Guardando…' : 'Confirmar decisión'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
export function Revision({ id }: { id: number }) {
  const s = useDatos('/admin/postulaciones/' + id),
    areas = useDatos('/admin/especialidades')
  const [op, elegir] = useState<(typeof decisiones)[number] | null>(null)
  const [tab, ver] = useState(0)
  return (
    <div className="wrap ac-exp">
      <a href="#panel/postulaciones" className="ac-back">
        <ArrowLeft size={16} /> Volver a postulaciones
      </a>
      <Load s={s}>
        {(f) => {
          const foto = f.documentos.find((d: Data) => d.tipo === 'Foto')
          const docs = f.documentos.filter((d: Data) => d.tipo !== 'Foto')
          const nombres = f.areas
            .map(
              (n: number) => areas.data?.find((x: Data) => x.id === n)?.nombre,
            )
            .filter(Boolean)
            .join(' · ')
          return (
            <>
              <div className="ac-banner">
                {foto ? (
                  <img alt={f.nombre} src={'/api/documentos/' + foto.id} />
                ) : (
                  <span className="ac-avatar">{iniciales(f.nombre)}</span>
                )}
                <div>
                  <div className="eyebrow">
                    Expediente #{String(id).padStart(4, '0')}
                  </div>
                  <h1>{f.nombre}</h1>
                  <div>{nombres || 'Sin especialidad asignada'}</div>
                  <div className="ac-contact">
                    <span>
                      <MapPin />
                      {f.ciudad || 'Sin ciudad'}
                    </span>
                    <span>
                      <Mail />
                      {f.email}
                    </span>
                    <span>
                      <Phone />
                      {f.telefono || 'Sin teléfono'}
                    </span>
                  </div>
                </div>
                <div>
                  <Chip valor={f.estado} />
                  <small>{cuando(f.actualizada)}</small>
                </div>
              </div>
              <div className="ac-expcols">
                <section className="ac-card">
                  <nav id="secciones" className="ac-tabs">
                    {[
                      'Perfil',
                      'Trayectoria',
                      'Entrevista',
                      'Documentos (' + f.documentos.length + ')',
                      'Historial',
                    ].map((t, i) => (
                      <button
                        key={t}
                        aria-pressed={tab === i}
                        onClick={() => ver(i)}
                      >
                        {t}
                      </button>
                    ))}
                  </nav>
                  {tab === 0 ? (
                    <>
                      <h2>Perfil profesional</h2>
                      <p>{f.presentacion || 'Presentación pendiente.'}</p>
                      <dl className="ac-grid">
                        {[
                          ['Matrícula', f.matricula],
                          ['Entidad emisora', f.entidad],
                          ['Experiencia', f.anios + ' años'],
                          ['Idiomas', f.idiomas],
                          ['Dirección', f.direccion],
                          ['Departamento', f.departamento],
                          ['Modalidad', f.modalidad],
                          ['Horario', f.horarios],
                          [
                            'Disponibilidad',
                            f.disponible ? 'Recibe casos' : 'Agenda cerrada',
                          ],
                          [
                            'Declaración y condiciones',
                            f.veracidad && f.condiciones
                              ? 'Aceptadas'
                              : 'Pendientes',
                          ],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v || 'Sin registrar'}</dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  ) : tab === 1 ? (
                    <>
                      <h2>Formación académica</h2>
                      {f.estudios.map((x: Data, i: number) => (
                        <div className="ac-log" key={i}>
                          <GraduationCap />
                          <div>
                            <b>{x.titulo}</b>
                            <p>
                              {x.universidad} · {x.pais}
                            </p>
                            <small>
                              {x.inicio} — {x.fin}
                            </small>
                            {x.respaldoId && (
                              <a
                                target="_blank"
                                rel="noreferrer"
                                href={'/api/documentos/' + x.respaldoId}
                              >
                                Ver respaldo ↗
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                      {!f.estudios.length && <p>Sin estudios registrados.</p>}
                      <h2>Experiencia laboral</h2>
                      {f.empleos.map((x: Data, i: number) => (
                        <div className="ac-log" key={i}>
                          <BriefcaseBusiness />
                          <div>
                            <b>
                              {x.cargo} · {x.institucion}
                            </b>
                            <p>
                              {x.funciones} · {x.areas}
                            </p>
                            <small>
                              {x.inicio} —{' '}
                              {x.actualmente ? 'Actualidad' : x.fin}
                            </small>
                          </div>
                        </div>
                      ))}
                      {!f.empleos.length && <p>Sin empleos registrados.</p>}
                    </>
                  ) : tab === 2 ? (
                    <>
                      <h2>Entrevista</h2>
                      {preguntas.map((t, i) => (
                        <div className="ac-log" key={i}>
                          <b>{i + 1}</b>
                          <div>
                            <b>{t}</b>
                            <p>{f.respuestas[i] || 'Sin respuesta'}</p>
                          </div>
                        </div>
                      ))}
                    </>
                  ) : tab === 3 ? (
                    <>
                      <h2>Documentos de respaldo</h2>
                      {[...docs, ...(foto ? [foto] : [])].map((d: Data) => (
                        <a
                          className="ac-doc"
                          key={d.id}
                          target="_blank"
                          rel="noreferrer"
                          href={'/api/documentos/' + d.id}
                        >
                          <FileText />
                          <span>
                            <b>{d.tipo}</b>
                            <small>{d.nombre}</small>
                          </span>
                          <ExternalLink size={17} />
                        </a>
                      ))}
                      {!f.documentos.length && (
                        <p>Aún no se adjuntaron documentos.</p>
                      )}
                    </>
                  ) : f.revisiones.length ? (
                    <Historial rows={f.revisiones} />
                  ) : (
                    <Empty>
                      Esta ficha aún no tiene decisiones registradas.
                    </Empty>
                  )}
                </section>
                <div className="ac-side">
                  <section className="ac-card">
                    <h2>
                      <ClipboardCheck size={20} /> Revisión
                    </h2>
                    <button
                      className="ac-proof"
                      onClick={() => {
                        ver(3)
                        document.getElementById('secciones')?.scrollIntoView()
                      }}
                    >
                      <FileText size={17} /> {f.documentos.length} documentos
                      adjuntos <ArrowUpRight size={15} />
                    </button>
                    {f.estado === 'Pendiente' ? (
                      <>
                        <p>
                          Revisa los antecedentes y elige una acción para{' '}
                          {f.nombre}.
                        </p>
                        {!f.activo && (
                          <p role="alert">
                            La cuenta está bloqueada. Desbloquéala para
                            aprobarla.
                          </p>
                        )}
                        {decisiones.map((o) => (
                          <button
                            key={o.estado}
                            className={'ac-dec ' + o.clase}
                            disabled={!f.activo && o.estado === 'Aprobada'}
                            onClick={() => elegir(o)}
                          >
                            <o.icono size={18} />
                            {o.texto}
                          </button>
                        ))}
                        <small>La decisión se enviará al postulante.</small>
                      </>
                    ) : (
                      <>
                        <Chip valor={f.estado} />
                        <p>
                          {f.estado === 'Borrador'
                            ? 'El postulante todavía no envió su ficha.'
                            : f.revisiones[0]?.motivo ||
                              'Esta ficha no tiene una decisión pendiente.'}
                        </p>
                      </>
                    )}
                    <button
                      className="ac-proof"
                      onClick={() => {
                        ver(4)
                        document.getElementById('secciones')?.scrollIntoView()
                      }}
                    >
                      <Clock3 size={16} /> Historial de revisión (
                      {f.revisiones.length})
                    </button>
                  </section>
                </div>
              </div>
              {op && <Confirmar f={f} op={op} cerrar={() => elegir(null)} />}
            </>
          )
        }}
      </Load>
    </div>
  )
}
