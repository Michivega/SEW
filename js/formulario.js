/* formulario.js */
/* Clase Formulario: análisis y calificación de las respuestas del juego de juegos.html */
/* Proyecto LaVuelta2026 - Miguel González Sáez-Benito (UO307498) */
"use strict";
class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";
        document.querySelector("form button[type='submit']")
            .addEventListener("click", this.analizar.bind(this));
    }

    /* Recorre las respuestas del formulario y suma un punto por cada respuesta correcta */
    analizar(event) {
        /* Evita que el envío recargue la página y se pierda la calificación */
        event.preventDefault();
        const form = event.target.closest("form");
        this.puntuacion = 0;

        if (form.querySelector('input[name="numero-etapa"]').value === "17") this.puntuacion++;
        if (form.querySelector('input[name="fecha"]').value === "2026-09-09") this.puntuacion++;
        if (form.querySelector('select[name="salida"]').value === "Dos Hermanas") this.puntuacion++;
        if (form.querySelector('select[name="llegada"]').value === "Sevilla") this.puntuacion++;

        const tipo = form.querySelector('input[name="tipo"]:checked');
        if (tipo !== null && tipo.value === "llana") this.puntuacion++;

        /* Único hito de la etapa: sprint intermedio (San José de la Rinconada) */
        const hitos = [...form.querySelectorAll('input[name="hitos"]:checked')].map(h => h.value);
        if (hitos.length === 1 && hitos[0] === "sprint intermedio") this.puntuacion++;

        if (form.querySelector('input[name="longitud"]').value === "185") this.puntuacion++;
        if (form.querySelector('input[name="desnivel"]').value === "1084") this.puntuacion++;

        /* Respuestas que no puntúan pero se usan en el mensaje de calificación */
        this.dureza = form.querySelector('input[name="dureza"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;
        this.usuario = form.querySelector('input[name="participante"]').value;

        this.calificar();
    }

    /* Muestra la calificación en un párrafo debajo del formulario */
    calificar() {
        const anterior = document.querySelector("form + p");
        if (anterior !== null) anterior.remove();

        const parrafo = document.createElement("p");
        parrafo.textContent = this.usuario + " has obtenido " + this.puntuacion
            + " puntos, la dureza que has asignado a la etapa es " + this.dureza
            + " y tu descripción " + this.descripcion;
        document.querySelector("form").insertAdjacentElement("afterend", parrafo);
    }
}

const formulario = new Formulario();
