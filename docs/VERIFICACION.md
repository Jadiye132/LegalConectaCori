# Verificación de la entrega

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
