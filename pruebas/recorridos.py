"""Integración HTTP con LegalConecta y su SQL Server. Usar una BD de prueba con la semilla."""
import http.cookiejar, json, os, pathlib, sys, urllib.request, urllib.error, uuid
from email import policy
from email.parser import BytesParser
from urllib.parse import urlparse, parse_qs
BASE=os.getenv("API_URL","http://localhost:5080/api")
PASSWORD=os.environ["Demo__Password"]
ROOT=pathlib.Path(__file__).resolve().parents[1]
TAG=uuid.uuid4().hex[:10]
class Sesion:
    def __init__(self):
        self.client=urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def request(self,path,method='GET',data=None,status=200,headers=None):
        h={'X-LegalConecta':'web',**(headers or {})}
        if data is not None and not isinstance(data,bytes):
            data=json.dumps(data).encode();h['Content-Type']='application/json'
        req=urllib.request.Request(BASE+path,data=data,headers=h,method=method)
        try: r=self.client.open(req)
        except urllib.error.HTTPError as e:r=e
        raw=r.read()
        assert r.status in ([status] if isinstance(status,int) else status),(method,path,r.status,raw[:400])
        return (json.loads(raw) if 'json' in r.headers.get('Content-Type','') else raw) if raw else None
    def login(self,nick):
        self.request('/sesion','POST',{'email':nick+'@demo.test','password':PASSWORD})
    def upload(self,tipo,name,blob):
        b='----LC'+TAG
        raw=(f'--{b}\r\nContent-Disposition: form-data; name="tipo"\r\n\r\n{tipo}\r\n--{b}\r\nContent-Disposition: form-data; name="archivo"; filename="{name}"\r\nContent-Type: application/octet-stream\r\n\r\n').encode()+blob+f'\r\n--{b}--\r\n'.encode()
        return self.request('/documentos','POST',raw,headers={'Content-Type':'multipart/form-data; boundary='+b})
def nueva_postulacion(admin,ab,cl,otro,invitado,tag):
    correo='prueba-'+tag+'@demo.test'
    ab.request('/registro','POST',{'nombre':'Profesional '+tag,'email':correo,'password':PASSWORD,'rol':'Administrador'})
    assert ab.request('/yo')['rol']=='Cliente'
    ab.request('/admin/resumen',status=403);invitado.request('/casos',status=401)
    fid=ab.request('/postulacion/iniciar','POST')['id']
    area=next(x['id'] for x in cl.request('/especialidades') if x['nombre']=='Derecho familiar')
    form=dict(nombre='Profesional '+tag,telefono='70012345',ciudad='Cochabamba',departamento='Cochabamba',direccion='Oficina de pruebas',matricula='PR-'+tag,entidad='Prueba',anios=8,presentacion='Divorcios y guarda.',idiomas='Español',modalidad='Ambas',horarios='De 9 a 16',disponible=True,areas=[area],estudios=[dict(titulo='Derecho',universidad='Universidad de prueba',pais='Bolivia',inicio='2010-02-01',fin='2014-12-01')],empleos=[dict(institucion='Estudio',cargo='Abogado',inicio='2016-01-01',fin=None,actualmente=True,funciones='Asesoría',areas='Familia')],respuestas=['Respuesta de demostración']*6,veracidad=True,condiciones=True)
    ab.request('/postulacion','PUT',form);assert ab.request('/postulacion')['matricula']==form['matricula']
    ab.request('/postulacion?enviar=true','PUT',form,status=400)
    for tipo,name in [('Foto','retrato1.jpg'),('CV','CV.pdf'),('Titulo','Titulo.pdf'),('Matricula','Matricula.pdf')]:
        doc=ab.upload(tipo,name,(ROOT/'api'/'Demo'/name).read_bytes())
    ab.request('/postulacion?enviar=true','PUT',form)
    invitado.request('/abogados/'+str(fid),status=404)
    otro.request('/documentos/'+str(doc['id']),status=404)
    assert admin.request('/documentos/'+str(doc['id'])).startswith(b'%PDF')
    return correo,fid,form,area

