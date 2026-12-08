
// ==========================================
// VENTANA DE RESULTADOS
// Cargas simulador
// ==========================================

(function () {

    let pestanaActual = "cargas";
    let datosResultados = null;

    // ==========================================
    // ESTILOS DE LA VENTANA
    // ==========================================

    const estilos = document.createElement("style");

    estilos.textContent = `

        #abrirResultados span {
            font-size: 23px;
            font-weight: bold;
        }

        #ventanaResultados {
            width: min(1100px, 92vw);
            max-width: 92vw;
            max-height: 85vh;
            padding: 0;
            border: 1px solid #475569;
            border-radius: 15px;
            background: #111827;
            color: #e2e8f0;
            box-shadow: 0 20px 70px rgba(0,0,0,0.6);
            font-family: Arial, sans-serif;
            box-sizing: border-box;
            overflow: auto;
        }

        #ventanaResultados::backdrop {
            background: rgba(0,0,0,0.75);
            backdrop-filter: blur(4px);
        }

        .resultadosEncabezado {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 22px;
            border-bottom: 1px solid #334155;
            gap: 15px;
        }

        .resultadosEncabezado h2 {
            margin: 0;
            font-size: 24px;
            color: #f8fafc;
        }

        .resultadosEncabezado p {
            margin: 8px 0 0;
            color: #94a3b8;
            font-size: 13px;
        }

        #ventanaResultados button {
            font-family: inherit;
            cursor: pointer;
            transition: background 0.2s;
        }

        .cerrarResultados {
            background: #334155;
            color: white;
            border: none;
            border-radius: 8px;
            padding: 11px 16px;
            font-size: 14px;
        }

        .cerrarResultados:hover {
            background: #475569;
        }

        .resumenResultados {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            padding: 20px 22px;
        }

        .indicadorResultado {
            background: #1e293b;
            border: 1px solid #334155;
            border-radius: 10px;
            padding: 15px;
        }

        .indicadorResultado span {
            display: block;
            color: #94a3b8;
            font-size: 13px;
            margin-bottom: 8px;
        }

        .indicadorResultado strong {
            font-size: 24px;
        }

        .pestanasResultados {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            padding: 0 22px 18px;
        }

        .pestanaResultado {
            background: #1e293b;
            color: #cbd5e1;
            border: 1px solid #334155;
            padding: 11px 16px;
            border-radius: 8px;
            font-size: 13px;
        }

        .pestanaResultado:hover {
            background: #334155;
        }

        .pestanaResultado.activa {
            background: #164e63;
            border-color: #38bdf8;
            color: #e0f2fe;
        }

        /* Fuerzas netas en amarillo */

        .pestanaResultado[data-tab="netas"].activa {
            background: #713f12;
            border-color: #facc15;
            color: #fef9c3;
        }

        /* Fuerzas individuales en verde */

        .pestanaResultado[data-tab="individuales"].activa {
            background: #14532d;
            border-color: #4ade80;
            color: #dcfce7;
        }

        /* Sensores en morado */

        .pestanaResultado[data-tab="sensores"].activa {
            background: #581c87;
            border-color: #a855f7;
            color: #f3e8ff;
        }

        .contenidoResultados {
            padding: 0 22px 22px;
        }

        #tituloTablaResultados {
            font-size: 18px;
            margin: 5px 0 8px;
        }

        #descripcionTablaResultados {
            color: #94a3b8;
            font-size: 13px;
            line-height: 1.5;
            margin-bottom: 18px;
        }

        .contenedorTablaResultados {
            max-height: 340px;
            overflow: auto;
            border: 1px solid #334155;
            border-radius: 9px;
            scrollbar-color: #475569 #111827;
            scrollbar-width: thin;
        }

        .tablaResultados {
            width: 100%;
            border-collapse: collapse;
            white-space: nowrap;
            font-size: 13px;
        }

        .tablaResultados th {
            position: sticky;
            top: 0;
            background: #1e293b;
            color: #cbd5e1;
            padding: 14px;
            text-align: center;
            z-index: 1;
        }

        .tablaResultados td {
            padding: 13px;
            border-top: 1px solid #334155;
            text-align: center;
            font-variant-numeric: tabular-nums;
        }

        .tablaResultados tbody tr:nth-child(even) {
            background: #172033;
        }

        .tablaResultados tbody tr:hover {
            background: #263449;
        }

        /* Colores de los valores */

        .resultadoPositivo {
            color: #ef4444;
            font-weight: bold;
        }

        .resultadoNegativo {
            color: #38bdf8;
            font-weight: bold;
        }

        .resultadoSensor {
            color: #c084fc;
            font-weight: bold;
        }

        .resultadoFuerza {
            color: #4ade80;
            font-weight: bold;
        }

        .resultadoFuerzaNeta {
            color: #facc15;
            font-weight: bold;
        }

        .resultadoVacio {
            padding: 35px;
            color: #94a3b8;
            text-align: center;
        }

        .pieResultados {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            border-top: 1px solid #334155;
            padding: 18px 22px;
        }

        #totalFilasResultados {
            color: #94a3b8;
            font-size: 13px;
        }

        @media (max-width: 650px) {

            .resumenResultados {
                grid-template-columns: 1fr;
            }

            .resultadosEncabezado h2 {
                font-size: 19px;
            }

            .pestanaResultado {
                flex: 1;
            }

        }

    `;

    document.head.appendChild(estilos);


    // ==========================================
    // ESTRUCTURA DE LA VENTANA
    // ==========================================

    const ventana = document.createElement("dialog");

    ventana.id = "ventanaResultados";

    ventana.setAttribute(
        "aria-labelledby",
        "tituloVentanaResultados"
    );

    ventana.innerHTML = `

        <div class="resultadosEncabezado">

            <div>

                <h2 id="tituloVentanaResultados">
                    Resultados de la simulación
                </h2>

                <p>
                    Análisis de cargas, fuerzas y campos eléctricos
                </p>

            </div>

            <button
                id="cerrarResultadosSuperior"
                class="cerrarResultados"
                aria-label="Cerrar resultados">

                ✕

            </button>

        </div>

        <div class="resumenResultados">

            <div class="indicadorResultado">

                <span>Cargas eléctricas</span>

                <strong
                    id="totalCargasResultados"
                    style="color: #38bdf8;">
                    0
                </strong>

            </div>

            <div class="indicadorResultado">

                <span>Sensores eléctricos</span>

                <strong
                    id="totalSensoresResultados"
                    style="color: #c084fc;">
                    0
                </strong>

            </div>

            <div class="indicadorResultado">

                <span>Dimensión</span>

                <strong
                    id="dimensionResultados"
                    style="color: #4ade80;">
                    2D
                </strong>

            </div>

        </div>

        <div class="pestanasResultados">

            <button
                class="pestanaResultado activa"
                data-tab="cargas">

                Cargas eléctricas

            </button>

            <button
                class="pestanaResultado"
                data-tab="netas">

                Fuerzas netas

            </button>

            <button
                class="pestanaResultado"
                data-tab="individuales">

                Fuerzas individuales

            </button>

            <button
                class="pestanaResultado"
                data-tab="sensores">

                Sensores

            </button>

        </div>

        <div class="contenidoResultados">

            <h3 id="tituloTablaResultados"></h3>

            <p id="descripcionTablaResultados"></p>

            <div
                id="contenedorTablaResultados"
                class="contenedorTablaResultados">
            </div>

        </div>

        <div class="pieResultados">

            <span id="totalFilasResultados">
                0 registros
            </span>

            <button
                id="cerrarResultadosInferior"
                class="cerrarResultados">

                Cerrar

            </button>

        </div>

    `;

    document.body.appendChild(ventana);


    // Obtiene los elementos de la ventana

    const elemento = id => document.getElementById(id);


    // ==========================================
    // FORMATO DE VALORES NUMÉRICOS
    // ==========================================

// Formatea los valores numéricos de las tablas

function formatear(numero, columna) {

    if (!Number.isFinite(numero)) {
        return "Indefinido";
    }

    if (numero === 0) {
        return "0.00";
    }

    const esFuerza =
        (pestanaActual === "netas" &&
         columna >= 1 && columna <= 3) ||

        (pestanaActual === "individuales" &&
         columna >= 4 && columna <= 6);

    if (esFuerza ||
        Math.abs(numero) < 0.01 ||
        Math.abs(numero) >= 1000000) {

        return numero.toExponential(4);
    }

    return numero.toFixed(4);
}


    // ==========================================
    // OBTENCIÓN DE DATOS DE LA SIMULACIÓN
    // ==========================================

    function obtenerDatos() {

        const datos = {

            cargas: [],

            netas: [],

            individuales: [],

            sensores: []

        };

        // Obtiene las cargas y sus fuerzas

        for (const carga of cargas) {

            datos.cargas.push([

                "q" + carga.id,

                carga.q,

                carga.q > 0
                    ? "Positiva"
                    : carga.q < 0
                        ? "Negativa"
                        : "Neutra",

                carga.x,

                carga.y

            ]);

            // Calcula la fuerza neta

            const F = calcularFuerzaNeta(carga);

            datos.netas.push([

                "q" + carga.id,

                F.x,

                F.y,

                F.magnitud,

                F.angulo

            ]);

            // Obtiene las fuerzas individuales

            for (const individual of F.individuales) {

                datos.individuales.push([

                    "q" + individual.origen,

                    "q" + carga.id,

                    individual.tipo,

                    individual.distancia,

                    individual.x,

                    individual.y,

                    individual.magnitud,

                    individual.angulo

                ]);

            }

        }

        // Obtiene las mediciones de los sensores

        for (const sensor of sensores) {

            const E = medirSensor(sensor);

            datos.sensores.push([

                "S" + sensor.id,

                sensor.x,

                sensor.y,

                E.x,

                E.y,

                E.magnitud,

                E.angulo

            ]);

        }

        return datos;
    }


    // ==========================================
    // DEFINICIÓN DE LAS TABLAS
    // ==========================================

    function obtenerTabla(tipo) {

        switch (tipo) {

            case "cargas":

                return {

                    titulo: "Cargas eléctricas",

                    descripcion:
                        "Magnitud, signo y posición de las cargas presentes en el plano.",

                    color: "#38bdf8",

                    encabezados: [

                        "Carga",
                        "q (µC)",
                        "Tipo",
                        "x (m)",
                        "y (m)"

                    ],

                    filas: datosResultados.cargas

                };


            case "netas":

                return {

                    titulo: "Fuerzas eléctricas netas",

                    descripcion:
                        "Suma vectorial de todas las fuerzas que actúan sobre cada carga.",

                    color: "#facc15",

                    encabezados: [

                        "Carga",
                        "Fx (N)",
                        "Fy (N)",
                        "|F| (N)",
                        "Ángulo (°)"

                    ],

                    filas: datosResultados.netas

                };


            case "individuales":

                return {

                    titulo: "Fuerzas eléctricas individuales",

                    descripcion:
                        "Fuerza que ejerce cada carga sobre otra mediante la Ley de Coulomb. Se muestran ambos sentidos de cada interacción.",

                    color: "#4ade80",

                    encabezados: [

                        "Origen",
                        "Sobre",
                        "Interacción",
                        "Distancia (m)",
                        "Fx (N)",
                        "Fy (N)",
                        "|F| (N)",
                        "Ángulo (°)"

                    ],

                    filas: datosResultados.individuales

                };


            case "sensores":

                return {

                    titulo: "Sensores de campo eléctrico",

                    descripcion:
                        "Mediciones del campo eléctrico resultante en la posición de cada sensor.",

                    color: "#c084fc",

                    encabezados: [

                        "Sensor",
                        "x (m)",
                        "y (m)",
                        "Ex (N/C)",
                        "Ey (N/C)",
                        "|E| (N/C)",
                        "Ángulo (°)"

                    ],

                    filas: datosResultados.sensores

                };

        }

    }


    // ==========================================
    // COLORES DE LOS RESULTADOS
    // ==========================================

    function claseCelda(fila, columna) {

        // Colores de las cargas eléctricas

        if (pestanaActual === "cargas") {

            if (columna === 0 ||
                columna === 1 ||
                columna === 2) {

                if (fila[1] > 0) {

                    return "resultadoPositivo";
                }

                if (fila[1] < 0) {

                    return "resultadoNegativo";
                }

                return "";
            }

        }

        // Magnitud de la fuerza neta en amarillo

        if (pestanaActual === "netas" &&
            columna === 3) {

            return "resultadoFuerzaNeta";
        }

        // Magnitud de la fuerza individual en verde

        if (pestanaActual === "individuales" &&
            columna === 6) {

            return "resultadoFuerza";
        }

        // Identificador y magnitud del sensor en morado

        if (pestanaActual === "sensores" &&
            (columna === 0 || columna === 5)) {

            return "resultadoSensor";
        }

        return "";
    }


    // ==========================================
    // CONSTRUCCIÓN DE LAS TABLAS
    // ==========================================

    function mostrarTabla() {

        const tablaActual = obtenerTabla(pestanaActual);

        const titulo = elemento("tituloTablaResultados");

        titulo.textContent = tablaActual.titulo;

        titulo.style.color = tablaActual.color;

        elemento("descripcionTablaResultados").textContent =
            tablaActual.descripcion;

        const contenedor =
            elemento("contenedorTablaResultados");

        contenedor.innerHTML = "";


        // Actualiza el contador de registros

        const total = tablaActual.filas.length;

        elemento("totalFilasResultados").textContent =
            total + (total === 1 ? " registro" : " registros");


        // Mensaje cuando no existen resultados

        if (total === 0) {

            const mensaje = document.createElement("div");

            mensaje.className = "resultadoVacio";

            mensaje.textContent =
                "No hay datos disponibles en esta sección.";

            contenedor.appendChild(mensaje);

            return;
        }


        // Crea los encabezados de la tabla

        const tabla = document.createElement("table");

        tabla.className = "tablaResultados";

        const thead = document.createElement("thead");

        const encabezado = document.createElement("tr");

        for (const nombre of tablaActual.encabezados) {

            const th = document.createElement("th");

            th.textContent = nombre;

            encabezado.appendChild(th);

        }

        thead.appendChild(encabezado);

        tabla.appendChild(thead);


        // Crea las filas de resultados

        const tbody = document.createElement("tbody");

        for (const fila of tablaActual.filas) {

            const tr = document.createElement("tr");

            fila.forEach((valor, columna) => {

                const td = document.createElement("td");

                td.className = claseCelda(fila, columna);

                if (valor === null || valor === undefined) {

                    td.textContent = "Indefinido";

                } else {

                    td.textContent = typeof valor === "number"

                        ? formatear(valor, columna)

                        : valor;

                }

                tr.appendChild(td);

            });

            tbody.appendChild(tr);

        }

        tabla.appendChild(tbody);

        contenedor.appendChild(tabla);

        contenedor.scrollTop = 0;

        contenedor.scrollLeft = 0;

    }


    // ==========================================
    // CAMBIO DE PESTAÑAS
    // ==========================================

    function cambiarPestana(tipo) {

        pestanaActual = tipo;

        const botones = ventana.querySelectorAll(
            ".pestanaResultado"
        );

        botones.forEach(boton => {

            const activa = boton.dataset.tab === tipo;

            boton.classList.toggle("activa", activa);

            boton.setAttribute("aria-pressed", activa);

        });

        mostrarTabla();

    }


    // ==========================================
    // APERTURA Y CIERRE DE LA VENTANA
    // ==========================================

    function abrirVentana() {

        datosResultados = obtenerDatos();

        elemento("totalCargasResultados").textContent =
            cargas.length;

        elemento("totalSensoresResultados").textContent =
            sensores.length;

        elemento("dimensionResultados").textContent =
            dimension.value;

        cambiarPestana("cargas");

        ventana.showModal();

    }


    function cerrarVentana() {

        ventana.close();

    }


    // ==========================================
    // EVENTOS DE LOS BOTONES
    // ==========================================

    elemento("abrirResultados").addEventListener(

        "click",

        abrirVentana

    );


    elemento("cerrarResultadosSuperior").addEventListener(

        "click",

        cerrarVentana

    );


    elemento("cerrarResultadosInferior").addEventListener(

        "click",

        cerrarVentana

    );


    // Eventos de las pestañas

    ventana.querySelectorAll(
        ".pestanaResultado"
    ).forEach(boton => {

        boton.addEventListener("click", function () {

            cambiarPestana(boton.dataset.tab);

        });

    });


    // Permite cerrar al pulsar fuera de la ventana

    ventana.addEventListener("click", function (evento) {

        if (evento.target !== ventana) {

            return;
        }

        const rect = ventana.getBoundingClientRect();

        const fuera =

            evento.clientX < rect.left ||

            evento.clientX > rect.right ||

            evento.clientY < rect.top ||

            evento.clientY > rect.bottom;

        if (fuera) {

            cerrarVentana();

        }

    });

})();
