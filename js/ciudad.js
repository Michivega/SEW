/* ciudad.js */
/* Clase Ciudad: información de la ciudad de salida de la etapa 17 (Dos Hermanas) */
/* Proyecto LaVuelta2026 - Miguel González Sáez-Benito (UO307498) */
"use strict";
class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.coordenadas = { longitud: 0, latitud: 0, altitud: 0 };
    }

    rellenarAtributos(poblacion, longitud, latitud, altitud) {
        this.poblacion = poblacion;
        this.coordenadas = { longitud: longitud, latitud: latitud, altitud: altitud };
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul><li>Gentilicio: " + this.gentilicio + "</li>"
            + "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li></ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del punto de salida: longitud " + this.coordenadas.longitud
            + "º, latitud " + this.coordenadas.latitud
            + "º, altitud " + this.coordenadas.altitud + " m";
        document.querySelector("section").appendChild(parrafo);
    }

    /* P10 Ejercicio 2: información meteorológica actual del punto de salida (OpenWeatherMap, XML) */
    getMeteorologia() {
        const apikey = "63994c24edc8ab85c04ecbbcaa2395ec";
        const tipo = "&mode=xml";
        const unidades = "&units=metric";
        const idioma = "&lang=es";
        const url = "https://api.openweathermap.org/data/2.5/weather?lat=" + this.coordenadas.latitud
            + "&lon=" + this.coordenadas.longitud + tipo + unidades + idioma + "&APPID=" + apikey;
        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: function (datos) {
                this.procesarXML(datos);
            }.bind(this),
            error: function () {
                $("main").append("<p>No se ha podido obtener la información meteorológica de OpenWeatherMap</p>");
            }
        });
    }

    procesarXML(datos) {
        var minutosZonaHoraria = new Date().getTimezoneOffset();
        var amanecer = $("sun", datos).attr("rise");
        var amanecerMiliSeg1970 = Date.parse(amanecer) - minutosZonaHoraria * 60 * 1000;
        var amanecerLocal = (new Date(amanecerMiliSeg1970)).toLocaleTimeString("es-ES");
        var oscurecer = $("sun", datos).attr("set");
        var oscurecerMiliSeg1970 = Date.parse(oscurecer) - minutosZonaHoraria * 60 * 1000;
        var oscurecerLocal = (new Date(oscurecerMiliSeg1970)).toLocaleTimeString("es-ES");
        var temperatura = $("temperature", datos).attr("value");
        var sensacionTermica = $("feels_like", datos).attr("value");
        var humedad = $("humidity", datos).attr("value");
        var humedadUnit = $("humidity", datos).attr("unit");
        var presion = $("pressure", datos).attr("value");
        var presionUnit = $("pressure", datos).attr("unit");
        var velocidadViento = $("speed", datos).attr("value");
        var direccionViento = $("direction", datos).attr("value");
        var nombreDireccionViento = $("direction", datos).attr("code");
        var descripcion = $("weather", datos).attr("value");
        var icono = $("weather", datos).attr("icon");

        var hoy = new Date();
        var fecha = String(hoy.getDate()).padStart(2, "0") + "/"
            + String(hoy.getMonth() + 1).padStart(2, "0") + "/" + hoy.getFullYear();

        var seccion = $("<section></section>");
        seccion.append("<h3>El tiempo meteorológico hoy (" + fecha + ")</h3>");
        var imagen = $("<img />");
        imagen.attr("src", "https://openweathermap.org/img/wn/" + icono + "@2x.png");
        imagen.attr("alt", "Icono del tiempo: " + descripcion);
        seccion.append(imagen);

        var stringDatos = "<ul><li>Temperatura: " + temperatura + " ºC</li>";
        stringDatos += "<li>Sensación térmica: " + sensacionTermica + " ºC</li>";
        stringDatos += "<li>Humedad: " + humedad + " " + humedadUnit + "</li>";
        stringDatos += "<li>Presión atmosférica: " + presion + " " + presionUnit + "</li>";
        stringDatos += "<li>Velocidad del viento: " + velocidadViento + " m/s</li>";
        /* Con viento en calma OpenWeatherMap no envía la dirección */
        if (direccionViento === undefined || direccionViento === "") {
            stringDatos += "<li>Dirección del viento: sin dirección definida (calma)</li>";
        } else {
            stringDatos += "<li>Dirección del viento: " + direccionViento + "º (" + nombreDireccionViento + ")</li>";
        }
        stringDatos += "<li>Salida del sol: " + amanecerLocal + "</li>";
        stringDatos += "<li>Puesta del sol: " + oscurecerLocal + "</li></ul>";
        seccion.append(stringDatos);

        $("main").append(seccion);
    }
}

/* Creación del objeto con la ciudad de salida de la etapa */
const ciudad = new Ciudad("Dos Hermanas", "España", "nazareno / nazarena");
/* Población: padrón del INE a 1 de enero de 2025. Coordenadas: punto de salida de etapaEsquema.xml */
ciudad.rellenarAtributos(142519, -5.9411, 37.3112, 33);

/* Sección con la información de la ciudad, insertada a continuación del encabezado h2 */
const seccionCiudad = document.createElement("section");
const tituloCiudad = document.createElement("h3");
tituloCiudad.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccionCiudad.appendChild(tituloCiudad);
seccionCiudad.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());
document.querySelector("main > h2").insertAdjacentElement("afterend", seccionCiudad);

ciudad.escribeCoordenadas();

/* P10 Ejercicio 2: sección con el tiempo meteorológico actual en el punto de salida */
ciudad.getMeteorologia();
