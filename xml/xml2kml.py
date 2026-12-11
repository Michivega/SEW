# xml2kml.py
# -*- coding: utf-8 -*-
"""
Genera el archivo etapa.kml con la planimetría de la etapa
a partir del archivo etapaEsquema.xml usando expresiones XPath
"""

import xml.etree.ElementTree as ET


class Kml(object):
    """
    Genera archivo KML con puntos y líneas
    """
    # Colores KML en formato aabbggrr
    ROJO = 'ff0000ff'
    VERDE = 'ff00ff00'
    AZUL = 'ffff0000'
    AMARILLO = 'ff00ffff'

    ICONO = 'http://maps.google.com/mapfiles/kml/pushpin/wht-pushpin.png'

    def __init__(self, nombre):
        """
        Crea el elemento raíz y el espacio de nombres
        """
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz, 'Document')
        ET.SubElement(self.doc, 'name').text = nombre

    def addPlacemark(self, nombre, descripcion, long, lat, alt, modoAltitud, color):
        """
        Añade un elemento <Placemark> con un punto <Point> del color indicado
        """
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'description').text = descripcion

        estilo = ET.SubElement(pm, 'Style')
        icono = ET.SubElement(estilo, 'IconStyle')
        ET.SubElement(icono, 'color').text = color
        href = ET.SubElement(icono, 'Icon')
        ET.SubElement(href, 'href').text = self.ICONO

        punto = ET.SubElement(pm, 'Point')
        ET.SubElement(punto, 'coordinates').text = '{},{},{}'.format(long, lat, alt)
        ET.SubElement(punto, 'altitudeMode').text = modoAltitud

    def addLineString(self, nombre, extrude, tesela, listaCoordenadas, modoAltitud, color, ancho):
        """
        Añade un elemento <Placemark> con líneas <LineString>
        """
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre

        estilo = ET.SubElement(pm, 'Style')
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement(linea, 'color').text = color
        ET.SubElement(linea, 'width').text = ancho

        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'extrude').text = extrude
        ET.SubElement(ls, 'tessellate').text = tesela
        ET.SubElement(ls, 'coordinates').text = listaCoordenadas
        ET.SubElement(ls, 'altitudeMode').text = modoAltitud

    def escribir(self, nombreArchivoKML):
        """
        Escribe el archivo KML con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)


class Etapa(object):
    """
    Lee el archivo XML de la etapa y obtiene sus datos con expresiones XPath
    """
    NS = {'u': 'http://www.uniovi.es'}

    def __init__(self, archivoXML):
        """
        Lee el archivo XML y construye el árbol DOM en memoria
        """
        try:
            arbol = ET.parse(archivoXML)
        except IOError:
            print('No se encuentra el archivo ', archivoXML)
            exit()
        except ET.ParseError:
            print('Error procesando en el archivo XML = ', archivoXML)
            exit()
        self.raiz = arbol.getroot()

    def texto(self, nodo, expresionXPath):
        """
        Devuelve el texto del nodo seleccionado por la expresión XPath
        """
        return nodo.find(expresionXPath, self.NS).text.strip()

    def coordenadas(self, nodo):
        """
        Devuelve (longitud, latitud, altitud) de un nodo con coordenadas
        """
        return (float(self.texto(nodo, './u:longitud_geo')),
                float(self.texto(nodo, './u:latitud')),
                float(self.texto(nodo, './u:altitud')))

    def nombre(self):
        return self.texto(self.raiz, './u:nombre')

    def salida(self):
        """
        Devuelve (nombre, coordenadas) de la salida
        """
        nodo = self.raiz.find('./u:coordenadas_salida', self.NS)
        return self.texto(self.raiz, './u:ciudad_salida'), self.coordenadas(nodo)

    def meta(self):
        """
        Devuelve (nombre, coordenadas, distancia) de la meta
        """
        nodo = self.raiz.find('./u:coordenadas_meta', self.NS)
        return (self.texto(self.raiz, './u:ciudad_llegada'), self.coordenadas(nodo),
                float(self.texto(self.raiz, './u:longitud')))

    def hitos(self):
        """
        Devuelve la lista de hitos (nombre, tipo, coordenadas, distancia)
        """
        lista = []
        for hito in self.raiz.findall('./u:hitos/u:hito', self.NS):
            lista.append((self.texto(hito, './u:nombre_hito'),
                          self.texto(hito, './u:tipo_hito'),
                          self.coordenadas(hito),
                          float(self.texto(hito, './u:distancia'))))
        return lista

    def puntos(self):
        """
        Devuelve la lista de puntos anónimos (nombre o None, coordenadas, distancia)
        """
        lista = []
        for punto in self.raiz.findall('./u:puntos_anonimos/u:punto', self.NS):
            nodoNombre = punto.find('./u:nombre_punto', self.NS)
            nombre = nodoNombre.text.strip() if nodoNombre is not None else None
            lista.append((nombre, self.coordenadas(punto),
                          float(self.texto(punto, './u:distancia'))))
        return lista


class Xml2Kml(object):
    """
    Convierte el archivo XML de la etapa en un archivo KML con su planimetría
    """
    MODO_ALTITUD = 'relativeToGround'

    def __init__(self, archivoXML, archivoKML):
        self.etapa = Etapa(archivoXML)
        self.archivoKML = archivoKML

    def colorHito(self, tipo):
        """
        Puertos de montaña en verde y sprints en azul
        """
        if 'sprint' in tipo.lower():
            return Kml.AZUL
        return Kml.VERDE

    def convertir(self):
        kml = Kml(self.etapa.nombre())
        recorrido = []  # (distancia, coordenadas) para trazar la línea

        nombre, coord = self.etapa.salida()
        kml.addPlacemark('Salida: ' + nombre, 'Salida de la etapa. Km 0',
                         *coord, self.MODO_ALTITUD, Kml.ROJO)
        recorrido.append((0.0, coord))

        for i, (nombre, coord, km) in enumerate(self.etapa.puntos(), start=1):
            titulo = nombre if nombre is not None else 'Punto ' + str(i)
            kml.addPlacemark(titulo, 'Punto anónimo. Km ' + str(km),
                             *coord, self.MODO_ALTITUD, Kml.AMARILLO)
            recorrido.append((km, coord))

        for nombre, tipo, coord, km in self.etapa.hitos():
            kml.addPlacemark(nombre, tipo + '. Km ' + str(km),
                             *coord, self.MODO_ALTITUD, self.colorHito(tipo))
            recorrido.append((km, coord))

        nombre, coord, km = self.etapa.meta()
        kml.addPlacemark('Meta: ' + nombre, 'Meta de la etapa. Km ' + str(km),
                         *coord, self.MODO_ALTITUD, Kml.ROJO)
        recorrido.append((km, coord))

        recorrido.sort(key=lambda p: p[0])
        coordenadas = '\n'.join('{},{},{}'.format(*c) for _, c in recorrido)
        kml.addLineString('Recorrido de la etapa', '1', '1', coordenadas,
                          self.MODO_ALTITUD, Kml.ROJO, '5')

        kml.escribir(self.archivoKML)
        print('Creado el archivo: ', self.archivoKML)


if __name__ == '__main__':
    Xml2Kml('etapaEsquema.xml', 'etapa.kml').convertir()
