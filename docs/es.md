# Loewe

Controle su televisor Loewe desde Gladys, por su red local (sin nube ni cuenta).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Loewe** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** de la integración:

- **Dirección del televisor**: dirección IP (o nombre de host) del televisor. Asígnele una dirección fija en el router.
- **Dirección MAC del televisor** (opcional): necesaria para encenderlo desde espera (Wake-on-LAN).
- **Intervalo de actualización**: frecuencia de lectura del estado (mínimo un minuto).

Use después **Probar la conexión** (el televisor debe estar encendido). En la pestaña Descubrimiento, añada el dispositivo **Loewe TV**.

## Uso

El dispositivo ofrece encendido/espera, volumen +/-, silencio y canal +/-. El estado se lee por sondeo: un televisor en espera no responde en la red, por lo que aparece apagado. El protocolo es el de la aplicación de mando de Loewe; no está verificado en todos los modelos Loewe.

## Escenas y paneles

- **Disparador** _Televisor encendido o apagado_: se activa cuando el televisor cambia entre encendido y espera (filtro por el nuevo estado; la variable `state` vale `on` u `off`).
- **Acción** _Encender o apagar el televisor_ y _Pulsar una tecla del mando_ (volumen, silencio, canal).
- **Widget** _Televisor Loewe_: estado del televisor con botones de encendido, volumen y silencio.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-loewe/issues).
