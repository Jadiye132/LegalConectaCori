import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  Scale,
  CheckCircle2,
  LogOut,
} from 'lucide-react'
import {
  api,
  Sesion,
  useSesion,
  useAccion,
  Brand,
  Field,
  go,
  params,
  ruta,
  Empty,
  type User,
} from './common'
import { Inicio, Explorar, Perfil, Solicitar } from './Publico'
import { Panel, Revision, CasoView } from './Paneles'
import { Postulacion } from './Postulacion'
import { Chat } from './Chat'
import { Llamadas } from './Llamadas'
import './style.css'
import './sala.css'
import './directorio.css'
import '@fontsource-variable/cinzel'
import '@fontsource-variable/rubik'
import './estudio.css'
import './control.css'
import { ActividadChat, CuentaChats } from './Bandeja'
function Auth({ modo, ret }: { modo: string; ret: string }) {
  const { actualizar } = useSesion(),
    a = useAccion(),
    [hecho, set] = useState(false),
    login = modo === 'login',
    reg = modo === 'registro',
    rec = modo === 'recuperar'
  const next =
    ret &&
    /^(postulacion|solicitar\/\d+|panel(?:\/\w+)?|favoritos|caso\/\d+|chat\/\d+|revision\/\d+)$/.test(
      ret,
    )
      ? ret
      : 'panel'
  const titulo = login
    ? 'Bienvenido de nuevo'
    : reg
      ? 'Crea tu cuenta'
      : rec
        ? 'Recupera tu acceso'
        : 'Elige una nueva contraseña'
  return (
    <div className="authwrap">
      <div className="authart">
        <Scale />
        <h2>
          Tu espacio en
          <br />
          <em>LegalConecta.</em>
        </h2>
      </div>
      <div className="authform">
        <div className="eyebrow">Acceso a la plataforma</div>
        <h1>{titulo}</h1>
        {hecho ? (
          <>
            <p>
              {rec
                ? 'Si tu cuenta está activa, recibirás las instrucciones de recuperación.'
                : 'Tu contraseña fue actualizada.'}
            </p>
            <a href="#login">Volver al inicio de sesión</a>
          </>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const data = Object.fromEntries(new FormData(e.currentTarget))
              void a.run(
                async () => {
                  if (rec) {
                    await api('/recuperar', 'POST', data)
                    set(true)
                  } else if (modo === 'restablecer') {
                    await api('/restablecer', 'POST', {
                      ...data,
                      token: params().get('token'),
                      email: params().get('email'),
                    })
                    set(true)
                  } else {
                    await api(login ? '/sesion' : '/registro', 'POST', data)
                    await actualizar()
                    go(next)
                  }
                },
                reg ? 'Cuenta creada.' : '',
              )
            }}
          >
            {reg && (
              <Field label="Nombre completo">
                <input
                  name="nombre"
                  autoComplete="name"
                  required
                  maxLength={120}
                />
              </Field>
            )}
            {modo !== 'restablecer' && (
              <Field label="Correo electrónico">
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  required
                />
              </Field>
            )}
            {!rec && (
              <Field label="Contraseña">
                <input
                  type="password"
                  name="password"
                  autoComplete={login ? 'current-password' : 'new-password'}
                  minLength={login ? 1 : 10}
                  maxLength={128}
                  required
                />
              </Field>
            )}
            {!login && !rec && (
              <small>
                Al menos 10 caracteres con mayúscula, minúscula, número y
                símbolo.
              </small>
            )}
            {login && <a href="#recuperar">Olvidé mi contraseña</a>}
            {a.msg}
            <button disabled={a.busy}>
              {login
                ? 'Iniciar sesión'
                : reg
                  ? 'Crear cuenta'
                  : rec
                    ? 'Enviar instrucciones'
                    : 'Guardar contraseña'}{' '}
              <ArrowRight size={16} />
            </button>
            {login ? (
              <p>
                ¿Primera vez aquí?{' '}
                <a href={'#registro?volver=' + next}>Regístrate</a>
              </p>
            ) : reg ? (
              <p>
                ¿Ya tienes cuenta?{' '}
                <a href={'#login?volver=' + next}>Inicia sesión</a>
              </p>
            ) : null}
            {reg && next !== 'postulacion' && (
              <a href="#registro?volver=postulacion">
                Quiero registrarme como abogado ↗
              </a>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
function Header({ path }: { path: string }) {
  const { yo, actualizar } = useSesion(),
    a = useAccion(),
    [open, so] = useState(false)
  const [desplazado, fijar] = useState(false)
  useEffect(() => {
    const mover = () => fijar(window.scrollY > 35)
    mover()
    window.addEventListener('scroll', mover, { passive: true })
    return () => window.removeEventListener('scroll', mover)
  }, [])
  useEffect(() => so(false), [path])
  return (
    <header
      className={
        (path === 'inicio' || path === 'funcionamiento' ? 'sobre-foto ' : '') +
        (desplazado || open ? 'fijo' : '')
      }
    >
      <div className="wrap nav">
        <Brand />
        <button
          className="hamb"
          aria-label="Abrir navegación"
          aria-expanded={open}
          onClick={() => so(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'open' : ''}>
          <a className={path === 'inicio' ? 'selected' : ''} href="#inicio">
            Inicio
          </a>
          <a className={path === 'explorar' ? 'selected' : ''} href="#explorar">
            Explorar abogados
          </a>
          <a href="#funcionamiento">Cómo funciona</a>
          {yo ? (
            <>
              {yo.rol !== 'Administrador' && (
                <a className="navchat" href="#panel/chats">
                  Mis chats <CuentaChats />
                </a>
              )}
              <a className="btn" href="#panel">
                Mi panel <ArrowUpRight size={15} />
              </a>
              <button
                className="link"
                aria-label="Cerrar sesión"
                onClick={() =>
                  a.run(async () => {
                    await api('/salir', 'POST')
                    await actualizar()
                    go('inicio')
                  })
                }
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <a className="navlogin" href="#login">
                Iniciar sesión
              </a>
              <a className="btn" href="#registro">
                Registrarse <ArrowUpRight size={15} />
              </a>
            </>
          )}
        </nav>
      </div>
      {a.msg}
    </header>
  )
}
function App() {
  const [hash, h] = useState(location.hash),
    [yo, u] = useState<User | null>(null),
    [ready, sr] = useState(false),
    [toast, t] = useState('')
  async function actualizar() {
    try {
      u(await api<User>('/yo'))
    } catch {
      u(null)
    } finally {
      sr(true)
    }
  }
  useEffect(() => {
    void actualizar()
    const move = () => {
      h(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', move)
    const alVolver = () => {
      void actualizar()
    }
    window.addEventListener('focus', alVolver)
    return () => {
      window.removeEventListener('hashchange', move)
      window.removeEventListener('focus', alVolver)
    }
  }, [])
  useEffect(() => {
    if (ruta() === 'funcionamiento')
      document.getElementById('como')?.scrollIntoView()
  }, [hash])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => t(''), 3500)
      return () => clearTimeout(id)
    }
  }, [toast])
  const path = ruta(),
    [section, id] = path.split('/'),
    protectedPage = [
      'postulacion',
      'caso',
      'chat',
      'solicitar',
      'panel',
      'favoritos',
      'revision',
    ].includes(section)
  let page
  if (protectedPage && !ready) page = <Empty>Cargando sesión…</Empty>
  else if (protectedPage && !yo) page = <Auth modo="login" ret={path} />
  else if (['login', 'registro', 'recuperar', 'restablecer'].includes(section))
    page = <Auth modo={section} ret={params().get('volver') || ''} />
  else if (section === 'inicio' || section === 'funcionamiento')
    page = <Inicio />
  else if (
    section === 'explorar' ||
    (section === 'favoritos' && yo?.rol === 'Cliente')
  )
    page = <Explorar favoritos={section === 'favoritos'} />
  else if (section === 'perfil') page = <Perfil id={Number(id)} />
  else if (section === 'solicitar' && yo?.rol === 'Cliente')
    page = <Solicitar id={Number(id)} />
  else if (section === 'postulacion' && yo?.rol !== 'Administrador')
    page = <Postulacion />
  else if (section === 'chat' && yo?.rol !== 'Administrador')
    page = <Chat key={id} id={Number(id)} />
  else if (section === 'caso') page = <CasoView id={Number(id)} />
  else if (section === 'panel') page = <Panel tab={id} />
  else if (section === 'revision' && yo?.rol === 'Administrador')
    page = <Revision id={Number(id)} />
  else
    page = (
      <Empty>
        Esta página no está disponible. <a href="#inicio">Volver al inicio</a>
      </Empty>
    )
  return (
    <Sesion.Provider value={{ yo, actualizar, avisar: t }}>
      <Llamadas>
        <ActividadChat>
          <a
            className="skip"
            href="#contenido"
            onClick={(e) => {
              e.preventDefault()
              document.getElementById('contenido')?.focus()
            }}
          >
            Saltar al contenido
          </a>
          <Header path={path} />
          <main
            key={hash}
            id="contenido"
            tabIndex={-1}
            onInput={(e) => {
              const el = e.target
              if (
                el instanceof HTMLInputElement ||
                el instanceof HTMLTextAreaElement ||
                el instanceof HTMLSelectElement
              )
                el.setCustomValidity('')
            }}
            onInvalidCapture={(e) => {
              const el = e.target
              if (
                el instanceof HTMLInputElement ||
                el instanceof HTMLTextAreaElement ||
                el instanceof HTMLSelectElement
              ) {
                el.setCustomValidity('')
                if (el.validity.valueMissing)
                  el.setCustomValidity('Completa este campo.')
                else if (el.validity.typeMismatch)
                  el.setCustomValidity(
                    'Escribe un valor válido para este campo.',
                  )
                else if (el.validity.tooShort)
                  el.setCustomValidity('El valor es demasiado corto.')
                else if (!el.validity.valid)
                  el.setCustomValidity('Revisa el valor ingresado.')
              }
            }}
          >
            {page}
          </main>
          <footer>
            <div className="wrap foot">
              <div>
                <Brand />
                <p>Directorio de profesionales jurídicos de Bolivia.</p>
              </div>
              <div>
                <a href="#explorar">Explorar abogados</a>
                <a href="#postulacion">Postular como abogado</a>
                <a href="#panel">Mi cuenta</a>
              </div>
            </div>
            <div className="wrap footnote">
              LegalConecta · Proyecto académico de Programación Web 3. Los
              perfiles de demostración son ficticios.
            </div>
          </footer>
          {toast && (
            <div role="status" className="toast">
              <CheckCircle2 size={19} />
              {toast}
            </div>
          )}
        </ActividadChat>
      </Llamadas>
    </Sesion.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
