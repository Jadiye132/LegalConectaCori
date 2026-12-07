import { useState } from 'react'
import { ArrowLeft, ArrowRight, Save, Send, ShieldCheck } from 'lucide-react'
import {
  api,
  useDatos,
  Load,
  useAccion,
  Field,
  Files,
  Upload,
  Status,
  preguntas,
  date,
  type Data,
  useSesion,
} from './common'
const pasos = [
  'Contacto',
  'Profesión',
  'Formación',
  'Experiencia',
  'Entrevista',
  'Documentos',
  'Revisión',
]
const nombres: Record<string, string> = {
  nombre: 'Nombre completo',
  email: 'Correo electrónico',
  telefono: 'Teléfono',
  ciudad: 'Ciudad',
  departamento: 'Departamento',
  direccion: 'Dirección de atención',
  matricula: 'Matrícula profesional',
  entidad: 'Entidad emisora',
  anios: 'Años de experiencia',
  presentacion: 'Presentación profesional',
  idiomas: 'Idiomas',
  horarios: 'Horarios de atención',
  modalidad: 'Modalidad',
  titulo: 'Título obtenido',
  universidad: 'Universidad',
  pais: 'País',
  inicio: 'Fecha de inicio',
  fin: 'Fecha de finalización',
  institucion: 'Institución o estudio jurídico',
  cargo: 'Cargo',
  funciones: 'Funciones principales',
  areas: 'Áreas jurídicas atendidas',
}
const formacion = {
  titulo: '',
  universidad: '',
  pais: 'Bolivia',
  inicio: '',
  fin: '',
}
const trabajo = {
  institucion: '',
  cargo: '',
  inicio: '',
  fin: '',
  actualmente: false,
  funciones: '',
  areas: '',
}
export function FichaResumen({ f, areas }: { f: Data; areas: Data[] }) {
  return (
    <div className="summary">
      <dl>
        {[
          'nombre',
          'email',
          'telefono',
          'ciudad',
          'departamento',
          'direccion',
          'matricula',
          'entidad',
          'anios',
          'idiomas',
          'horarios',
          'modalidad',
          'presentacion',
        ].map((k) => (
          <div key={k}>
            <dt>{nombres[k]}</dt>
            <dd>{f[k] || (k === 'anios' ? '0' : 'Sin registrar')}</dd>
          </div>
        ))}
        <div>
          <dt>Especialidades</dt>
          <dd>
            {f.areas
              .map((id: number) => areas.find((x) => x.id === id)?.nombre)
              .filter(Boolean)
              .join(' · ')}
          </dd>
        </div>
        <div>
          <dt>Disponibilidad</dt>
          <dd>{f.disponible ? 'Recibe casos' : 'Agenda cerrada'}</dd>
        </div>
      </dl>
      <h3>Formación académica</h3>
      {f.estudios.map((v: Data, i: number) => (
        <p key={i}>
          {v.titulo} · {v.universidad} · {v.pais}
          <br />
          {v.inicio} — {v.fin}
          {v.respaldoId && (
            <>
              {' '}
              ·{' '}
              <a
                href={'/api/documentos/' + v.respaldoId}
                target="_blank"
                rel="noreferrer"
              >
                Ver respaldo
              </a>
            </>
          )}
        </p>
      ))}
      <h3>Experiencia laboral</h3>
      {f.empleos.length === 0 && <p>Sin experiencia registrada.</p>}
      {f.empleos.map((v: Data, i: number) => (
        <p key={i}>
          {v.cargo} · {v.institucion} ({v.inicio} —{' '}
          {v.actualmente ? 'Actualidad' : v.fin})<br />
          {v.funciones} · {v.areas}
        </p>
      ))}
      <h3>Entrevista</h3>
      {f.respuestas.map((v: string, i: number) => (
        <div key={i}>
          <b>{preguntas[i]}</b>
          <p>{v || 'Sin respuesta'}</p>
        </div>
      ))}
      <h3>Documentos</h3>
      <Files docs={f.documentos} />
      <p>
        Veracidad: {f.veracidad ? 'aceptada' : 'pendiente'} · Condiciones:{' '}
        {f.condiciones ? 'aceptadas' : 'pendientes'}
      </p>
    </div>
  )
}
export function Historial({ rows }: { rows: Data[] }) {
  return (
    <>
      {rows.length > 0 && (
        <div className="history">
          <h3>Historial de revisión</h3>
          {rows.map((r, i) => (
            <article key={i}>
              <Status value={r.estado} />
              <p>{r.motivo}</p>
              <small>
                {r.responsable} · {date(r.fecha)}
              </small>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
export function Postulacion() {
  const [rev, r] = useState(0),
    s = useDatos('/postulacion', rev),
    cats = useDatos('/especialidades'),
    a = useAccion()
  return (
    <div className="wrap block">
      <div className="eyebrow">Área profesional</div>
      <h1>Mi postulación</h1>
      <Load s={s}>
        {(f) =>
          f ? (
            <Wizard
              key={rev}
              f={f}
              cats={cats.data || []}
              reload={() => r((v) => v + 1)}
            />
          ) : (
            <div className="panel">
              <ShieldCheck />
              <h2>Incorpora tu perfil al directorio</h2>
              <p>
                Prepara tu fotografía, título, matrícula y currículum. Puedes
                guardar el borrador y volver más tarde.
              </p>
              <button
                onClick={() =>
                  a.run(async () => {
                    await api('/postulacion/iniciar', 'POST')
                    r(rev + 1)
                  })
                }
              >
                Iniciar postulación <ArrowRight size={16} />
              </button>
              {a.msg}
            </div>
          )
        }
      </Load>
    </div>
  )
}
function Wizard({
  f,
  cats,
  reload,
}: {
  f: Data
  cats: Data[]
  reload: () => void
}) {
  const [v, set] = useState<Data>({
      ...f,
      respuestas: preguntas.map((_, i) => f.respuestas[i] || ''),
    }),
    [step, ss] = useState(0),
    a = useAccion(),
    { yo } = useSesion()
  const save = (k: string, val: any) => set((p) => ({ ...p, [k]: val })),
    editable = ['Borrador', 'Requiere correcciones'].includes(f.estado)
  const upd = (k: string, i: number, key: string, val: any) =>
    save(
      k,
      v[k].map((x: Data, j: number) => (i === j ? { ...x, [key]: val } : x)),
    )
  const input = (k: string) => (
    <Field key={k} label={nombres[k]}>
      {k === 'presentacion' ? (
        <textarea value={v[k]} onChange={(e) => save(k, e.target.value)} />
      ) : (
        <input
          type={k === 'anios' ? 'number' : k === 'telefono' ? 'tel' : 'text'}
          min={0}
          max={65}
          value={v[k] ?? ''}
          onChange={(e) =>
            save(k, k === 'anios' ? Number(e.target.value) : e.target.value)
          }
        />
      )}
    </Field>
  )
  const file = (tipo: string, estudio?: number) => (
    <Upload
      key={tipo}
      tipo={tipo}
      existe={v.documentos.find((x: Data) => x.tipo === tipo)}
      done={(doc) =>
        set((p) => ({
          ...p,
          estudios:
            estudio === undefined
              ? p.estudios
              : p.estudios.map((row: Data, i: number) =>
                  i === estudio ? { ...row, respaldoId: doc.id } : row,
                ),
          documentos: [
            ...p.documentos.filter((x: Data) => x.tipo !== tipo),
            doc,
          ],
        }))
      }
    />
  )
  async function persist(enviar = false) {
    const fechas = (row: Data) => ({
      ...row,
      inicio: row.inicio || null,
      fin: row.actualmente ? null : row.fin || null,
    })
    await api('/postulacion?enviar=' + enviar, 'PUT', {
      ...v,
      estudios: v.estudios.map(fechas),
      empleos: v.empleos.map(fechas),
    })
    if (enviar) reload()
  }
  function repetido(k: 'empleos' | 'estudios') {
    const edu = k === 'estudios',
      blank = edu ? formacion : trabajo
    return (
      <>
        <p>
          {edu
            ? 'Registra tu título y los estudios de posgrado que quieras acreditar.'
            : 'Agrega los cargos que hayas desempeñado.'}
        </p>
        {v[k].map((row: Data, i: number) => (
          <fieldset key={i}>
            <legend>
              {edu ? 'Estudio' : 'Empleo'} {i + 1}
            </legend>
            <div className="grid">
              {Object.keys(blank).map((key) =>
                key === 'actualmente' ? (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={row[key]}
                      onChange={(e) => upd(k, i, key, e.target.checked)}
                    />{' '}
                    Actualmente
                  </label>
                ) : (
                  <Field key={key} label={nombres[key]}>
                    <input
                      type={['inicio', 'fin'].includes(key) ? 'date' : 'text'}
                      disabled={key === 'fin' && row.actualmente}
                      value={row[key] || ''}
                      onChange={(e) => upd(k, i, key, e.target.value)}
                    />
                  </Field>
                ),
              )}
            </div>
            <button
              className="link"
              onClick={() =>
                save(
                  k,
                  v[k].filter((_: unknown, j: number) => j !== i),
                )
              }
            >
              Quitar {edu ? 'estudio' : 'empleo'}
            </button>
          </fieldset>
        ))}
        <button
          className="outline"
          onClick={() => save(k, [...v[k], { ...blank }])}
        >
          + Agregar {edu ? 'estudio' : 'empleo'}
        </button>
      </>
    )
  }
  return (
    <>
      <div className="panel">
        <Status value={f.estado} />
        <Historial rows={f.revisiones} />
        {!editable ? (
          <>
            <h2>
              {f.estado === 'Aprobada'
                ? 'Perfil profesional'
                : 'Seguimiento de postulación'}
            </h2>
            {f.estado === 'Pendiente' && (
              <p>El administrador está revisando tus credenciales.</p>
            )}
            {f.estado === 'Aprobada' && (
              <>
                <div className="grid">
                  <label>
                    <input
                      type="checkbox"
                      checked={v.publicada}
                      onChange={(e) => save('publicada', e.target.checked)}
                    />{' '}
                    Publicar en el directorio
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={v.disponible}
                      onChange={(e) => save('disponible', e.target.checked)}
                    />{' '}
                    Recibir nuevos casos
                  </label>
                  {input('horarios')}
                </div>
                <div className="actions">
                  <button
                    onClick={() =>
                      a.run(async () => {
                        await api('/postulacion/publicacion', 'PUT', v)
                        reload()
                      }, 'Perfil actualizado.')
                    }
                  >
                    Guardar disponibilidad
                  </button>
                  <button
                    className="outline"
                    onClick={() => {
                      if (
                        confirm(
                          'Tu perfil saldrá del directorio hasta que se aprueben las nuevas credenciales. ¿Continuar?',
                        )
                      )
                        void a.run(async () => {
                          await api('/postulacion/reeditar', 'POST')
                          reload()
                        })
                    }}
                  >
                    Editar credenciales
                  </button>
                </div>
              </>
            )}
            <FichaResumen f={f} areas={cats} />
          </>
        ) : (
          <>
            <div className="stepper" aria-label="Pasos de postulación">
              {pasos.map((p, i) => (
                <button
                  className={step === i ? 'current' : ''}
                  key={p}
                  onClick={() => ss(i)}
                >
                  {i + 1} <span>{p}</span>
                </button>
              ))}
            </div>
            <div className="eyebrow">Paso {step + 1} de 7</div>
            <h2>{pasos[step]}</h2>
            {step === 0 && (
              <>
                <div className="grid">
                  {[
                    'nombre',
                    'telefono',
                    'ciudad',
                    'departamento',
                    'direccion',
                  ].map(input)}
                  <Field label="Correo de la cuenta">
                    <input value={yo?.email || ''} readOnly />
                  </Field>
                </div>
                {file('Foto')}
              </>
            )}
            {step === 1 && (
              <>
                <div className="grid">
                  {[
                    'matricula',
                    'entidad',
                    'anios',
                    'presentacion',
                    'idiomas',
                    'horarios',
                  ].map(input)}
                  <Field label="Modalidad">
                    <select
                      value={v.modalidad}
                      onChange={(e) => save('modalidad', e.target.value)}
                    >
                      {['Presencial', 'Virtual', 'Ambas'].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Especialidad principal">
                    <select
                      value={v.areas[0] || ''}
                      onChange={(e) => {
                        const id = Number(e.target.value)
                        save(
                          'areas',
                          id
                            ? [id, ...v.areas.filter((k: number) => k !== id)]
                            : [],
                        )
                      }}
                    >
                      <option value="">Selecciona</option>
                      {cats.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.nombre}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <fieldset>
                  <legend>Especialidades secundarias</legend>
                  {cats
                    .filter((x) => x.id !== v.areas[0])
                    .map((x) => (
                      <label className="inline" key={x.id}>
                        <input
                          type="checkbox"
                          disabled={!v.areas.length}
                          checked={v.areas.includes(x.id)}
                          onChange={(e) =>
                            save(
                              'areas',
                              e.target.checked
                                ? [...v.areas, x.id]
                                : v.areas.filter((k: number) => k !== x.id),
                            )
                          }
                        />
                        {x.nombre}
                      </label>
                    ))}
                </fieldset>
                <label>
                  <input
                    type="checkbox"
                    checked={v.disponible}
                    onChange={(e) => save('disponible', e.target.checked)}
                  />{' '}
                  Disponible para nuevos casos
                </label>
              </>
            )}
            {step === 2 && (
              <>
                {repetido('estudios')}
                {file('Titulo', 0)}
                {v.estudios.slice(1).map((row: Data, i: number) => {
                  const existente = v.documentos.find(
                    (d: Data) => d.id === row.respaldoId,
                  )
                  const libres = Array.from(
                    { length: 20 },
                    (_, n) => 'Certificado' + (n + 1),
                  ).filter((t) => !v.documentos.some((d: Data) => d.tipo === t))
                  const sinArchivo = v.estudios
                    .slice(1, i + 1)
                    .filter((e: Data) => !e.respaldoId).length
                  return (
                    <div key={i}>
                      <h3>Respaldo de {row.titulo || 'estudio adicional'}</h3>
                      {file(
                        existente?.tipo ||
                          libres[sinArchivo] ||
                          'Certificado20',
                        i + 1,
                      )}
                    </div>
                  )
                })}
              </>
            )}
            {step === 3 && repetido('empleos')}
            {step === 4 &&
              preguntas.map((p, i) => (
                <Field key={p} label={p}>
                  <textarea
                    maxLength={1200}
                    value={v.respuestas[i]}
                    onChange={(e) =>
                      save(
                        'respuestas',
                        v.respuestas.map((s: string, j: number) =>
                          j === i ? e.target.value : s,
                        ),
                      )
                    }
                  />
                </Field>
              ))}
            {step === 5 && (
              <>
                <p>
                  PDF, JPG o PNG de hasta 5 MB por archivo. Usa PDF para el
                  currículum.
                </p>
                {['CV', 'Titulo', 'Matricula', 'Adicional'].map((tipo) =>
                  file(tipo, tipo === 'Titulo' ? 0 : undefined),
                )}
              </>
            )}
            {step === 6 && (
              <>
                <FichaResumen f={v} areas={cats} />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={v.veracidad}
                    onChange={(e) => save('veracidad', e.target.checked)}
                  />{' '}
                  Declaro que los datos y documentos presentados son veraces.
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={v.condiciones}
                    onChange={(e) => save('condiciones', e.target.checked)}
                  />{' '}
                  Acepto que el administrador revise mi documentación y publique
                  mi perfil profesional al aprobarlo.
                </label>
              </>
            )}
            <div className="actions">
              {step > 0 && (
                <button className="outline" onClick={() => ss(step - 1)}>
                  <ArrowLeft size={15} /> Anterior
                </button>
              )}
              <button
                className="outline"
                disabled={a.busy}
                onClick={() => a.run(() => persist(), 'Borrador guardado.')}
              >
                <Save size={15} /> Guardar borrador
              </button>
              {step < 6 ? (
                <button
                  disabled={a.busy}
                  onClick={() =>
                    a.run(async () => {
                      await persist()
                      ss(step + 1)
                    })
                  }
                >
                  Continuar <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  disabled={a.busy}
                  onClick={() => {
                    if (confirm('¿Enviar tu postulación a revisión?'))
                      void a.run(() => persist(true), 'Postulación enviada.')
                  }}
                >
                  <Send size={16} /> Enviar postulación
                </button>
              )}
            </div>
          </>
        )}
        {a.msg}
      </div>
    </>
  )
}
