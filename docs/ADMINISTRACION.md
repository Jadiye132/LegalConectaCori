# Demostración del panel administrativo

Usa la base de demostración. Abre una ventana normal con `admin@demo.test` y otra de incógnito para el usuario que recibe las decisiones.

## 1. Revisión de una postulación

1. Abre **Resumen → Por revisar**. En Postulaciones verás primero los expedientes pendientes. Las dos nuevas fichas son Valentina Cruz y Julián Mercado.
2. Abre la solicitud de Valentina. Verifica la matrícula, formación e historial y abre los documentos en otra pestaña. Pulsa **Aceptar postulación** y confirma. Busca a Valentina en el directorio. Al aprobarla, la cuenta adquiere el rol de abogado.
3. Abre la ficha de Julián. Presiona **Rechazar postulación**. Escribe solo espacios para mostrar que la confirmación sigue deshabilitada. Cancela si quieres conservarla para otra presentación. Para probar la decisión completa, escribe un motivo ficticio, por ejemplo “La matrícula adjunta no corresponde al nombre declarado”, y confirma. Abre la cuenta `julian@demo.test` y consulta sus notificaciones e historial.
4. Si necesitas que el postulante subsane un error y vuelva a enviar el expediente, utiliza **Solicitar correcciones**. La lista de postulaciones se actualiza cada cinco segundos y al volver a la ventana. Solo una ficha pendiente admite una decisión. Una decisión confirmada persiste después de volver a ejecutar el instalador.

## 2. Bloquear y recuperar acceso

1. En Usuarios crea un cliente ficticio con una contraseña de prueba. Inicia sesión con él en incógnito.
2. Busca el cliente en la ventana administrativa. Pulsa **Bloquear**. Escribe “Se detectaron dos registros para la misma solicitud. Contacta con administración para revisar los datos”. Confirma.
3. Recarga la ventana del cliente. Intenta iniciar sesión con sus credenciales correctas para ver el motivo. La contraseña errónea mantiene un mensaje genérico.
4. En Usuarios, filtra por **Bloqueado**. Abre **Historial** y revisa responsable, fecha y motivo. Cierra el historial y pulsa **Desbloquear**. Escribe “Se verificó la identidad del titular”. Vuelve a iniciar sesión.
5. En Actividad selecciona **Usuarios** y busca el nombre de la cuenta. En Usuarios, descarga el CSV filtrado y comprueba los datos exportados. Si la cuenta de prueba no tiene vínculos, puedes eliminarla. El historial administrativo se conserva.

## 3. Prueba de persistencia

Vuelve a cargar la página y abre **Actividad**. Usa la consulta final de [Modelo de datos](../db/MODELO.md) en SSMS para comprobar el mismo evento en SQL Server. Para mostrar la protección por rol, abre `http://localhost:5080/api/admin/actividad` en la sesión de cliente. La API debe responder con acceso denegado.
