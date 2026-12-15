# Verificación de la entrega

## LegalConecta Admin

- La API compiló en Release. EF Core verificó que el modelo coincide con las cinco migraciones. Se actualizó la base de la versión anterior y se repitió la carga de demostración. Se conservaron decisiones y se agregaron dos postulantes.
- El script SQL se ejecutó dos veces en una base de prueba de SQL Server. Las dos pasadas dieron 25 tablas y cinco migraciones.
- En Chromium se probaron la revisión de documentos, rechazo con aviso, corrección, reenvío, aprobación, historial por cuenta y actividad global, filtros y exportación CSV. También se revisaron el panel y el expediente en pantalla estrecha.
- La API rechazó una decisión duplicada, una decisión con versión obsoleta, el bloqueo sin motivo o con más de 600 caracteres y el acceso de un cliente al módulo administrativo. El bloqueo invalidó la sesión anterior. Una contraseña incorrecta no mostró el motivo. El inicio de sesión volvió a funcionar tras el desbloqueo.
- Los recorridos de cliente y abogado cubrieron solicitudes, mensajes, finalización y reseñas. El entorno de verificación usó Linux con SQL Server 2022, Chromium y .NET 10. La ejecución en PowerShell de Windows queda para la instalación local.

## Versión anterior · LegalConecta Plus

Se ejecutaron la API en .NET 10, las cuatro migraciones de EF Core sobre SQL Server de prueba y el frontend en Chromium. Se comprobó la ampliación de la entrega anterior y una instalación en una base vacía. La segunda ejecución de la semilla detectó los datos existentes. El directorio devolvió 20 perfiles antes de las altas de prueba.

| Prueba | Alcance |
| --- | --- |
| Pantallas | Portada grande y móvil, inicio de sesión, administración, perfiles y formulario de edición. Comprobación de ancho del panel en 390, 768, 900 y 1400 píxeles. |
| `pruebas/administracion.py` | Creación, modificación, suspensión, reactivación y eliminación de un cliente. Edición de disponibilidad comprobada desde la API pública, alta de postulante, búsqueda sin tildes, CRUD de especialidades y bloqueo de operaciones sin permisos. |
| `pruebas/recorridos.py` y `pruebas/navegador.py` | Registro, credenciales, observación, corrección, aprobación, búsqueda, solicitud, chat, cierre y reseña con cuentas independientes. |
| `pruebas/chat_pagos.py` | Envío múltiple, historial de llamadas, espera y entrada de audio en bucle, silenciamiento, reactivación y parada. También se verificaron voz y video remotos y las cuotas con comprobantes. |

Las pruebas de WebRTC usaron dispositivos de entrada simulados. Se comprobó la reproducción en el navegador. El volumen de los altavoces físicos, la red entre equipos distintos y la política de sonido de tu navegador se deben comprobar en la computadora de la presentación. La instalación de prueba se ejecutó en Linux. Los comandos de PowerShell están preparados para Windows.

## Versión anterior de directorio, solicitudes y conversaciones

Se probó con SQL Server 2022 Developer sobre Linux, React compilado, ASP.NET Core en Release y Chromium con dos sesiones independientes. Se utilizaron cámara y micrófono simulados para WebRTC.

| Prueba | Resultado |
| --- | --- |
| Migraciones y actualización | Se instaló desde cero con EF y se actualizó una base de la entrega anterior mediante el script SQL. Dos ejecuciones del script y de la semilla conservaron los 7 casos y el mensaje anterior. Se comprobaron 24 tablas, 4 migraciones, 13 cuentas con hash y 8 fichas publicadas. |
| Solicitudes | Se comprobó el motivo de rechazo visible para el cliente, la aceptación de otra consulta y la apertura del mismo chat para ambos participantes. |
| Mensajes y archivos | El aviso apareció fuera del hilo, con vista previa y contador de lectura. Se enviaron 6 + 4 archivos juntos. La interfaz y la API rechazaron 11. Un archivo inválido impidió que se guardara el lote parcial. |
| Llamadas | Se verificaron el rechazo, el cierre antes de contestar, el vencimiento sin respuesta y la devolución desde la bandeja y el chat. En ambas sesiones se reprodujeron audio y video remotos y se comprobó el registro al colgar. |
| Regresión | Se ejecutaron postulación, revisión, aprobación, búsqueda, solicitud, cierre, reseñas, permisos y pagos por etapas. Se comprobó la portada y el chat a 390 px. |

## Versión anterior de chat, llamadas y pagos

Se ejecutaron los siguientes recorridos sobre React, la API y SQL Server 2022 Developer, con dos sesiones de Chromium independientes para las comunicaciones.

