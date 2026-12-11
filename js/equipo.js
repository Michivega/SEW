/* equipo.js */
/* Clases Ciclista y Equipo: información del equipo del ciclista asignado (Decathlon CMA CGM Team) */
/* Proyecto LaVuelta2026 - Miguel González Sáez-Benito (UO307498) */
"use strict";
class Ciclista {
    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, codigoNacionalidad) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.codigoNacionalidad = codigoNacionalidad;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul><li>Director deportivo: " + this.director + "</li>"
            + "<li>Categoría: " + this.categoria + "</li></ul>";
    }

    getPaginaWeb() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Ficha del equipo en la web oficial de La Vuelta: ";
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.title = "Ficha del " + this.nombre + " en la web oficial de La Vuelta";
        enlace.textContent = this.paginaWeb;
        parrafo.appendChild(enlace);
        document.querySelector("section").appendChild(parrafo);
    }

    /* Lee lavuelta.json con fetch() y se queda con el equipo cuyo código UCI coincide */
    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");
            if (!respuesta.ok) throw new Error("No se pudo leer el fichero lavuelta.json");
            const datos = await respuesta.json();
            const datosEquipo = datos.equipos.find(e => e.codigo_uci === this.codigoUCI);
            this.alinearCiclistas(datosEquipo);
            this.mostrarAlineacion();
        } catch (error) {
            const parrafo = document.createElement("p");
            parrafo.textContent = "Error al obtener la alineación: " + error.message;
            document.querySelector("main > section:last-of-type").appendChild(parrafo);
        }
    }

    /* Crea un objeto Ciclista por cada corredor del equipo y lo guarda en la alineación */
    alinearCiclistas(datosEquipo) {
        datosEquipo.corredores.forEach(corredor => {
            this.alineacion.push(new Ciclista(corredor.dorsal, corredor.nombre, corredor.apellidos,
                corredor.fecha_nacimiento, corredor.nacionalidad, corredor.nacionalidad_codigo));
        });
    }

    /* Añade una tarjeta (article) por ciclista, ordenados ascendentemente por dorsal */
    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");
        const ordenados = [...this.alineacion].sort((a, b) => a.getDorsal() - b.getDorsal());
        ordenados.forEach(ciclista => {
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();
            articulo.appendChild(nombre);

            const icono = document.createElement("img");
            icono.src = "multimedia/ciclistaGenerico.png";
            icono.width = 128;
            icono.height = 128;
            icono.alt = "Icono de un ciclista genérico";
            articulo.appendChild(icono);

            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();
            articulo.appendChild(dorsal);

            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();
            articulo.appendChild(informacion);

            seccion.appendChild(articulo);
        });
    }
}

/* Creación del objeto con la información del Anexo I del guion de la P8 y de la ficha del equipo */
const equipo = new Equipo("Decathlon CMA CGM Team", "DCT", "Francia");
equipo.rellenarAtributos("Cyril Dessel", "UCI WorldTeam",
    "https://www.lavuelta.es/es/equipo/DCT/decathlon-cma-cgm-team");

/* Sección con la información del equipo, insertada a continuación del encabezado h2 */
const seccionEquipo = document.createElement("section");
const tituloEquipo = document.createElement("h3");
tituloEquipo.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccionEquipo.appendChild(tituloEquipo);
seccionEquipo.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());
document.querySelector("main > h2").insertAdjacentElement("afterend", seccionEquipo);

/* Primero el enlace a la ficha del equipo y después la alineación real de corredores */
equipo.getPaginaWeb();
equipo.leerEquipo();
