"""Demostración A–E con Chromium, React, API y SQL Server. Requiere playwright."""
import os, pathlib, uuid
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]
URL=os.getenv("WEB_URL","http://localhost:5173");PASS=os.environ["Demo__Password"]
TAG=uuid.uuid4().hex[:8];NOMBRE="Andrea Prado "+TAG
def main():
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,headless=True,args=["--no-sandbox"])
        def page():
            ctx=browser.new_context(viewport={"width":1400,"height":960},locale="es-BO")
            pg=ctx.new_page();pg.set_default_timeout(9000);pg.on("dialog",lambda d:d.accept());return pg
        admin,ab,cl=page(),page(),page()
        def ir(pg,path): pg.goto(URL+'/#'+path)
        def entrar(pg,email):
            ir(pg,'login');pg.get_by_label('Correo electrónico').fill(email);pg.get_by_label('Contraseña',exact=True).fill(PASS)
            pg.get_by_role('button',name='Iniciar sesión').click();expect(pg.get_by_role('heading',name='Resumen')).to_be_visible()
        def btn(pg,name):return pg.get_by_role('button',name=name,exact=True)
        def llenar(pg,valores):
            for k,v in valores:pg.get_by_label(k,exact=True).fill(v)
        def paso(n):btn(ab,'Continuar').click();expect(ab.get_by_text('Paso '+str(n)+' de 7')).to_be_visible()
        def upload(label,name):
            ab.get_by_label(label,exact=True).set_input_files(ROOT/'api'/'Demo'/name)
            expect(ab.get_by_label(label,exact=True).locator('xpath=../..').get_by_text('Ver archivo cargado')).to_be_visible()
        entrar(admin,'admin@demo.test');entrar(cl,'cliente@demo.test')
        ir(ab,'registro?volver=postulacion')
        llenar(ab,[('Nombre completo',NOMBRE),('Correo electrónico',TAG+'@demo.test'),('Contraseña',PASS)])
        btn(ab,'Crear cuenta').click();btn(ab,'Iniciar postulación').click()
        llenar(ab,[('Teléfono','70001234'),('Ciudad','Cochabamba'),('Departamento','Cochabamba'),('Dirección de atención','Av. de prueba 100')])
        upload('Fotografía profesional','retrato3.jpg');paso(2)
        llenar(ab,[('Matrícula profesional','UI-'+TAG),('Entidad emisora','Registro de prueba'),('Años de experiencia','7'),('Presentación profesional','Asistencia familiar y divorcios.'),('Idiomas','Español'),('Horarios de atención','Lunes a viernes')])
        ab.get_by_label('Especialidad principal').select_option(label='Derecho familiar');paso(3)
        btn(ab,'+ Agregar estudio').click();llenar(ab,[('Título obtenido','Derecho'),('Universidad','Universidad de prueba'),('Fecha de inicio','2010-01-01'),('Fecha de finalización','2015-11-01')])
        upload('Título profesional','Titulo.pdf');paso(4);btn(ab,'+ Agregar empleo').click()
        llenar(ab,[('Institución o estudio jurídico','Estudio del Valle'),('Cargo','Asesora'),('Fecha de inicio','2017-01-01'),('Funciones principales','Conciliación'),('Áreas jurídicas atendidas','Familia')])
        ab.get_by_label('Actualmente',exact=True).check();paso(5)
        for el in ab.locator('textarea').all():el.fill('Respuesta profesional para la demostración.')
        paso(6);upload('Currículum en PDF','CV.pdf');upload('Respaldo de matrícula','Matricula.pdf');paso(7)
        ab.get_by_label('Declaro que').check();ab.get_by_label('Acepto que').check();btn(ab,'Enviar postulación').click()
        expect(ab.get_by_text('El administrador está revisando tus credenciales.')).to_be_visible()
        def decidir(estado,motivo):
            ir(admin,'panel/postulaciones');admin.get_by_label('Buscar',exact=True).fill(TAG)
            btn(admin,'Ver detalle').click();admin.get_by_label('Resultado').select_option(estado);admin.get_by_label('Observaciones o motivo').fill(motivo);btn(admin,'Registrar decisión').click()
            expect(admin.get_by_role('heading',name='Postulaciones',exact=True)).to_be_visible()
        decidir('Requiere correcciones','Revisa el teléfono de contacto.');ab.reload();expect(ab.get_by_text('Revisa el teléfono de contacto.')).to_be_visible()
        ab.get_by_label('Teléfono',exact=True).fill('71111222');btn(ab,'7 Revisión').click();btn(ab,'Enviar postulación').click()
        expect(ab.get_by_text('El administrador está revisando tus credenciales.')).to_be_visible()
        decidir('Aprobada','Credenciales revisadas.');ab.reload();expect(ab.get_by_role('heading',name='Perfil profesional')).to_be_visible()
        print('Interfaz A/E: formulario de siete pasos, documentos, corrección y aprobación.')
        ir(cl,'explorar');cl.get_by_label('Nombre o asunto').fill(TAG);cl.get_by_role('combobox',name='Especialidad',exact=True).select_option(label='Derecho familiar')
        cl.get_by_role('link',name='Ver perfil').click();btn(cl,'Solicitar atención').click()
        llenar(cl,[('Asunto','Consulta '+TAG),('Descripción del problema','Necesito orientación familiar.'),('Ciudad','Cochabamba'),('Disponibilidad de contacto','Por la tarde')])
        btn(cl,'Enviar solicitud').click();expect(cl.get_by_role('heading',name='Consulta '+TAG)).to_be_visible()
        ir(ab,'panel/casos');ab.get_by_role('link').filter(has_text='Consulta '+TAG).click()
        for estado in ['Aceptado','En curso','Finalizado']:
            ab.get_by_label('Nuevo estado').select_option(estado);btn(ab,'Actualizar estado').click()
            expect(ab.locator('main').get_by_text(estado,exact=True).first).to_be_visible()
            if estado=='Aceptado':
                ab.get_by_label('Mensaje',exact=True).fill('Recibí tu consulta.');btn(ab,'Enviar mensaje').click();expect(ab.get_by_text('Recibí tu consulta.')).to_be_visible()
        btn(cl,'Actualizar caso').click();cl.get_by_label('Comentario',exact=True).fill('Muy buena orientación.');btn(cl,'Publicar reseña').click()
        expect(cl.get_by_text('Muy buena orientación.')).to_be_visible()
        ir(cl,'explorar');cl.get_by_label('Nombre o asunto').fill(TAG);cl.get_by_role('link',name='Ver perfil').click()
        expect(cl.get_by_text('Muy buena orientación.')).to_be_visible();expect(cl.get_by_text('(1 reseña)',exact=True)).to_be_visible()
        print('Interfaz B/C/D: directorio, solicitud, mensaje, finalización y reseña publicada.')
        mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True)
        ir(mobile,'inicio');expect(mobile.get_by_role('heading',name='Encuentra a tu abogado ideal.')).to_be_visible()
        expect(mobile.get_by_role('link',name='Ver perfil').first).to_be_attached()
        assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth')
        btn(mobile,'Abrir navegación').click();mobile.get_by_role('navigation').get_by_role('link',name='Explorar abogados').click()
        expect(mobile.get_by_role('heading',name='Explorar abogados')).to_be_visible()
        print('Móvil: menú, directorio y ancho de pantalla de 390 px.')
        guest=page()
        guest.goto(cl.url)
        btn(guest,'Solicitar atención').click()
        llenar(guest,[('Correo electrónico','cliente2@demo.test'),('Contraseña',PASS)])
        btn(guest,'Iniciar sesión').click()
        expect(guest.get_by_role('heading',name='Solicitar atención')).to_be_visible()
        expect(guest.get_by_role('heading',name=NOMBRE)).to_be_visible()
        print('Acceso: el visitante conserva el abogado seleccionado tras iniciar sesión.')
        browser.close()
if __name__=='__main__':main()
