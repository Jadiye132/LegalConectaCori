"""Recorrido del chat con dos sesiones, medios de prueba WebRTC y cuotas. Usar una BD de prueba."""
import os
import pathlib
import uuid
from playwright.sync_api import sync_playwright, expect
from recorridos import Sesion, PASSWORD

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = os.getenv("WEB_URL", "http://localhost:5173")
QR = ROOT / "docs" / "QR-demostracion.png"
FOTO = ROOT / "api" / "Demo" / "retrato1.jpg"
PDF = ROOT / "api" / "Demo" / "CV.pdf"

def main():
    cliente, abogado, tercero, admin = [Sesion() for _ in range(4)]
    for sesion, nick in [(cliente, "cliente"), (abogado, "abogada"), (tercero, "cliente2"), (admin, "admin")]:
        sesion.login(nick)
    ficha = abogado.request("/postulacion")
    asunto = "Seguimiento " + uuid.uuid4().hex[:8]
    caso = cliente.request("/casos", "POST", dict(fichaId=ficha["id"], especialidadId=ficha["areas"][0],
        asunto=asunto, descripcion="Prueba de comunicación y cuotas.", ciudad="Cochabamba",
        modalidad="Virtual", contacto="Tardes", adjuntos=[]))["id"]
    sala = f"/casos/{caso}/sala"
    cliente.request(sala, status=409)
    tercero.request(sala, status=404)
    admin.request(sala, status=403)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
            args=["--no-sandbox","--use-fake-device-for-media-stream","--allow-loopback-in-peer-connection","--disable-features=WebRtcHideLocalIpsWithMdns","--use-fake-ui-for-media-stream",
                  "--autoplay-policy=no-user-gesture-required"])
        def entrar(nick):
            contexto = browser.new_context(permissions=["camera","microphone"],locale="es-BO")
            pg = contexto.new_page()
            pg.set_default_timeout(15000)
            pg.on("dialog", lambda d:d.accept())
            pg.goto(URL+"/#login")
            pg.get_by_label("Correo electrónico").fill(nick+"@demo.test")
            pg.get_by_label("Contraseña",exact=True).fill(PASSWORD)
            pg.get_by_role("button",name="Iniciar sesión",exact=True).click()
            expect(pg.get_by_role("heading",name="Resumen",exact=True)).to_be_visible()
            pg.goto(URL+f"/#caso/{caso}")
            return pg
        cl, ab = entrar("cliente"), entrar("abogada")
        def boton(pg,n): return pg.get_by_role("button",name=n,exact=True)
        rechazo = cliente.request("/casos","POST",dict(
            fichaId=ficha["id"], especialidadId=ficha["areas"][0], asunto="Otra consulta " + asunto,
            descripcion="Solicitud para revisar disponibilidad.", ciudad="Cochabamba",
            modalidad="Virtual", contacto="Por la tarde", adjuntos=[]))["id"]
        ab.goto(URL+"/#panel/casos")
        ab.locator("a.listrow").filter(has_text="Otra consulta "+asunto).get_by_text("Ver solicitud").click()
        expect(ab.get_by_text("Solicitud para revisar disponibilidad.")).to_be_visible()
        boton(ab,"Rechazar caso").click()
        ab.get_by_label("Motivo del rechazo").fill("No tengo disponibilidad en ese horario.")
        boton(ab,"Confirmar rechazo").click()
        expect(ab.locator("p").filter(has_text="No tengo disponibilidad en ese horario.")).to_be_visible()
        assert cliente.request(f"/casos/{rechazo}")["estado"]=="Rechazado"
        ab.goto(URL+f"/#caso/{caso}")
        boton(ab,"Aceptar caso").click()
        for pg in (ab,cl): pg.wait_for_url("**/#chat/"+str(caso))
        ab.goto(URL+"/#panel/chats")
        fila=ab.locator(".inboxitem").filter(has_text=asunto)
        expect(fila).to_be_visible(timeout=10000)
        cl.get_by_label("Mensaje",exact=True).fill("Aquí están mis documentos.")
        boton(cl,"Enviar mensaje").click()
        expect(fila).to_contain_text("Aquí están mis documentos.",timeout=12000)
        expect(fila.locator(".unread")).to_have_text("1")
        expect(ab.locator(".chatnotice")).to_contain_text("Aquí están mis documentos.")
        fila.locator("a").click()
        expect(ab.locator(".bubble").filter(has_text="Aquí están mis documentos.")).to_be_visible()
        expect(fila).to_have_count(0)
        expect(ab.locator(".navchat .unread")).to_have_count(0,timeout=12000)
        lote=[dict(name=f"Prueba-{n}.txt",mimeType="text/plain",buffer=b"Prueba de adjunto") for n in range(11)]
        pick=cl.locator(".composer input[type=file]")
        pick.set_input_files(lote)
        expect(cl.get_by_text("Puedes enviar hasta 10 archivos por envío.")).to_be_visible()
        pick.set_input_files(lote[:6])
        pick.set_input_files(lote[6:10])
        expect(cl.get_by_text("10 de 10 archivos")).to_be_visible()
        boton(cl,"Enviar mensaje").click()
        expect(ab.locator(".bubble .filecaption").filter(has_text="Prueba-")).to_have_count(10,timeout=12000)
        expect(cl.locator(".batchpreview")).to_have_count(0)
        print("Solicitudes, aviso, contador por caso, lectura y envío conjunto de 10 archivos.")
        for archivo in [FOTO, PDF, ROOT/"web"/"public"/"justicia-en-movimiento.mp4"]:
            ab.locator(".composer input[type=file]").set_input_files(archivo)
            boton(ab,"Enviar mensaje").click()
            expect(cl.get_by_role("link",name=archivo.name,exact=True).last).to_be_visible(timeout=12000)
        boton(cl,"Grabar audio").click()
        expect(boton(cl,"Detener grabación")).to_be_visible()
        cl.wait_for_timeout(650)
        boton(cl,"Detener grabación").click()
        boton(cl,"Enviar mensaje").click()
        expect(ab.locator(".bubble audio")).to_be_visible(timeout=12000)
        cl.reload()
        boton(cl,"Multimedia").click()
        boton(cl,"Archivos").click()
        cl.get_by_label("Buscar archivo").fill("CV")
        expect(cl.get_by_role("link",name="CV.pdf")).to_be_visible()
        assert cl.locator(".filegrid article").count()==1
        files=cliente.request(sala)["mensajes"]
        archivo=next(x["archivo"]["id"] for x in files if x["archivo"])
        tercero.request(sala+f"/archivos/{archivo}",status=404)
        print("Chat: redirección, texto, imagen, PDF, video, nota de voz y filtro persistentes.")
        cl.goto(URL+"/#panel/chats")
        fila=cl.locator(".inboxitem").filter(has_text=asunto)
        expect(fila).to_be_visible()
        boton(ab,"Llamada de voz").click()
        expect(boton(cl,"Contestar")).to_be_visible(timeout=20000)
        for pg,archivo in [(ab,"espera.wav"),(cl,"entrante.wav")]:
            pg.wait_for_function("""name=>{const a=document.querySelector('.ringbar audio');return a?.src.endsWith('/'+name)&&a.loop&&!a.paused&&a.currentTime>0}""",arg=archivo)
        boton(ab,"Silenciar tono").click()
        ab.wait_for_function("()=>document.querySelector('.ringbar audio').paused")
        boton(ab,"Activar tono").click()
        ab.wait_for_function("()=>!document.querySelector('.ringbar audio').paused")
        boton(ab,"Colgar").click()
        for pg in [cl, ab]:
            expect(pg.locator(".ringbar audio")).to_have_count(0, timeout=12000)
        print("Tonos de espera y entrada, silencio, reactivación y corte comprobados.")
        expect(fila).to_contain_text("Llamada perdida",timeout=12000)
        expect(cl.locator(".chatnotice")).to_contain_text("Volver a llamar",timeout=12000)
        fila.get_by_role("button",name="Volver a llamar").click()
        expect(boton(ab,"Contestar")).to_be_visible(timeout=20000)
        boton(ab,"Rechazar").click()
        expect(fila).to_contain_text("Llamada rechazada",timeout=12000)
        fila.locator("a").click()
        boton(cl,"Llamada perdida Toca para volver a llamar").click()
        expect(boton(ab,"Contestar")).to_be_visible(timeout=20000)
        boton(cl,"Colgar").click()
        expect(ab.get_by_role("dialog")).to_have_count(0,timeout=12000)
        print("Llamada perdida y rechazada, aviso y devolución desde bandeja y chat.")
        for tipo in ["Llamada de voz","Videollamada"]:
            boton(ab,tipo).click()
            expect(boton(cl,"Contestar")).to_be_visible(timeout=20000)
            boton(cl,"Contestar").click()
            for pg in [cl,ab]:
                expect(pg.locator(".ringbar audio")).to_have_count(0, timeout=12000)
            for pg in (ab,cl):
                expect(pg.get_by_text("En comunicación",exact=True)).to_be_visible(timeout=25000)
                selector=".otherview" if tipo=="Videollamada" else ".callbox audio"
                pg.wait_for_function("""sel => {const e=document.querySelector(sel);
                    return e?.srcObject?.getTracks().some(t=>t.readyState==='live') && e.currentTime>0}""",arg=selector)
            boton(cl,"Colgar").click()
            expect(ab.get_by_role("dialog")).to_have_count(0,timeout=12000)
            fin=("Videollamada" if tipo=="Videollamada" else "Llamada")+" finalizada"
            for pg in (cl,ab):
                expect(pg.locator(".callentry").filter(has_text=fin).last).to_be_visible(timeout=12000)
        print("WebRTC: audio y video remotos reproducidos en ambas sesiones, contestar y colgar.")
        for pg in (cl,ab): boton(pg,"Pagos").click()
        ab.get_by_label("QR de cobro del abogado").set_input_files(QR)
        boton(ab,"Publicar plan").click()
        expect(cl.get_by_text("Total acordado")).to_be_visible(timeout=10000)
        cuotas=cliente.request(sala+"/pagos")
        assert [q["importe"] for q in cuotas]==[200,500,100]
        cliente.request(sala+f"/pagos/{cuotas[0]['id']}/confirmar","POST",status=403)
        cliente.request(sala+f"/pagos/{cuotas[1]['id']}/comprobante","POST",status=409)
        for i,q in enumerate(cuotas):
            cl.get_by_role("button",name=q["concepto"],exact=False).click()
            ab.get_by_role("button",name=q["concepto"],exact=False).click()
            def enviar():
                cl.get_by_label("Comprobante de pago").set_input_files(PDF)
                boton(cl,"Enviar comprobante").click()
                expect(boton(ab,"Confirmar pago")).to_be_visible(timeout=12000)
            enviar()
            if i==0:
                ab.get_by_text("Solicitar corrección",exact=True).click()
                ab.get_by_label("Motivo",exact=True).fill("Adjunta la página legible.")
                boton(ab,"Devolver comprobante").click()
                expect(cl.get_by_text("Corrección solicitada: Adjunta la página legible.")).to_be_visible(timeout=12000)
                enviar()
            boton(ab,"Confirmar pago").click()
            expect(cl.locator(".cuotabtn").nth(i)).to_contain_text("Confirmado",timeout=12000)
        cl.reload();boton(cl,"Pagos").click()
        expect(cl.locator(".cashstats div").nth(1)).to_contain_text("Bs 800")
        expect(cl.locator(".cashstats div").nth(2)).to_contain_text("Bs 0")
        tercero.request(sala+"/pagos",status=404)
        print("Pagos: Bs 200 + 500 + 100, QR privado, devolución, confirmación, saldo cero tras recargar.")
        browser.close()

if __name__=="__main__":
    main()