| Prueba | Resultado |
| --- | --- |
| Actualización con datos anteriores | La tercera migración conservó 9 cuentas, 7 casos, 24 documentos y un mensaje escrito antes de la actualización. |
| SQL de SSMS | El script completo se ejecutó dos veces. Cada pasada dejó 23 tablas y tres migraciones aplicadas. EF confirmó que el modelo y el snapshot coinciden. |
| Aceptación y chat | Al aceptar, el abogado y el cliente que tenía abierta la solicitud entraron al mismo chat. Se enviaron texto, foto, PDF, video y audio grabado. La búsqueda y los archivos siguieron disponibles después de recargar. |
| Voz y video | Dos sesiones contestaron y reprodujeron audio y video remotos con WebRTC. La prueba comprobó pistas activas y reproducción en ambas sesiones. Se usaron cámara y micrófono simulados, conexión local y un solo proceso de la API. |
| Cobro por QR | Se publicó un plan con las tres cuotas. Se devolvió un comprobante, se volvió a enviar y se confirmaron los tres pagos. El cliente vio Bs 800 confirmados y saldo cero después de recargar. |
| Autorización | Otro cliente recibió 404 al solicitar el chat, sus archivos y cuotas. El administrador recibió 403 al intentar abrir ese chat. La API impidió que el cliente confirmara su propio pago o presentara un comprobante fuera de orden. |

## Primera entrega

Pruebas ejecutadas el 4 de diciembre de 2026 sobre una instancia local de SQL Server 2022 Developer (16.0.4325.4), con el SDK .NET 10.0.404, EF Core e Identity 10.0.15. El navegador usó el frontend compilado de React 19.2.3 con Vite 7.3.1 y la API compilada en Release.

| Comprobación | Resultado observado |
| --- | --- |
| Compilación de API y frontend | Build C# Release con 0 errores y 0 advertencias. TypeScript y Vite completaron el build de producción. |
| Migración desde cero y actualización | La migración inicial creó la estructura. La segunda se aplicó con datos existentes y vinculó los títulos académicos. EF informó que no quedan cambios del modelo pendientes. |
| Archivo de SSMS | Ejecutado por lotes en SQL Server en una base nueva y reaplicado. Las dos pasadas mantuvieron 21 tablas. Se compararon columnas y tipos, nombres de claves foráneas, índices, restricciones CHECK e historial con la instancia creada con EF. |
| Semilla e Identity | Dos ejecuciones consecutivas conservaron 9 cuentas, 3 roles, 6 fichas, 6 estudios, 7 casos, 5 reseñas y 24 documentos de muestra. Todos los usuarios tenían hash de contraseña. |
| Postulación → directorio | Se registró una cuenta, se completaron los siete pasos, se cargaron documentos y se guardó el borrador. Un administrador pidió corregir el teléfono, el postulante reenvió y el administrador aprobó. El cliente encontró el perfil por especialidad. |
| Solicitud → caso | Un cliente envió la consulta. El abogado recibió, aceptó, intercambió mensajes, actualizó el caso y lo finalizó. Se verificaron los cuatro estados en el historial y el acceso exclusivo a la nota privada. |
| Caso → reseña | El cliente publicó una calificación al finalizar, y el perfil público mostró el nuevo promedio. La API rechazó calificaciones antes del cierre, reseñas duplicadas y segundas respuestas del abogado. |
| Revisiones y directorio | Reportar, ocultar y volver a publicar cambió el promedio. Se probaron la agenda cerrada y la retirada temporal del perfil al reeditar credenciales. La segunda aprobación conservó sus reseñas. |
| Permisos | La API rechazó el acceso anónimo a casos y el acceso de clientes a administración. Otro cliente no pudo obtener el caso ni su documento. El administrador pudo revisar el título profesional. Los adjuntos del caso quedaron reservados a sus participantes. |
| Gestiones adicionales | Se probaron favoritos, alta y desactivación de una especialidad, suspensión y reactivación de una cuenta, cancelación, rechazo y notificaciones. |
| Recuperación de acceso | Se leyó el correo .eml generado localmente, se siguió el enlace, se cambió la contraseña y se comprobó que el token usado y la contraseña anterior dejaron de servir. |
| Navegador y móvil | Tres sesiones independientes de Chromium recorrieron A–E desde React. Con pantalla de 390 px se verificaron el menú y el directorio sin desbordamiento horizontal. Una sesión visitante conservó el abogado seleccionado al autenticarse. |

Los ensayos utilizaron SQL Server en Linux y Chromium. La ejecución del instalador PowerShell en Windows y la entrega de correo mediante un proveedor SMTP externo dependen de la configuración del equipo de destino. Todos los recursos visuales necesarios para la defensa se incluyen en el proyecto.

Para repetir la prueba de correo con la configuración de desarrollo, establece `$env:PROBAR_CORREO_LOCAL = '1'` antes de ejecutar `pruebas/recorridos.py` en el mismo equipo que la API. Deja vacía la configuración SMTP para que el correo se deposite en `api/correo-local`.
