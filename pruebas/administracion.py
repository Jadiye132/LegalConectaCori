"""Ejecutar en una base desechable con demostración y ambas aplicaciones activas."""
import os
import uuid
from playwright.sync_api import sync_playwright, expect
from recorridos import PASSWORD, Sesion, nueva_postulacion

URL = os.getenv('WEB_URL', 'http://localhost:5173')
TAG = uuid.uuid4().hex[:9]


def main():
    admin, cliente = Sesion(), Sesion()
    admin.login("admin")
    cliente.login("cliente")
    for path in ["usuarios", "especialidades", "abogados", "postulaciones", "actividad"]:
        cliente.request("/admin/" + path, status=403)
    cuenta = next(x for x in admin.request("/admin/usuarios") if x["rol"] == "Administrador")
    admin.request(f"/admin/usuarios/{cuenta['id']}", "DELETE", status=403)
    area = next(x for x in admin.request("/admin/especialidades") if x["fichas"])
    admin.request(f"/admin/especialidades/{area['id']}", "DELETE", status=409)
    print("Permisos y protección de registros vinculados verificados.")
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                    args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 1400, "height": 960}, locale="es-BO")
        page.set_default_timeout(7000)
        def campo(name):
            return page.get_by_label(name, exact=True)
        def clic(name):
            page.get_by_role("button", name=name, exact=True).click()
        def panel(t):
            page.goto(URL+"/#panel/"+t)
            expect(page.locator(".glista")).to_be_visible()
        def guardar(nombre="Guardar cambios"):
            page.get_by_role("dialog").get_by_role("button", name=nombre, exact=True).click()
            expect(page.get_by_role("dialog")).to_have_count(0)
        page.goto(URL+"/#login")
        campo("Correo electrónico").fill("admin@demo.test")
        campo("Contraseña").fill(PASSWORD)
        clic("Iniciar sesión")
        expect(page.get_by_role("heading", name="Resumen", exact=True)).to_be_visible()
        postulante="rev"+uuid.uuid4().hex[:8]
        profesional=Sesion()
        externo=Sesion()
        externo.login('cliente2')
        _,fid,_,_=nueva_postulacion(admin,profesional,cliente,externo,Sesion(),postulante)
        path=f"/admin/postulaciones/{fid}"
        admin.request(path,"POST",dict(estado='Aprobada',version='2020-01-01T00:00:00',motivo=''),409)
        panel("postulaciones")
        campo("Buscar").fill(postulante)
        clic("Revisar postulación")
        for w in [390, 1366]:
            page.set_viewport_size({"width":w,"height":860})
            expect(page.get_by_role("button",name="Aceptar postulación")).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth')<=w
        clic("4 documentos adjuntos")
        expect(page.locator(".ac-doc")).to_have_count(4)
        clic("Rechazar postulación")
        campo("Motivo para el postulante").fill("  ")
        expect(page.get_by_role("button",name="Confirmar decisión")).to_be_disabled()
        rechazo="El registro no coincide con la matrícula "+TAG
        campo("Motivo para el postulante").fill(rechazo)
        guardar("Confirmar decisión")
        assert profesional.request("/postulacion")["estado"]=="Rechazada"
        assert profesional.request("/postulacion")["revisiones"][0]["motivo"]==rechazo
        assert any(rechazo in x["texto"] for x in profesional.request("/avisos"))
        admin.request(path,"POST",dict(estado="Aprobada",motivo=""),409)
        print("Rechazo con motivo, aviso al postulante, bloqueo de decisión duplicada y ficha desactualizada.")
        panel("usuarios")
        clic("Siguiente")
        expect(page.get_by_text("Página 2", exact=False)).to_be_visible()
        clic("Anterior")
        for w in [390, 768, 900, 1400]:
            page.set_viewport_size({"width": w, "height": 900})
            page.wait_for_timeout(250)
            assert page.evaluate('document.documentElement.scrollWidth') <= w, w
            if os.getenv('CAPTURAS_LC'):
                page.screenshot(path=os.path.join(os.environ['CAPTURAS_LC'], f'admin-{w}.png'))
        clic("Nuevo usuario")
        campo("Nombre completo").fill("Cuenta "+TAG)
        campo("Correo electrónico").fill(TAG+"@example.test")
        campo("Contraseña inicial").fill(PASSWORD)
        guardar("Crear")
        campo("Buscar").fill(TAG)
        expect(page.locator(".glista article")).to_have_count(1)
        with page.expect_download() as descarga:
            clic("Exportar CSV")
        filas=descarga.value.path().read_text(encoding="utf-8-sig").splitlines()
        assert len(filas)==2 and TAG in filas[1] and "@example.test" not in filas[1]
        clic("Editar")
        campo("Nombre completo").fill("Edición "+TAG)
        campo("Correo electrónico").fill("c"+TAG+"@example.test")
        campo("Ciudad").fill("Tarija")
        guardar()
        expect(page.get_by_text("Edición "+TAG)).to_be_visible()
        nueva = Sesion()
        nueva.request('/sesion','POST',dict(email='c'+TAG+'@example.test',password=PASSWORD))
        uid=next(x['id'] for x in admin.request('/admin/usuarios') if x['email']=="c"+TAG+"@example.test")
        ruta=f'/admin/usuarios/{uid}'
        audit=f'/admin/actividad?modulo=Usuarios&registro={uid}'
        motivo='Inconsistencia de registro '+TAG
        for datos in [{},{"activo":False},{"activo":False,"motivo":"   "},{"activo":False,"motivo":"x"*601}]:
            admin.request(ruta,"PUT",datos,400)
        cliente.request(ruta,'PUT',dict(activo=False,motivo=motivo),403)
        assert admin.request(audit)['total']==2
        clic("Bloquear cuenta")
        boton=page.get_by_role("dialog").get_by_role("button",name="Bloquear cuenta",exact=True)
        expect(boton).to_be_disabled()
        campo("Motivo del bloqueo").fill("   ")
        expect(boton).to_be_disabled()
        campo("Motivo del bloqueo").fill(motivo)
        guardar("Bloquear cuenta")
        expect(page.locator(".getiqueta")).to_have_text("Bloqueado")
        nueva.request("/casos",status=401)
        admin.request(ruta,'PUT',dict(activo=False,motivo="Otro"),409)
        anonim=Sesion()
        correo="c"+TAG+"@example.test"
        assert motivo not in anonim.request("/sesion","POST",dict(email=correo,password="Error123!"),401)["error"]
        assert motivo in anonim.request("/sesion","POST",dict(email=correo,password=PASSWORD),403)["error"]
        anonim.request("/yo",status=401)
        clic("Historial")
        expect(page.get_by_role("dialog").get_by_text(motivo,exact=True)).to_be_visible()
        clic("Cerrar")
        clic("Desbloquear cuenta")
        campo("Motivo del desbloqueo (opcional)").fill("Datos corregidos")
        guardar("Desbloquear cuenta")
        expect(page.locator(".getiqueta")).to_have_text("Activo")
        anonim.request('/sesion','POST',dict(email=correo,password=PASSWORD))
        assert anonim.request('/yo')['id']==uid
        cambios=admin.request(audit)["items"]
        assert [x['accion'] for x in cambios[:2]]==['Desbloqueo','Bloqueo']
        assert cambios[1]['motivo']==motivo and cambios[1]['responsableId']==cuenta['id']
        clic("Eliminar")
        guardar("Eliminar cuenta")
        expect(page.get_by_text("No hay coincidencias.",exact=False)).to_be_visible()
        assert not any(TAG in x['email'] for x in admin.request('/admin/usuarios'))
        assert admin.request(audit)["items"][0]["accion"]=="Cuenta eliminada"
        page.goto(URL+"/#panel/actividad")
        campo("Buscar en actividad").fill(motivo)
        expect(page.locator(".ac-log")).to_have_count(1)
        expect(page.locator(".ac-log")).to_contain_text(motivo)
        print("Usuarios en navegador, edición, acceso, suspensión, reactivación y eliminación.")
        panel("especialidades")
        clic("Nueva especialidad")
        campo("Nombre de especialidad").fill("Área "+TAG)
        guardar("Crear")
        campo("Buscar").fill("area "+TAG)
        clic("Editar")
        campo("Nombre de especialidad").fill("Cambio "+TAG)
        campo("Activa en el directorio").uncheck()
        guardar()
        campo("Buscar").fill(TAG)
        expect(page.locator(".getiqueta")).to_have_text("Inactiva")
        assert all(TAG not in x["nombre"] for x in cliente.request("/especialidades"))
        clic("Eliminar")
        guardar("Eliminar especialidad")
        assert all(TAG not in x["nombre"] for x in admin.request("/admin/especialidades"))
        print("Especialidades, búsqueda sin tildes, alta, edición, baja y eliminación.")
        panel("abogados")
        f = next(x for x in admin.request("/admin/abogados") if x['email']=="elena@demo.test")
        campo("Buscar").fill(f["matricula"])
        for disponible in [not f["disponible"], f["disponible"]]:
            clic("Editar")
            campo("Disponible para nuevos casos").set_checked(disponible)
            guardar()
            assert cliente.request(f"/abogados/{f['id']}")["disponible"] == disponible
        clic("Nuevo postulante")
        campo("Nombre completo").fill("Postulante "+TAG)
        campo("Correo electrónico").fill("p"+TAG+"@example.test")
        campo("Contraseña inicial").fill(PASSWORD)
        expect(campo("Crear ficha de postulante")).to_be_checked()
        guardar("Crear")
        panel("postulaciones")
        campo("Buscar").fill(TAG)
        expect(page.locator(".getiqueta")).to_have_text("Borrador")
        usuario=next(x for x in admin.request("/admin/usuarios") if x["email"]=="p"+TAG+"@example.test")
        assert usuario["rol"]=="Cliente"
        admin.request(f"/admin/usuarios/{usuario['id']}","DELETE",status=409)
        print("Directorio actualizado y alta de postulante con revisión obligatoria.")
        browser.close()


if __name__ == "__main__":
    main()
