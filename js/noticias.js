/* noticias.js */
/* Noticias sobre La Vuelta 2026 y el equipo Decathlon CMA CGM Team obtenidas de TheNewsApi con fetch() */
/* Autor: Miguel González Sáez-Benito (UO307498) */
"use strict";
class Noticias {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apikey = "3flfGWWSFgB0qdT2ftn0Le4d1tDXBlNxUHJkqbiU";
    }

    buscar() {
        const peticion = this.url + "?api_token=" + this.apikey
            + "&search=" + encodeURIComponent(this.busqueda)
            + "&language=es";
        return fetch(peticion)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("Error " + respuesta.status + " al consultar TheNewsApi");
                }
                return respuesta.json();
            });
    }

    procesarInformacion(datos) {
        const seccion = $("<section></section>");
        seccion.append("<h3>Noticias</h3>");
        if (datos.data.length === 0) {
            seccion.append("<p>No se han encontrado noticias</p>");
        }
        datos.data.forEach(function (noticia) {
            const articulo = $("<article></article>");
            articulo.append($("<h4></h4>").text(noticia.title));
            articulo.append($("<p></p>").text(noticia.description));
            const enlace = $("<a></a>");
            enlace.attr("href", noticia.url);
            enlace.attr("title", "Noticia completa en " + noticia.source);
            enlace.text("Fuente: " + noticia.source);
            articulo.append($("<p></p>").append(enlace));
            seccion.append(articulo);
        });
        $("main").append(seccion);
    }

    mostrarNoticias() {
        this.buscar()
            .then(this.procesarInformacion.bind(this))
            .catch(function (error) {
                $("main").append("<section><h3>Noticias</h3><p>No se han podido obtener las noticias: " + error.message + "</p></section>");
            });
    }
}