def main():
    admin,ab,cl,otro,invitado=[Sesion() for _ in range(5)]
    admin.login('admin');cl.login('cliente');otro.login('cliente2')
    correo,fid,form,area = nueva_postulacion(admin,ab,cl,otro,invitado,TAG)
    path='/admin/postulaciones/'+str(fid)
    for decision in ['Requiere correcciones','Rechazada']:
        admin.request(path,'POST',dict(estado=decision,motivo='   '),400)
    admin.request(path,'POST',dict(estado='Requiere correcciones',motivo='Amplía la presentación.'),204)
    assert ab.request('/postulacion')['revisiones'][0]['motivo']=='Amplía la presentación.'
    form['presentacion']+=' Asistencia familiar.';ab.request('/postulacion?enviar=true','PUT',form)
    admin.request(path,'POST',dict(estado='Aprobada',motivo='Verificado.'),204)
    assert ab.request('/yo')['rol']=='Abogado'
    assert cl.request('/abogados?q='+TAG+'&especialidad='+str(area)+'&ciudad=Cochabamba')['items'][0]['id']==fid
    print('A/E · Borrador, documentos, observación, reenvío, aprobación y publicación.')
    assert cl.request('/abogados/'+str(fid))['cantidad']==0
    cl.request(f'/abogados/{fid}/favorito','POST')
    adj=cl.upload('Adjunto','Titulo.pdf',(ROOT/'api/Demo/Titulo.pdf').read_bytes())
    solicitud=dict(fichaId=fid,especialidadId=area,asunto='Consulta '+TAG,descripcion='Consulta familiar',ciudad='Cochabamba',modalidad='Virtual',contacto='Tardes',adjuntos=[adj['id']])
    cid=cl.request('/casos','POST',solicitud)['id'];path=f'/casos/{cid}'
    assert any(x['id']==cid for x in ab.request('/casos'))
    assert ab.request('/documentos/'+str(adj['id'])).startswith(b'%PDF')
    otro.request(path,status=404);otro.request('/documentos/'+str(adj['id']),status=404)
    admin.request('/documentos/'+str(adj['id']),status=404)
    print('B · Búsqueda, favorito y solicitud con archivo privado.')
    cl.request(path+'/estado','POST',dict(estado='Aceptado',motivo=''),409)
    ab.request(path+'/estado','POST',dict(estado='Aceptado',motivo='Podemos comenzar.'),204)
    ab.request(path+'/nota','PUT',dict(texto='Nota interna'),204)
    cl.request(path+'/mensajes','POST',dict(texto='Gracias'),204)
    ab.request(path+'/mensajes','POST',dict(texto='Con gusto'),204)
    assert cl.request(path)['notaPrivada'] is None and len(cl.request(path)['mensajes'])==2
    cl.request(path+'/resena','POST',dict(puntos=4,texto='Antes de finalizar'),409)
    for estado in ['En curso','Finalizado']:ab.request(path+'/estado','POST',dict(estado=estado,motivo='Actualización'),204)
    assert len(cl.request(path)['historial'])==4
    print('C · Aceptación, mensajes, nota privada, seguimiento y cierre.')
    cl.request(path+'/resena','POST',dict(puntos=4,texto='Orientación clara.'),204)
    cl.request(path+'/resena','POST',dict(puntos=5,texto='Duplicada'),409)
    pub=otro.request(f'/abogados/{fid}');assert pub['cantidad']==1 and pub['promedio']==4
    rid=pub['resenas'][0]['id'];ab.request(f'/resenas/{rid}/respuesta','POST',dict(texto='Gracias.'),204)
    ab.request(f'/resenas/{rid}/respuesta','POST',dict(texto='Otra.'),409)
    cl.request(f'/resenas/{rid}/reportar','POST',status=204)
    admin.request(f'/admin/resenas/{rid}','POST',dict(estado='Ocultar',motivo='Revisión de prueba'),204)
    assert cl.request(f'/abogados/{fid}')['promedio'] is None
    admin.request(f'/admin/resenas/{rid}','POST',dict(estado='Publicar',motivo=''),204)
    print('D · Reseña única, promedio, respuesta y moderación.')
    solicitud['adjuntos']=[]
    for estado,actor in [('Cancelado',cl),('Rechazado',ab)]:
        case=cl.request('/casos','POST',solicitud)['id'];actor.request(f'/casos/{case}/estado','POST',dict(estado=estado,motivo='Motivo de prueba'),204)
    uid=ab.request('/yo')['id'];admin.request(f'/admin/usuarios/{uid}','PUT',dict(activo=False,motivo="Documentación en revisión"),204)
    ab.request('/yo',status=401);cl.request(f'/abogados/{fid}',status=404)
    admin.request(f'/admin/usuarios/{uid}','PUT',dict(activo=True),204)
    assert cl.request('/avisos')
    print('Permisos · Aislamiento, suspensión, cancelación, rechazo y notificaciones.')
    esp=admin.request('/admin/especialidades','POST',dict(nombre='Especialidad '+TAG,activa=True))['id']
    admin.request(f'/admin/especialidades/{esp}','PUT',dict(nombre='Área '+TAG,activa=False),204)
    assert not any(e['id']==esp for e in cl.request('/especialidades'))
    ab.request('/sesion','POST',dict(email=correo,password=PASSWORD))
    ab.request('/postulacion/publicacion','PUT',dict(publicada=True,disponible=False,horarios='Tardes'),204)
    cl.request('/casos','POST',solicitud,400)
    ab.request('/postulacion/reeditar','POST',status=204)
    otro.request(f'/abogados/{fid}',status=404)
    ab.request('/postulacion?enviar=true','PUT',form)
    admin.request(f'/admin/postulaciones/{fid}','POST',dict(estado='Aprobada',motivo='Segunda revisión'),204)
    assert otro.request(f'/abogados/{fid}')['cantidad']==1
    print('Gestión · Especialidades, agenda, reedición de credenciales y nueva aprobación.')
    if os.getenv("PROBAR_CORREO_LOCAL")=="1":
        invitado.request('/recuperar','POST',dict(email=correo))
        mails=(ROOT/'api'/'correo-local').glob('*.eml')
        mail=next(m for m in (BytesParser(policy=policy.default).parsebytes(p.read_bytes()) for p in mails) if str(m.get('To'))==correo)
        body=mail.get_body(preferencelist=('plain',)).get_content()
        url=next(line.strip() for line in body.splitlines() if line.startswith('http'))
        query=parse_qs(urlparse(url).fragment.split('?',1)[1])
        nueva=PASSWORD+'Q2!'
        campos=dict(email=correo,password=nueva,token=query['token'][0])
        invitado.request('/restablecer','POST',campos,204)
        invitado.request('/restablecer','POST',campos,400)
        invitado.request('/sesion','POST',dict(email=correo,password=PASSWORD),401)
        invitado.request('/sesion','POST',dict(email=correo,password=nueva))
        print('Identity · Correo local, cambio de clave y token de un solo uso.')
if __name__=='__main__':main()
