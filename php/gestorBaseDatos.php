<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 *
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez
 * v2 - B. Cristina Pelayo García-Bustelo
 * v3 - Miguel González Sáez-Benito (UO307498): implementación de los métodos marcados como TODO
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión con el servidor y la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";

        /* Los errores de MySQLi se notifican como excepciones (mysqli_sql_exception) */
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    }

    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        /* Se añade la barra "/" que faltaba entre __DIR__ y la carpeta scripts-SQL */
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta todas las sentencias de un script SQL con multi_query y consume sus resultados */
    private function ejecutarScript(mysqli $conexion, string $script): void
    {
        $conexion->multi_query($script);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Las claves foráneas se reactivan en el bloque finally aunque se produzca un error */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' reinicializada correctamente: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (mysqli_sql_exception $e) {
                    /* La conexión ya no admite consultas: no hay nada más que reactivar */
                }
                $conexion->close();
            }
        }
    }

    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $archivo = false;
        try {
            $sentenciaSQL = $this->leerScriptSQL("insertarEtapa.sql");
            $conexion = $this->conectarBaseDatos();

            $archivo = fopen(__DIR__ . "/etapas.csv", "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo etapas.csv.");
            }

            $consulta = $conexion->prepare($sentenciaSQL);
            $etapa = 0;
            $fecha = "";
            $salida = "";
            $llegada = "";
            $kilometros = 0.0;
            $consulta->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);

            fgetcsv($archivo, 0, ";", "\"", "\\"); /* Se descarta la línea de cabecera */
            $insertadas = 0;
            while (($fila = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                if (count($fila) < 5) {
                    continue;
                }
                $etapa = (int) $fila[0];
                $fecha = trim($fila[1]);
                $salida = trim($fila[2]);
                $llegada = trim($fila[3]);
                $kilometros = (float) str_replace(["km", ","], ["", "."], $fila[4]);
                $consulta->execute();
                $insertadas++;
            }
            $consulta->close();

            return "Se han cargado $insertadas etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($archivo !== false) {
                fclose($archivo);
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        try {
            $sqlEquipo = $this->leerScriptSQL("insertarEquipo.sql");
            $sqlCorredor = $this->leerScriptSQL("insertarCorredor.sql");

            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);

            $conexion = $this->conectarBaseDatos();

            $consultaEquipo = $conexion->prepare($sqlEquipo);
            $idEquipo = 0;
            $codigoUCI = "";
            $nombreEquipo = "";
            $consultaEquipo->bind_param("iss", $idEquipo, $codigoUCI, $nombreEquipo);

            $consultaCorredor = $conexion->prepare($sqlCorredor);
            $dorsal = 0;
            $nombreCorredor = "";
            $nacionalidad = "";
            $consultaCorredor->bind_param("issi", $dorsal, $nombreCorredor, $nacionalidad, $idEquipo);

            $numEquipos = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $indice => $equipo) {
                /* El JSON no tiene identificador numérico de equipo: se usa su posición (1, 2, 3...) */
                $idEquipo = $indice + 1;
                $codigoUCI = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $consultaEquipo->execute();
                $numEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombreCorredor = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $consultaCorredor->execute();
                    $numCorredores++;
                }
            }
            $consultaEquipo->close();
            $consultaCorredor->close();

            return "Se han cargado $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        try {
            $sentenciaSQL = $this->leerScriptSQL("insertarAbandono.sql");

            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $consulta = $conexion->prepare($sentenciaSQL);
            $dorsal = 0;
            $etapa = 0;
            $motivo = "";
            $consulta->bind_param("iis", $dorsal, $etapa, $motivo);

            $insertados = 0;
            foreach ($xml->etapa as $etapaXML) {
                $etapa = (int) $etapaXML["numero"];
                foreach ($etapaXML->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $consulta->execute();
                    $insertados++;
                }
            }
            $consulta->close();

            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $archivo = false;
            try {
                $archivo = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv.");
                }
                $corredores = [];
                fgetcsv($archivo, 0, ";", "\"", "\\"); /* Se descarta la línea de cabecera */
                while (($fila = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor($fila[0], $fila[1], $fila[2], $fila[3], $fila[4], $fila[5], $fila[6], $fila[7]);
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21: " . $e->getMessage());
            } finally {
                if ($archivo !== false) {
                    fclose($archivo);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        /* Descargar 17 etapas puede superar los 30 segundos por defecto de PHP */
        set_time_limit(600);

        $conexion = null;
        try {
            $sqlVaciar = $this->leerScriptSQL("vaciarClasificacionEtapa.sql");
            $sqlInsertar = $this->leerScriptSQL("insertarClasificacionEtapa.sql");

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);

            $consulta = $conexion->prepare($sqlInsertar);
            $numEtapa = 0;
            $dorsal = 0;
            $posicion = 0;
            $tiempo = 0;
            $bonificacion = 0;
            $penalizacion = 0;
            $consulta->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);

            $insertados = 0;
            $omitidos = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);
                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal <= 0) {
                        /* Registro "Sin datos" de las etapas sin clasificación publicada */
                        $omitidos++;
                        continue;
                    }
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);
                    try {
                        $consulta->execute();
                        $insertados++;
                    } catch (mysqli_sql_exception $e) {
                        /* Dorsal que no existe en la tabla corredores o fila repetida */
                        $omitidos++;
                    }
                }
            }
            $consulta->close();

            return "Clasificaciones cargadas de la etapa 1 a la etapa $etapa: $insertados registros insertados y $omitidos omitidos.";
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $datos = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $conexion = null;
        try {
            $sqlUltima = $this->leerScriptSQL("consultarUltimaEtapa.sql");
            $conexion = $this->conectarBaseDatos();

            $resultado = $conexion->query($sqlUltima);
            $fila = $resultado->fetch_assoc();
            $resultado->free();
            $ultima = (int) ($fila['ultima'] ?? 0);

            if ($ultima > 0) {
                $datos['etapaActual'] = $ultima;
                $datos['infoEtapa'] = $this->obtenerInfoEtapa($conexion, $ultima);
                $datos['etapa'] = $this->obtenerClasificacionEtapaIndividual($conexion, $ultima);
                $datos['general'] = $this->obtenerClasificacionGeneral($conexion, $ultima);
                $datos['equipos'] = $this->obtenerClasificacionEquipos($conexion, $ultima);
            }

            return $datos;
        } catch (Exception $e) {
            throw new Exception($e->getMessage());
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $consulta->bind_param("i", $etapa);
        $consulta->execute();
        $resultado = $consulta->get_result();
        $fila = $resultado->fetch_assoc();
        $consulta->close();

        if ($fila === null) {
            return "";
        }

        $fecha = date("d/m/Y", strtotime($fila['fecha']));
        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $consulta->bind_param("i", $etapa);
        $consulta->execute();
        $resultado = $consulta->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => (int) $fila['posicion'],
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => (string) $fila['ciclista'],
                'nacionalidad' => (string) $fila['nacionalidad'],
                'equipo'       => (string) $fila['equipo'],
                'tiempo'       => (string) $fila['tiempo']
            ];
        }
        $consulta->close();

        return $clasificacion;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    /* El tiempo de cada corredor ya descuenta las bonificaciones y suma las penalizaciones */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $consulta->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $consulta->execute();
        $resultado = $consulta->get_result();

        $clasificacion = [];
        $posicion = 0;
        while ($fila = $resultado->fetch_assoc()) {
            $posicion++;
            $clasificacion[] = [
                'posicion'     => $posicion,
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => (string) $fila['ciclista'],
                'nacionalidad' => (string) $fila['nacionalidad'],
                'equipo'       => (string) $fila['equipo'],
                'tiempo'       => (string) $fila['tiempo_total']
            ];
        }
        $consulta->close();

        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $consulta->bind_param("i", $hastaEtapa);
        $consulta->execute();
        $resultado = $consulta->get_result();

        /* Las filas llegan ordenadas por etapa, equipo y tiempo: se suman los 3 primeros de cada grupo */
        $equipos = [];
        $contadorGrupo = [];
        while ($fila = $resultado->fetch_assoc()) {
            $idEquipo = (int) $fila['id_equipo'];
            $grupo = $fila['etapa'] . "-" . $idEquipo;
            $contadorGrupo[$grupo] = ($contadorGrupo[$grupo] ?? 0) + 1;
            if ($contadorGrupo[$grupo] > 3) {
                continue;
            }
            if (!isset($equipos[$idEquipo])) {
                $equipos[$idEquipo] = [
                    'codigo_uci' => (string) $fila['codigo_uci'],
                    'equipo'     => (string) $fila['equipo'],
                    'segundos'   => 0
                ];
            }
            $equipos[$idEquipo]['segundos'] += (int) $fila['tiempo_segundos'];
        }
        $consulta->close();

        usort($equipos, function (array $a, array $b): int {
            return $a['segundos'] <=> $b['segundos'];
        });

        $clasificacion = [];
        foreach ($equipos as $indice => $equipo) {
            $segundos = $equipo['segundos'];
            $clasificacion[] = [
                'posicion'   => $indice + 1,
                'codigo_uci' => $equipo['codigo_uci'],
                'equipo'     => $equipo['equipo'],
                'tiempo'     => sprintf("%d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }

        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
