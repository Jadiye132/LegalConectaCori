import { useEffect, useState } from 'react'
import { Check, Flag, Plus, QrCode, Wallet, X } from 'lucide-react'
import { api, Empty, Field, useAccion } from './common'
type Cuota = {
  id: number
  orden: number
  concepto: string
  importe: number
  qrId: number
  reciboId: number | null
  confirmada: string | null
  enviada: string | null
  observacion: string
}
const bs = (x: number) =>
  'Bs ' + x.toLocaleString('es-BO', { maximumFractionDigits: 2 })
const ejemplo = [
  { concepto: 'Consulta inicial', importe: '200' },
  { concepto: 'Gestión del caso', importe: '500' },
  { concepto: 'Cierre del caso', importe: '100' },
]
function Plan({
  base,
  guardar,
}: {
  base: string
  guardar: () => Promise<void>
}) {
  const [filas, set] = useState(ejemplo),
    a = useAccion()
  return (
    <form
      className="planform"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        void a.run(async () => {
          await api(base + '/plan', 'POST', f)
          await guardar()
        }, 'Plan de pagos publicado.')
      }}
    >
      <h3>Preparar plan de pagos</h3>
      <p>
        Ajusta los conceptos e importes antes de compartir el plan con tu
        cliente.
      </p>
      {filas.map((q, i) => (
        <div key={i} className="planrow">
          <Field label={'Etapa ' + (i + 1)}>
            <input
              name="concepto"
              required
              maxLength={90}
              value={q.concepto}
              onChange={(e) =>
                set(
                  filas.map((r, j) =>
                    j === i ? { ...r, concepto: e.target.value } : r,
                  ),
                )
              }
            />
          </Field>
          <Field label="Importe (Bs)">
            <input
              type="number"
              name="importe"
              required
              min=".01"
              max="99999999"
              step=".01"
              value={q.importe}
              onChange={(e) =>
                set(
                  filas.map((r, j) =>
                    j === i ? { ...r, importe: e.target.value } : r,
                  ),
                )
              }
            />
          </Field>
          {i === filas.length - 1 && filas.length > 1 && (
            <button
              className="iconbtn"
              type="button"
              aria-label="Quitar última cuota"
              onClick={() => set(filas.slice(0, -1))}
            >
              <X />
            </button>
          )}
          <details>
            <summary>QR diferente para esta cuota</summary>
            <input
              aria-label={'QR alternativo ' + (i + 1)}
              type="file"
              name={'qr' + i}
              accept="image/png,image/jpeg,image/webp"
            />
          </details>
        </div>
      ))}
      <div className="actions">
        <button
          type="button"
          className="outline"
          disabled={filas.length >= 12}
          onClick={() => set([...filas, { concepto: '', importe: '' }])}
        >
          <Plus size={16} /> Añadir cuota
        </button>
        <b>Total {bs(filas.reduce((s, q) => s + Number(q.importe), 0))}</b>
      </div>
      <Field label="QR de cobro del abogado (JPG, PNG o WebP)">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          name="qr"
          required
        />
      </Field>
      {a.msg}
      <button disabled={a.busy}>
        <QrCode size={17} /> Publicar plan
      </button>
    </form>
  )
}
export function Pagos({
  base,
  abogado,
  activo,
}: {
  base: string
  abogado: boolean
  activo: boolean
}) {
  const [cuotas, set] = useState<Cuota[] | null>(null),
    [error, se] = useState(''),
    [abierta, abrir] = useState<number | null>(null),
    a = useAccion()
  async function cargar() {
    set(await api<Cuota[]>(base + '/pagos'))
    se('')
  }
  useEffect(() => {
    let vivo = true,
      timer: ReturnType<typeof setTimeout>
    async function leer() {
      try {
        const datos = await api<Cuota[]>(base + '/pagos')
        if (vivo) {
          set(datos)
          se('')
        }
      } catch (e) {
        if (vivo) se((e as Error).message)
      } finally {
        if (vivo) timer = setTimeout(leer, 3500)
      }
    }
    void leer()
    return () => {
      vivo = false
      clearTimeout(timer)
    }
  }, [base])
  const total = cuotas?.reduce((s, q) => s + q.importe, 0) || 0,
    pagado =
      cuotas?.reduce((s, q) => s + (q.confirmada ? q.importe : 0), 0) || 0
  const url = (archivo: number) => '/api' + base + '/archivos/' + archivo
  return (
    <section className="paybox">
      <div className="paytitle">
        <Wallet />
        <h2>Línea de pagos</h2>
      </div>
      {error && <p className="error">{error}</p>}
      {cuotas === null ? (
        <p>Cargando pagos…</p>
      ) : (
        <>
          {cuotas.length > 0 && (
            <div className="cashstats">
              <div>
                <small>Total acordado</small>
                <b>{bs(total)}</b>
              </div>
              <div>
                <small>Confirmado</small>
                <b>{bs(pagado)}</b>
              </div>
              <div>
                <small>Saldo pendiente</small>
                <b>{bs(total - pagado)}</b>
              </div>
            </div>
          )}
          <ol className={'payline ' + (cuotas.length ? 'concuotas' : '')}>
            <li className="done">
              <span className="dot">
                <Flag size={15} />
              </span>
              <div>
                <b>Inicio del caso</b>
                <small>Al enviar la solicitud</small>
              </div>
              <strong>Bs 0</strong>
            </li>
            {cuotas.map((q, i) => {
              const siguiente = cuotas.find((x) => !x.confirmada)?.id === q.id
              return (
                <li
                  key={q.id}
                  className={q.confirmada ? 'done' : siguiente ? 'current' : ''}
                >
                  <span className="dot">
                    {q.confirmada ? <Check size={15} /> : i + 1}
                  </span>
                  <div className="cuotainfo">
                    <button
                      className="cuotabtn"
                      onClick={() => abrir(abierta === q.id ? null : q.id)}
                      aria-expanded={abierta === q.id}
                    >
                      <span>
                        <b>{q.concepto}</b>
                        <small>
                          {q.confirmada
                            ? 'Confirmado'
                            : q.reciboId
                              ? 'Comprobante en revisión'
                              : siguiente
                                ? 'Pendiente de pago'
                                : 'Programado'}
                        </small>
                      </span>
                      <strong>{bs(q.importe)}</strong>
                    </button>
                    {abierta === q.id && (
                      <div className="cuotadetail">
                        {(q.confirmada || q.enviada) && (
                          <small>
                            {q.confirmada ? 'Confirmado el ' : 'Enviado el '}
                            {new Date(
                              (q.confirmada || q.enviada) + 'Z',
                            ).toLocaleDateString('es-BO')}
                          </small>
                        )}
                        <a href={url(q.qrId)} target="_blank" rel="noreferrer">
                          <img
                            alt={'QR del abogado para ' + q.concepto}
                            src={url(q.qrId)}
                          />
                        </a>
                        {q.reciboId && (
                          <a
                            href={url(q.reciboId)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Ver comprobante ↗
                          </a>
                        )}
                        {q.observacion && (
                          <p>Corrección solicitada: {q.observacion}</p>
                        )}
                        {!abogado && siguiente && !q.reciboId && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault()
                              const f = new FormData(e.currentTarget)
                              void a.run(async () => {
                                await api(
                                  base + '/pagos/' + q.id + '/comprobante',
                                  'POST',
                                  f,
                                )
                                await cargar()
                              })
                            }}
                          >
                            <Field label="Comprobante de pago (imagen o PDF)">
                              <input
                                type="file"
                                name="archivo"
                                required
                                accept="image/png,image/jpeg,image/webp,application/pdf"
                              />
                            </Field>
                            <button disabled={a.busy}>
                              Enviar comprobante
                            </button>
                          </form>
                        )}
                        {abogado && q.reciboId && !q.confirmada && (
                          <div>
                            <button
                              disabled={a.busy}
                              onClick={() =>
                                void a.run(async () => {
                                  await api(
                                    base + '/pagos/' + q.id + '/confirmar',
                                    'POST',
                                  )
                                  await cargar()
                                })
                              }
                            >
                              <Check size={14} /> Confirmar pago
                            </button>
                            <details>
                              <summary>Solicitar corrección</summary>
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault()
                                  const f = new FormData(e.currentTarget)
                                  void a.run(async () => {
                                    await api(
                                      base + '/pagos/' + q.id + '/devolver',
                                      'POST',
                                      f,
                                    )
                                    await cargar()
                                  })
                                }}
                              >
                                <input
                                  name="motivo"
                                  required
                                  maxLength={250}
                                  aria-label="Motivo"
                                  placeholder="Motivo de la devolución"
                                />
                                <button disabled={a.busy}>
                                  Devolver comprobante
                                </button>
                              </form>
                            </details>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
          {a.msg}
          {!cuotas.length &&
            (abogado && activo ? (
              <Plan base={base} guardar={cargar} />
            ) : (
              <Empty>El abogado aún no publicó un plan para este caso.</Empty>
            ))}
        </>
      )}
    </section>
  )
}
