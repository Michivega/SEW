# xml2altimetria.py
# -*- coding: utf-8 -*-
"""
Genera el archivo altimetria.svg con el perfil altimétrico de la etapa
a partir del archivo etapaEsquema.xml usando expresiones XPath
"""

import xml.etree.ElementTree as ET


class Svg(object):
    """
    Genera archivos SVG con rectángulos, círculos, líneas, polilíneas y texto
    """
    def __init__(self, width, height):
        """
        Crea el elemento raíz, el espacio de nombres, la versión y el tamaño
        """
        self.raiz = ET.Element('svg', xmlns="http://www.w3.org/2000/svg", version="2.0",
                               width=width, height=height)

    def addRect(self, x, y, width, height, fill, strokeWidth, stroke):
        """
        Añade un elemento rect
        """
        ET.SubElement(self.raiz, 'rect',
                      {'x': x, 'y': y, 'width': width, 'height': height, 'fill': fill,
                       'stroke-width': strokeWidth, 'stroke': stroke})

    def addLine(self, x1, y1, x2, y2, stroke, strokeWith):
        """
        Añade un elemento line
        """
        ET.SubElement(self.raiz, 'line',
                      {'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2,
                       'stroke': stroke, 'stroke-width': strokeWith})

    def addPolyline(self, points, stroke, strokeWith, fill):
        """
        Añade un elemento polyline
        """
        ET.SubElement(self.raiz, 'polyline',
                      {'points': points, 'stroke': stroke,
                       'stroke-width': strokeWith, 'fill': fill})

    def addText(self, texto, x, y, fontFamily, fontSize, style):
        """
        Añade un elemento texto
        """
        ET.SubElement(self.raiz, 'text',
                      {'x': x, 'y': y, 'font-family': fontFamily,
                       'font-size': fontSize, 'style': style}).text = texto

    def escribir(self, nombreArchivoSVG):
        """
        Escribe el archivo SVG con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoSVG, encoding='utf-8', xml_declaration=True)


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

    def nombre(self):
        return self.texto(self.raiz, './u:nombre')

    def longitud(self):
        return float(self.texto(self.raiz, './u:longitud'))

    def desnivel(self):
        return self.texto(self.raiz, './u:desnivel')

    def perfil(self):
        """
        Devuelve la lista ordenada por distancia de (distancia, altitud, nombre)
        con la salida, los puntos, los hitos y la meta
        """
        lista = [(0.0,
                  float(self.texto(self.raiz, './u:coordenadas_salida/u:altitud')),
                  self.texto(self.raiz, './u:ciudad_salida'))]

        for punto in self.raiz.findall('./u:puntos_anonimos/u:punto', self.NS):
            nodoNombre = punto.find('./u:nombre_punto', self.NS)
            nombre = nodoNombre.text.strip() if nodoNombre is not None else None
            lista.append((float(self.texto(punto, './u:distancia')),
                          float(self.texto(punto, './u:altitud')), nombre))

        for hito in self.raiz.findall('./u:hitos/u:hito', self.NS):
            lista.append((float(self.texto(hito, './u:distancia')),
                          float(self.texto(hito, './u:altitud')),
                          self.texto(hito, './u:nombre_hito') + ' - ' +
                          self.texto(hito, './u:tipo_hito')))

        lista.append((self.longitud(),
                      float(self.texto(self.raiz, './u:coordenadas_meta/u:altitud')),
                      self.texto(self.raiz, './u:ciudad_llegada')))

        lista.sort(key=lambda p: p[0])
        return lista


class Xml2Altimetria(object):
    """
    Convierte el archivo XML de la etapa en un archivo SVG con su altimetría
    """
    ANCHO = 1400          # ancho del dibujo
    ALTO = 820            # alto del dibujo
    IZQUIERDA = 80        # margen izquierdo (eje de altitudes)
    DERECHA = 1340        # fin del eje de distancias
    SUELO = 400           # y del eje de distancias (altitud 0)
    ALTURA_MAXIMA = 300   # altitud (m) que corresponde a la parte de arriba
    ARRIBA = 100          # y de la altitud máxima
    PASO_KM = 20          # separación de las marcas de distancia
    PASO_M = 50           # separación de las marcas de altitud
    FUENTE = 'Verdana'
    VERTICAL = 'writing-mode: tb; glyph-orientation-vertical: 0;'

    def __init__(self, archivoXML, archivoSVG):
        self.etapa = Etapa(archivoXML)
        self.archivoSVG = archivoSVG
        self.longitud = self.etapa.longitud()

    def x(self, km):
        return self.IZQUIERDA + km * (self.DERECHA - self.IZQUIERDA) / self.longitud

    def y(self, altitud):
        return self.SUELO - altitud * (self.SUELO - self.ARRIBA) / self.ALTURA_MAXIMA

    def ejes(self, svg):
        """
        Escala horizontal (km) y vertical (m)
        """
        svg.addLine(str(self.IZQUIERDA), str(self.SUELO), str(self.DERECHA), str(self.SUELO), 'black', '2')
        svg.addLine(str(self.IZQUIERDA), str(self.SUELO), str(self.IZQUIERDA), str(self.ARRIBA), 'black', '2')

        km = 0
        while km <= self.longitud:
            x = round(self.x(km), 1)
            svg.addLine(str(x), str(self.SUELO), str(x), str(self.SUELO + 6), 'black', '1')
            svg.addText(str(km), str(x - 8), str(self.SUELO + 20), self.FUENTE, '11', 'none')
            km += self.PASO_KM
        svg.addText('km', str(self.DERECHA + 10), str(self.SUELO + 20), self.FUENTE, '11', 'none')

        m = 0
        while m <= self.ALTURA_MAXIMA:
            y = round(self.y(m), 1)
            svg.addLine(str(self.IZQUIERDA - 6), str(y), str(self.IZQUIERDA), str(y), 'black', '1')
            svg.addLine(str(self.IZQUIERDA), str(y), str(self.DERECHA), str(y), 'lightgray', '1')
            svg.addText(str(m), str(self.IZQUIERDA - 35), str(y + 4), self.FUENTE, '11', 'none')
            m += self.PASO_M
        svg.addText('m', str(self.IZQUIERDA - 30), str(self.ARRIBA - 15), self.FUENTE, '11', 'none')

    def convertir(self):
        svg = Svg(str(self.ANCHO), str(self.ALTO))
        svg.addRect('0', '0', str(self.ANCHO), str(self.ALTO), 'white', '0', 'none')

        svg.addText('Altimetría: ' + self.etapa.nombre(), str(self.IZQUIERDA), '40',
                    self.FUENTE, '22', 'font-weight: bold;')
        svg.addText('Desnivel positivo: ' + self.etapa.desnivel() + ' m', str(self.IZQUIERDA), '70',
                    self.FUENTE, '14', 'none')

        self.ejes(svg)

        perfil = self.etapa.perfil()

        # Polilínea cerrada sobre el eje de distancias para hacer el efecto suelo
        puntos = ['{},{}'.format(round(self.x(0), 1), self.SUELO)]
        for km, alt, _ in perfil:
            puntos.append('{},{}'.format(round(self.x(km), 1), round(self.y(alt), 1)))
        puntos.append('{},{}'.format(round(self.x(self.longitud), 1), self.SUELO))
        puntos.append(puntos[0])
        svg.addPolyline(' '.join(puntos), 'red', '2', '#f4a6a6')

        # Textos verticales con el nombre y la altitud de los puntos con nombre
        for km, alt, nombre in perfil:
            if nombre is None:
                continue
            x = round(self.x(km), 1)
            svg.addLine(str(x), str(round(self.y(alt), 1)), str(x), str(self.SUELO + 30), 'gray', '1')
            svg.addText('{} ({:g} m)'.format(nombre, alt), str(x - 4), str(self.SUELO + 35),
                        self.FUENTE, '11', self.VERTICAL)

        svg.escribir(self.archivoSVG)
        print('Creado el archivo: ', self.archivoSVG)


if __name__ == '__main__':
    Xml2Altimetria('etapaEsquema.xml', 'altimetria.svg').convertir()
