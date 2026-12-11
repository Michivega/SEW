/* carrusel.js */
/* Carrusel de fotografías de La Vuelta 2026 obtenidas del servicio web de Flickr con jQuery */
/* Autor: Miguel González Sáez-Benito (UO307498) */
"use strict";
class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotografias = [];
    }

    getFotografias() {
        var flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";
        $.getJSON(flickrAPI,
                {
                    tags: this.busqueda,
                    tagmode: "any",
                    format: "json"
                })
            .done(function (datos) {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            }.bind(this))
            .fail(function () {
                $("main > h2").after("<p>No se han podido obtener las fotografías de Flickr</p>");
            });
    }

    procesarJSONFotografias(datos) {
        /* Se guardan las 5 primeras fotografías (de la 0 a maximo) del objeto JSON */
        /* El sufijo _z de Flickr devuelve la imagen con 640 píxeles en el borde más grande */
        $.each(datos.items, function (i, item) {
            this.fotografias.push({
                titulo: item.title,
                url: item.media.m.replace("_m.", "_z.")
            });
            if (i === this.maximo) {
                return false;
            }
        }.bind(this));
    }

    mostrarFotografias() {
        if (this.fotografias.length === 0) {
            return;
        }
        const articulo = $("<article></article>");
        articulo.append("<h2>Instantáneas de LaVuelta</h2>");
        const imagen = $("<img />");
        imagen.attr("src", this.fotografias[this.actual].url);
        imagen.attr("alt", this.fotografias[this.actual].titulo);
        articulo.append(imagen);
        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual++;
        if (this.actual > this.maximo || this.actual >= this.fotografias.length) {
            this.actual = 0;
        }
        $("article h2 + img").attr("src", this.fotografias[this.actual].url);
        $("article h2 + img").attr("alt", this.fotografias[this.actual].titulo);
    }
}
