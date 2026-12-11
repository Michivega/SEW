/* etapa.js */
/* Información de la etapa 17 de La Vuelta 2026 (Dos Hermanas - Sevilla) leída con API File */
/* y representación del recorrido en un mapa dinámico de Leaflet a partir del archivo KML */
/* Autor: Miguel González Sáez-Benito (UO307498) */
"use strict";
class Etapa {
    #xml;

    constructor() {
        this.#xml = null;
        document.querySelector("#archivoXML").addEventListener("change", this.cargarArchivo.bind(this));
    }

    cargarArchivo(event) {
        const archivo = event.target.files[0];
        if (archivo === undefined) {
            return;
        }
        const lector = new FileReader();
        lector.onload = function () {
            this.#xml = lector.result;
            this.procesarXML();
        }.bind(this);
        lector.onerror = function () {
            $("main > h2").after("<p>Error al leer el archivo " + archivo.name + "</p>");
        };
        lector.readAsText(archivo);
    }

    procesarXML() {
        let documentoXML;
        try {
            documentoXML = $.parseXML(this.#xml);
        } catch (error) {
            $("main > h2").after("<p>El archivo seleccionado no es un documento XML válido</p>");
            return;
        }
        this.#xml = documentoXML;

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        const cargadorKML = new CargadorKML("xml/etapa.kml");
        cargadorKML.leerArchivoKML();

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numero = $("numero", this.#xml).text();
        const salida = $("ciudad_salida", this.#xml).text();
        const meta = $("ciudad_llegada", this.#xml).text();
        const fecha = $("fecha", this.#xml).text().split("-").reverse().join("/");
        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    generarInformacionGeneral() {
        const longitud = $("etapa > longitud", this.#xml);
        const desnivel = $("desnivel", this.#xml);
        const salida = $("coordenadas_salida", this.#xml);
        const meta = $("coordenadas_meta", this.#xml);
        const tiempoGanador = $("ganador > tiempo", this.#xml).text();

        const seccion = $("<section></section>");
        seccion.append("<h3>Datos</h3>");
        let datos = "<ul>";
        datos += "<li>Longitud: " + longitud.text() + " " + longitud.attr("unidad") + "</li>";
        datos += "<li>Desnivel: " + desnivel.text() + " " + desnivel.attr("unidad") + "</li>";
        datos += "<li>Coordenadas de la salida: " + this.formatearCoordenadas(salida) + "</li>";
        datos += "<li>Coordenadas de la meta: " + this.formatearCoordenadas(meta) + "</li>";
        datos += "<li>Tiempo del ganador: " + this.formatearTiempo(tiempoGanador) + "</li>";
        datos += "</ul>";
        seccion.append(datos);

        seccion.append("<h4>Referencias</h4>");
        const lista = $("<ul></ul>");
        $("referencia", this.#xml).each(function () {
            const url = $(this).text();
            const enlace = $("<a></a>");
            enlace.attr("href", url);
            enlace.attr("target", "_blank");
            enlace.attr("title", "Abrir " + url + " en una nueva pestaña");
            enlace.text(url);
            lista.append($("<li></li>").append(enlace));
        });
        seccion.append(lista);

        $("main > h2").after(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append("<h3>Clasificaciones</h3>");
        seccion.append("<h4>Clasificación de la etapa</h4>");
        seccion.append(this.generarListaClasificacion($("clasificacion_etapa_individual > ciclista", this.#xml), "nombre_ciclista", "equipo_ciclista"));
        seccion.append("<h4>Clasificación general</h4>");
        seccion.append(this.generarListaClasificacion($("clasificacion_general_individual > ciclista", this.#xml), "nombre_ciclista", "equipo_ciclista"));
        seccion.append("<h4>Clasificación general por equipos</h4>");
        seccion.append(this.generarListaClasificacion($("clasificacion_general_equipos > equipo", this.#xml), "nombre_equipo", null));
        $("main").append(seccion);
    }

    generarListaClasificacion(elementos, etiquetaNombre, etiquetaEquipo) {
        const lista = $("<ol></ol>");
        const etapa = this;
        elementos.each(function () {
            let texto = $(etiquetaNombre, this).text();
            if (etiquetaEquipo !== null) {
                texto += " (" + $(etiquetaEquipo, this).text() + ")";
            }
            const tiempo = $("tiempo", this);
            if (tiempo.length > 0) {
                texto += ": " + etapa.formatearTiempo(tiempo.text());
            } else {
                texto += ": a " + etapa.formatearTiempo($("diferencia_tiempo", this).text());
            }
            lista.append($("<li></li>").text(texto));
        });
        return lista;
    }

    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append("<h3>Multimedia</h3>");
        $("fotografia", this.#xml).each(function (i) {
            const imagen = $("<img />");
            imagen.attr("src", $(this).text());
            imagen.attr("alt", "Fotografía " + (i + 1) + " de la etapa Dos Hermanas - Sevilla");
            seccion.append(imagen);
        });
        $("galeria_videos > video", this.#xml).each(function () {
            const video = $("<video></video>");
            video.attr("controls", "controls");
            video.attr("preload", "auto");
            video.append($("<source />").attr("src", $(this).text()).attr("type", "video/mp4"));
            seccion.append(video);
        });
        $("sonido", this.#xml).each(function () {
            const audio = $("<audio></audio>");
            audio.attr("controls", "controls");
            audio.attr("preload", "auto");
            audio.append($("<source />").attr("src", $(this).text()).attr("type", "audio/mpeg"));
            seccion.append(audio);
        });
        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append("<h3>Altimetría</h3>");
        const imagen = $("<img />");
        imagen.attr("src", "xml/altimetria.svg");
        imagen.attr("alt", "Gráfico con la altimetría de la etapa Dos Hermanas - Sevilla");
        seccion.append(imagen);
        $("main").append(seccion);
    }

    limpiarSelector() {
        document.querySelector("label[for='archivoXML']").remove();
        document.querySelector("#archivoXML").remove();
    }

    formatearCoordenadas(coordenadas) {
        return "longitud " + $("longitud_geo", coordenadas).text() + "º, latitud "
            + $("latitud", coordenadas).text() + "º, altitud "
            + $("altitud", coordenadas).text() + " m";
    }

    formatearTiempo(duracion) {
        /* Convierte una duración ISO 8601 (por ejemplo PT4H7M15S) en texto (4 h 7 min 15 s) */
        const partes = duracion.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (partes === null) {
            return duracion;
        }
        let texto = "";
        if (partes[1] !== undefined) {
            texto += partes[1] + " h ";
        }
        if (partes[2] !== undefined) {
            texto += partes[2] + " min ";
        }
        if (partes[3] !== undefined) {
            texto += partes[3] + " s";
        }
        return texto.trim();
    }
}

class CargadorKML {
    #ruta_kml;
    #xml;
    #puntos_kml;
    #salida;

    constructor(ruta_kml) {
        this.#ruta_kml = ruta_kml;
        this.#xml = null;
        this.#puntos_kml = [];
        this.#salida = null;
    }

    async leerArchivoKML() {
        try {
            const respuesta = await fetch(this.#ruta_kml);
            if (!respuesta.ok) {
                throw new Error("Error " + respuesta.status + " al leer " + this.#ruta_kml);
            }
            this.#xml = await respuesta.text();
            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            $("main").append("<p>No se ha podido cargar el mapa dinámico: " + error.message + "</p>");
        }
    }

    procesarArchivoKML() {
        const documentoKML = new DOMParser().parseFromString(this.#xml, "application/xml");
        const puntos = [];
        documentoKML.querySelectorAll("Placemark > Point > coordinates").forEach(function (coordenadas) {
            const valores = coordenadas.textContent.trim().split(",");
            /* KML guarda longitud,latitud,altitud y Leaflet espera [latitud, longitud] */
            puntos.push([parseFloat(valores[1]), parseFloat(valores[0])]);
        });
        this.#puntos_kml = puntos;
        this.#salida = puntos[0];
    }

    insertarCapaKML() {
        const seccion = document.createElement("section");
        const titulo = document.createElement("h3");
        titulo.textContent = "Mapa dinámico";
        seccion.appendChild(titulo);
        const contenedor = document.createElement("div");
        seccion.appendChild(contenedor);
        document.querySelector("main").appendChild(seccion);

        const mapa = L.map(contenedor).setView(this.#salida, 9);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        L.marker(this.#salida, { alt: "Salida de la etapa en Dos Hermanas" })
            .addTo(mapa)
            .bindPopup("Salida: Dos Hermanas");

        L.polyline(this.#puntos_kml, { color: "red", weight: 4 }).addTo(mapa);
    }
}

/* Creación del objeto que gestiona la lectura del archivo XML de la etapa */
const etapa = new Etapa();
