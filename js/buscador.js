/* buscador.js */
/* Clase Buscador: búsqueda y resaltado de texto en el documento actual */
/* Proyecto LaVuelta2026 - Miguel González Sáez-Benito (UO307498) */
"use strict";
class Buscador {
    constructor() {
        this.entrada = document.querySelector("search input");
        document.querySelector("search label img")
            .addEventListener("click", this.buscar.bind(this));
        this.entrada.addEventListener("keypress", (evento) => {
            if (evento.key === "Enter") {
                this.buscar();
            }
        });
    }

    buscar() {
        this.limpiar_busqueda();
        const resultados = [];
        const texto = this.entrada.value;

        if (texto.trim() !== "") {
            /* 1) Expresión regular: todas las apariciones (g) sin distinguir mayúsculas (i) */
            /* Se escapan los caracteres especiales para buscar el texto tal cual se escribe */
            const regexp = new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");

            /* 2) Nodos de texto del cuerpo del documento */
            const nodos = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            /* 3) Primer nodo y 4) recorrido de todos los nodos */
            let node = nodos.nextNode();
            while (node) {
                regexp.lastIndex = 0; /* test() con el modificador g recuerda la última posición */
                if (regexp.test(node.textContent)) {
                    resultados.push(node);
                }
                node = nodos.nextNode();
            }

            /* 5) Resaltado de cada aparición con el elemento mark */
            resultados.forEach(node => {
                var new_text = node.textContent.replaceAll(regexp, "<mark>$&</mark>");
                if (node.parentElement.childNodes.length === 1) {
                    node.parentElement.innerHTML = new_text;
                } else {
                    /* Si el padre tiene más hijos (por ejemplo, un enlace), solo se sustituye */
                    /* este nodo de texto para no perder el resto de elementos */
                    const plantilla = document.createElement("template");
                    plantilla.innerHTML = new_text;
                    node.replaceWith(plantilla.content);
                }
            });
        }
    }

    /* Quita los elementos mark de una búsqueda anterior conservando su texto */
    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();
