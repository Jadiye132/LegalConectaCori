import { useState, useRef, useEffect, type FormEvent } from 'react'
import {
  Search,
  Download,
  RefreshCw,
  Plus,
  Trash2,
  Pencil,
  LockKeyhole,
  LockKeyholeOpen,
  History,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowUpRight,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import {
  api,
  params,
  useDatos,
  useAccion,
  Load,
  Field,
  Empty,
  date,
  go,
  type Data,
} from './common'
import './gestion.css'
import { Bitacora } from './Control'

type Accion =
  'alta' | 'editar' | 'estado' | 'eliminar' | 'moderar' | 'historial'
type Dialogo = { accion: Accion; item: Data }
const textos: Record<string, string[]> = {
  usuarios: ['Cuentas y acceso', 'Nombre, ciudad o correo', 'Nuevo usuario'],
  abogados: [
    'Directorio profesional',
    'Nombre, ciudad, matrícula o área',
    'Nuevo postulante',
  ],
  especialidades: [
    'Áreas de práctica',
    'Nombre de especialidad',
    'Nueva especialidad',
  ],
  postulaciones: [
    'Expedientes profesionales',
    'Nombre, ciudad o correo',
    'Nuevo postulante',
  ],
  moderacion: [
    'Reseñas reportadas u ocultas',
    'Cliente, profesional o texto',
    '',
  ],
}
const normal = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const estado = (x: Data) =>
  x.estado ??
  (x.rol
    ? x.activo
      ? 'Activo'
      : 'Bloqueado'
    : x.areas
      ? !x.activo
        ? 'Bloqueado'
        : !x.publicada
          ? 'Sin publicar'
          : x.disponible
            ? 'Disponible'
            : 'No disponible'
      : x.activa !== undefined
        ? x.activa
          ? 'Activa'
          : 'Inactiva'
        : x.oculta
          ? 'Oculta'
          : 'Reportada')
const nombre = (x: Data) => x.nombre || x.cliente || x.email
function exportar(lista: Data[], tab: string) {
  const columnas: Record<string, string[]> = {
    usuarios: ['Nombre', 'Ciudad', 'Rol', 'Estado'],
    postulaciones: [
      'Nombre',
      'Ciudad',
      'Matrícula',
      'Estado',
      'Documentos',
      'Actualización',
    ],
    abogados: ['Nombre', 'Ciudad', 'Áreas', 'Estado', 'Experiencia'],
    especialidades: ['Especialidad', 'Estado', 'Perfiles', 'Casos'],
  }
  const datos = lista.map((x) =>
    tab === 'usuarios'
      ? [x.nombre, x.ciudad, x.rol, estado(x)]
      : tab === 'postulaciones'
        ? [
            x.nombre,
            x.ciudad,
            x.matricula,
            estado(x),
            x.documentos,
            date(x.actualizada),
          ]
        : tab === 'abogados'
          ? [x.nombre, x.ciudad, x.areas.join(', '), estado(x), x.anios]
          : [x.nombre, estado(x), x.fichas, x.casos],
  )
  function celda(valor: unknown) {
    const dato = String(valor ?? '')
      .replace(/[\r\n\t]+/g, ' ')
      .replaceAll('"', '""')
    return '"' + (/^\s*[=+@-]/.test(dato) ? "'" : '') + dato + '"'
  }
  const csv = [columnas[tab], ...datos]
    .map((f) => f.map(celda).join(';'))
    .join('\r\n')
  const url = URL.createObjectURL(
    new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }),
  )
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'LegalConecta-' + tab + '.csv'
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Gestion({ tab }: { tab: string }) {
  const ruta = tab === 'moderacion' ? 'resenas' : tab
  const [rev, actualizar] = useState(0),
    s = useDatos<Data[]>(
      '/admin/' + ruta,
      rev,
      tab === 'postulaciones' ? 5000 : 0,
    )
  const [q, buscar] = useState(''),
    [filtro, filtrar] = useState(() => params().get('estado') || ''),
    [rol, perfil] = useState(() => params().get('rol') || ''),
    [orden, ordenar] = useState(''),
    [pag, paginar] = useState(0)
  const inicio = useRef<HTMLDivElement>(null)
  function pagina(n: number) {
    paginar(n)
    inicio.current?.scrollIntoView({ block: 'start' })
  }
  const [modal, abrir] = useState<Dialogo | null>(null)
  if (!textos[tab]) return <Empty>Sección no disponible.</Empty>
  const [titulo, pista, alta] = textos[tab]
  const altaUsuario = tab === 'usuarios',
    esArea = tab === 'especialidades',
    mod = tab === 'moderacion',
    ab = tab === 'abogados',
    post = tab === 'postulaciones'
  const todos = s.data || [],
    estados = Array.from(new Set<string>(todos.map(estado)))
  const lista = todos.filter(
    (x) =>
      (!filtro || estado(x) === filtro) &&
      (!rol || x.rol === rol) &&
      normal(
        [
          nombre(x),
          x.ciudad,
          x.email,
          x.matricula,
          x.areas?.join(' '),
          x.abogado,
          x.texto,
          x.motivoBloqueo,
        ].join(' '),
      ).includes(normal(q)),
  )
  if (post && !orden)
    lista.sort(
      (a, b) =>
        Number(b.estado === 'Pendiente') - Number(a.estado === 'Pendiente'),
    )
  if (orden === 'fecha')
    lista.sort((a, b) => b.actualizada.localeCompare(a.actualizada))
  else if (orden)
    lista.sort(
      (x, y) =>
        nombre(x).localeCompare(nombre(y), 'es') * (orden === 'az' ? 1 : -1),
    )
  const paginas = Math.max(1, Math.ceil(lista.length / 8)),
    index = Math.min(pag, paginas - 1)
  function limpiar() {
    buscar('')
    filtrar('')
    perfil('')
    paginar(0)
    ordenar('')
  }
  return (
    <div className="gestion" ref={inicio}>
      <div className="ghead">
        <div>
          <strong>{titulo}</strong>
          <small aria-live="polite">
            {lista.length} de {todos.length} registros
          </small>
        </div>
        <div className="ac-herramientas">
          <button
            aria-label="Actualizar registros"
            title="Actualizar registros"
            onClick={() => actualizar((n) => n + 1)}
          >
            <RefreshCw size={15} />
          </button>
          {!mod && (
            <button
              disabled={!lista.length}
              title="Descargar todos los resultados filtrados"
              onClick={() => exportar(lista, tab)}
            >
              <Download size={15} />
              Exportar CSV
            </button>
          )}
          {alta && (
            <button onClick={() => abrir({ accion: 'alta', item: {} })}>
              <Plus size={18} />
              {alta}
            </button>
          )}
        </div>
      </div>
      {(post || altaUsuario) && (
        <div className="ac-filtros">
          {[
            '',
            ...(post
              ? [
                  'Pendiente',
                  'Requiere correcciones',
                  'Aprobada',
                  'Rechazada',
                  'Borrador',
                ]
              : ['Activo', 'Bloqueado']),
          ].map((k) => (
            <button
              key={k}
              aria-pressed={k === filtro}
              onClick={() => {
                filtrar(k)
                paginar(0)
              }}
            >
              {k || 'Todos'}{' '}
              <b>{todos.filter((x) => !k || estado(x) === k).length}</b>
            </button>
          ))}
        </div>
      )}
      <div className="gfiltros">
        <label>
          <Search size={17} />
          <input
            aria-label="Buscar"
            type="search"
            placeholder={pista}
            value={q}
            onChange={(e) => {
              buscar(e.target.value)
              paginar(0)
            }}
          />
        </label>
        {altaUsuario && (
          <select
            aria-label="Rol"
            value={rol}
            onChange={(e) => {
              perfil(e.target.value)
              paginar(0)
            }}
          >
            <option value="">Todos los roles</option>
            {['Cliente', 'Abogado', 'Administrador'].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        )}
        {!post && !altaUsuario && (
          <select
            aria-label="Estado"
            value={filtro}
            onChange={(e) => {
              filtrar(e.target.value)
              paginar(0)
            }}
          >
            <option value="">Todos los estados</option>
            {Array.from(new Set([...estados, ...(filtro ? [filtro] : [])])).map(
              (v) => (
                <option key={v}>{v}</option>
              ),
            )}
          </select>
        )}
        <select
          aria-label="Orden"
          value={orden}
          onChange={(e) => {
            ordenar(e.target.value)
            paginar(0)
          }}
        >
          <option value="">
            {post ? 'Pendientes primero' : mod ? 'Recientes' : 'Orden inicial'}
          </option>
          {post && <option value="fecha">Más recientes</option>}
          <option value="az">A – Z</option>
          <option value="za">Z – A</option>
        </select>
      </div>
      <Load s={s}>
        {() =>
          lista.length ? (
            <>
              <div className="glista">
                {lista.slice(index * 8, index * 8 + 8).map((x) => {
                  const tipo = estado(x),
                    protegida = x.rol === 'Administrador',
                    borrable = esArea
                      ? !x.fichas && !x.casos
                      : altaUsuario &&
                        !x.demo &&
                        x.rol === 'Cliente' &&
                        !x.ficha &&
                        x.activo
                  const accion = (a: Accion) => abrir({ accion: a, item: x })
                  return (
                    <article key={x.id}>
                      <div
                        className={
                          'ginfo' +
                          (ab && x.publicada && x.activo ? ' con-foto' : '')
                        }
                      >
                        {ab && x.publicada && x.activo && (
                          <img
                            src={'/api/abogados/' + x.id + '/foto'}
                            alt=""
                            loading="lazy"
                          />
                        )}
                        <strong>{nombre(x)}</strong>
                        {esArea ? (
                          <small>
                            {x.fichas} perfiles · {x.casos} casos
                          </small>
                        ) : mod ? (
                          <>
                            <small>
                              {x.puntos}/5 · {x.abogado}
                            </small>
                            <span>{x.texto}</span>
                          </>
                        ) : (
                          <>
                            <small>
                              {[
                                x.rol,
                                x.ciudad,
                                post ? date(x.actualizada) : '',
                                x.matricula,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                            <small>{ab ? x.areas.join(' · ') : x.email}</small>
                            {altaUsuario && !x.activo && (
                              <small className="ac-reason">
                                {x.motivoBloqueo ||
                                  'Bloqueo anterior sin motivo registrado'}
                              </small>
                            )}
                            {post && (
                              <small>
                                {x.documentos} adjuntos
                                {!x.activo ? ' · Cuenta bloqueada' : ''}
                              </small>
                            )}
                          </>
                        )}
                      </div>
                      <span
                        className={
                          'getiqueta ' +
                          ([
                            'Activo',
                            'Disponible',
                            'Activa',
                            'Aprobada',
                          ].includes(tipo)
                            ? 'positiva'
                            : [
                                  'Bloqueado',
                                  'Rechazada',
                                  'Oculta',
                                  'Inactiva',
                                ].includes(tipo)
                              ? 'negativa'
                              : '')
                        }
                      >
                        {tipo}
                      </span>
                      <div className="gacciones">
                        {altaUsuario && (
                          <button onClick={() => accion('historial')}>
                            <History size={15} />
                            Historial
                          </button>
                        )}
                        {(post || ab) && (
                          <button
                            className={
                              x.estado === 'Pendiente' ? 'ac-revisar' : ''
                            }
                            onClick={() => go('revision/' + x.id)}
                          >
                            {post
                              ? x.estado === 'Pendiente'
                                ? 'Revisar postulación'
                                : 'Ver detalle'
                              : 'Ficha'}
                            <ArrowUpRight size={15} />
                          </button>
                        )}
                        {protegida ? (
                          <small>
                            <ShieldCheck size={16} /> Protegida
                          </small>
                        ) : mod ? (
                          <button onClick={() => accion('moderar')}>
                            Moderar
                          </button>
                        ) : (
                          !post && (
                            <>
                              <button onClick={() => accion('editar')}>
                                <Pencil size={15} />
                                Editar
                              </button>
                              {altaUsuario && (
                                <button
                                  className={x.activo ? 'ac-lock' : 'ac-unlock'}
                                  title={
                                    x.activo
                                      ? 'Bloquear cuenta'
                                      : 'Desbloquear cuenta'
                                  }
                                  aria-label={
                                    x.activo
                                      ? 'Bloquear cuenta'
                                      : 'Desbloquear cuenta'
                                  }
                                  onClick={() => accion('estado')}
                                >
                                  {x.activo ? (
                                    <>
                                      <LockKeyhole size={15} />
                                      Bloquear
                                    </>
                                  ) : (
                                    <>
                                      <LockKeyholeOpen size={15} />
                                      Desbloquear
                                    </>
                                  )}
                                </button>
                              )}
                              {borrable && (
                                <button
                                  className="gborrar"
                                  title="Eliminar"
                                  aria-label="Eliminar"
                                  onClick={() => accion('eliminar')}
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </>
                          )
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
              <div className="gpie">
                <small>
                  Página {index + 1} de {paginas}
                </small>
                {(q || rol || filtro || orden) && (
                  <button onClick={limpiar}>Quitar filtros</button>
                )}
                <button
                  aria-label="Anterior"
                  disabled={!index}
                  onClick={() => pagina(index - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  aria-label="Siguiente"
                  disabled={index + 1 >= paginas}
                  onClick={() => pagina(index + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <Empty>
              {todos.length
                ? 'No hay coincidencias.'
                : 'No hay registros pendientes.'}{' '}
              {!!todos.length && (
                <button onClick={limpiar}>Quitar filtros</button>
              )}
            </Empty>
          )
        }
      </Load>
      {modal && (
        <Editor
          {...modal}
          tab={tab}
          cerrar={() => abrir(null)}
          listo={() => {
            abrir(null)
            if (modal.accion === 'alta') limpiar()
            actualizar((n) => n + 1)
          }}
        />
      )}
    </div>
  )
}
function Editor({
  accion,
  item: x,
  tab,
  cerrar,
  listo,
}: Dialogo & { tab: string; cerrar: () => void; listo: () => void }) {
  const ref = useRef<HTMLDialogElement>(null),
    a = useAccion()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const [motivo, ponerMotivo] = useState('')
  const alta = accion === 'alta',
    area = tab === 'especialidades',
    ab = tab === 'abogados' && !alta,
    persona = tab === 'usuarios' || (alta && !area)
  const titulo = {
    alta: textos[tab][2],
    editar: area
      ? 'Editar especialidad'
      : ab
        ? 'Editar perfil'
        : 'Editar usuario',
    historial: 'Historial de cuenta',
    estado: x.activo ? 'Bloquear cuenta' : 'Desbloquear cuenta',
    eliminar: area ? 'Eliminar especialidad' : 'Eliminar cuenta',
    moderar: 'Moderar reseña',
  }[accion]
  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (
      accion === 'historial' ||
      (accion === 'estado' && x.activo && !motivo.trim())
    )
      return
    const f = new FormData(e.currentTarget),
      datos = Object.fromEntries(f)
    const url =
      '/admin/' +
      (persona ? 'usuarios' : tab === 'moderacion' ? 'resenas' : tab) +
      (alta ? '' : '/' + x.id)
    void a.run(
      async () => {
        if (accion === 'eliminar') await api(url, 'DELETE')
        else if (accion === 'estado')
          await api(url, 'PUT', { activo: !x.activo, motivo: motivo.trim() })
        else if (accion === 'moderar') await api(url, 'POST', datos)
        else if (area)
          await api(url, alta ? 'POST' : 'PUT', {
            ...datos,
            activa: f.has('activa'),
          })
        else if (ab)
          await api(url, 'PUT', { ...datos, disponible: f.has('disponible') })
        else if (alta)
          await api(url, 'POST', { ...datos, postulante: f.has('postulante') })
        else await api(url + '/datos', 'PUT', datos)
        listo()
      },
      accion === 'eliminar'
        ? 'Registro eliminado.'
        : alta && persona && f.has('postulante')
          ? 'Cuenta creada. La ficha está en Postulaciones.'
          : accion === 'estado'
            ? x.activo
              ? 'Cuenta bloqueada.'
              : 'Cuenta desbloqueada.'
            : 'Cambios guardados.',
    )
  }
  return (
    <dialog
      ref={ref}
      className="geditor"
      aria-labelledby="gtitulo"
      onCancel={(e) => {
        e.preventDefault()
        if (!a.busy) cerrar()
      }}
    >
      <form onSubmit={guardar}>
        <div className="ghead">
          <div className="eyebrow">
            <UsersRound size={16} /> Administración
          </div>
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
        <h2 id="gtitulo">{titulo}</h2>
        {accion === 'historial' ? (
          <>
            <strong>
              {x.nombre} · {x.rol}
            </strong>
            <small>
              {x.email} · {estado(x)}
            </small>
            {x.ficha && (
              <a href={'#revision/' + x.ficha}>
                Abrir expediente profesional ↗
              </a>
            )}
            <Bitacora usuario={x.id} />
          </>
        ) : accion === 'eliminar' ? (
          <p>
            Vas a eliminar definitivamente <strong>{nombre(x)}</strong>. Esta
            acción no se puede deshacer.
          </p>
        ) : accion === 'estado' ? (
          <>
            <div className="ac-target">
              <strong>{x.nombre}</strong>
              <small>
                {x.email} · {x.rol}
              </small>
            </div>
            {x.activo ? (
              <p>
                Se cerrará su acceso y se ocultará su perfil si está publicado.
                Los casos y documentos se conservarán.
              </p>
            ) : (
              <>
                <p>
                  La persona podrá volver a iniciar sesión. Su perfil volverá a
                  mostrarse si está aprobado y publicado.
                </p>
                <small>Motivo del bloqueo</small>
                <strong>{x.motivoBloqueo || 'Sin registro anterior'}</strong>
              </>
            )}
            <Field
              label={
                x.activo
                  ? 'Motivo del bloqueo'
                  : 'Motivo del desbloqueo (opcional)'
              }
            >
              <textarea
                required={x.activo}
                maxLength={600}
                rows={4}
                placeholder={
                  x.activo
                    ? 'Describe lo ocurrido y cómo puede resolverlo…'
                    : 'Explica qué cambió…'
                }
                value={motivo}
                onChange={(e) => ponerMotivo(e.target.value)}
              />
            </Field>
            <small>
              {x.activo
                ? 'Obligatorio. La persona podrá leerlo al ingresar sus credenciales correctas.'
                : 'El motivo se guardará en el historial y en el aviso.'}{' '}
              · {motivo.length}/600
            </small>
          </>
        ) : accion === 'moderar' ? (
          <>
            <strong>
              {x.cliente} · {x.puntos}/5 · {x.abogado}
            </strong>
            <p>{x.texto}</p>
            <Field label="Decisión">
              <select
                name="estado"
                defaultValue={x.oculta ? 'Publicar' : 'Ocultar'}
              >
                <option>Ocultar</option>
                <option>Publicar</option>
              </select>
            </Field>
            <Field label="Motivo de moderación">
              <textarea name="motivo" maxLength={500} defaultValue={x.motivo} />
            </Field>
          </>
        ) : area ? (
          <>
            <Field label="Nombre de especialidad">
              <input
                required
                name="nombre"
                maxLength={80}
                defaultValue={x.nombre}
              />
            </Field>
            <label>
              <input
                type="checkbox"
                name="activa"
                defaultChecked={alta || x.activa}
              />{' '}
              Activa en el directorio
            </label>
            {!!(x.casos || x.fichas) && (
              <small>
                Con {x.fichas} perfiles y {x.casos} casos relacionados, puedes
                desactivarla y conservar su historial.
              </small>
            )}
          </>
        ) : ab ? (
          <>
            <strong>
              {x.nombre} · {x.anios} años de experiencia
            </strong>
            <small>{x.areas.join(' · ')}</small>
            <Field label="Presentación">
              <textarea
                required
                name="presentacion"
                rows={5}
                maxLength={1600}
                defaultValue={x.presentacion}
              />
            </Field>
            <Field label="Horario de atención">
              <input
                required
                name="horarios"
                maxLength={180}
                defaultValue={x.horarios}
              />
            </Field>
            <label>
              <input
                type="checkbox"
                name="disponible"
                defaultChecked={x.disponible}
              />{' '}
              Disponible para nuevos casos
            </label>
            <small>El profesional recibirá un aviso del cambio.</small>
          </>
        ) : (
          <>
            <Field label="Nombre completo">
              <input
                required
                name="nombre"
                maxLength={120}
                defaultValue={x.nombre}
              />
            </Field>
            <Field label="Correo electrónico">
              <input
                required
                type="email"
                readOnly={x.demo}
                name="email"
                maxLength={200}
                defaultValue={x.email}
              />
            </Field>
            <Field label="Ciudad">
              <input name="ciudad" maxLength={70} defaultValue={x.ciudad} />
            </Field>
            {alta ? (
              <>
                <Field label="Contraseña inicial">
                  <input
                    required
                    type="password"
                    autoComplete="new-password"
                    name="password"
                    minLength={10}
                  />
                </Field>
                <small>
                  Mínimo 10 caracteres con mayúscula, minúscula, número y
                  símbolo.
                </small>
                <label>
                  <input
                    type="checkbox"
                    name="postulante"
                    defaultChecked={tab !== 'usuarios'}
                  />{' '}
                  Crear ficha de postulante
                </label>
                <small>
                  La cuenta comienza como cliente. Para ejercer como abogado,
                  deberá completar su ficha y obtener la aprobación.
                </small>
              </>
            ) : (
              <small>
                {x.demo
                  ? 'El correo de demostración es fijo.'
                  : 'Cambiar el correo cierra las sesiones anteriores.'}{' '}
                {x.rol === 'Abogado' &&
                  'Los datos de la ficha pública se revisan por separado.'}
              </small>
            )}
          </>
        )}
        {a.msg}
        {accion !== 'historial' && (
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
              disabled={
                a.busy || (accion === 'estado' && x.activo && !motivo.trim())
              }
              type="submit"
            >
              {a.busy
                ? 'Guardando…'
                : accion === 'eliminar' || accion === 'estado'
                  ? titulo
                  : alta
                    ? 'Crear'
                    : accion === 'moderar'
                      ? 'Guardar decisión'
                      : 'Guardar cambios'}
            </button>
          </div>
        )}
      </form>
    </dialog>
  )
}
