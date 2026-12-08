
// ==========================================
// CARGAS SIMULADOR
// ESCOM - IPN
// ==========================================

// Elementos principales

const canvas = document.getElementById("plano");
const ctx = canvas.getContext("2d");

const dimension = document.getElementById("dimension");
const cuadricula = document.getElementById("cuadricula");
const valores = document.getElementById("valores");
const campo = document.getElementById("campo");
const direccion = document.getElementById("direccion");

const obtener = id => document.getElementById(id);

// Variables del simulador

let cargas = [];
let sensores = [];

let cargaSeleccionada = null;
let sensorSeleccionado = null;

let contador = 1;
let contadorSensor = 1;

const ESCALA_BASE = 60;

let escala = ESCALA_BASE;
let zoom = 1;

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2;
const PASO_ZOOM = 0.1;

const radio = 18;
const radioSensor = 9;

const MAX_CARGAS = 50;
const MAX_SENSORES = 10;

const K = 8.99e9;

// Colores del simulador

const COLOR_POSITIVA = "#ef4444";
const COLOR_NEGATIVA = "#0ea5e9";
const COLOR_SENSOR = "#a855f7";
const COLOR_VECTOR_SENSOR = "#c084fc";
const COLOR_FUERZA = "#facc15";
const COLOR_INDIVIDUAL = "#4ade80";

// Posiciones de las etiquetas

const etiquetasOcupadas = [];
const etiquetasPendientes = [];


// ==========================================
// OPCIONES DE FUERZAS ELÉCTRICAS
// ==========================================

const opcionesFuerzas = document.createElement("div");

opcionesFuerzas.innerHTML = `
    <label>
        <input type="checkbox" id="fuerzas">
        Fuerzas eléctricas
    </label>

    <label>
        <input type="checkbox" id="individuales">
        Fuerzas individuales
    </label>
`;

valores.closest("label").after(opcionesFuerzas);

const fuerzas = obtener("fuerzas");
const individuales = obtener("individuales");

individuales.disabled = true;


// Panel de fuerzas

const panelFuerzas = document.createElement("section");

panelFuerzas.innerHTML = `
    <h3>Fuerzas eléctricas</h3>

    <label for="cargaAnalizada">
        Seleccionar carga:
    </label>

    <select id="cargaAnalizada">
        <option value="">Selecciona una carga</option>
    </select>

    <div id="resultadosFuerzas"
         style="margin-top: 15px;">
        No hay cargas para analizar.
    </div>
`;

document.querySelector(".panel").appendChild(panelFuerzas);

const cargaAnalizada = obtener("cargaAnalizada");


// Estilos adicionales

const estilosFuerzas = document.createElement("style");

estilosFuerzas.textContent = `

    .tarjetaFuerza {
        background: #111827;
        border: 1px solid #166534;
        border-radius: 8px;
        padding: 10px;
        margin-bottom: 10px;
        font-size: 12px;
    }

    .tarjetaFuerza strong {
        color: #4ade80;
    }

    .tarjetaFuerza .mediciones span {
        color: #bbf7d0;
    }

    .detalleFuerza {
        border-top: 1px solid #334155;
        padding-top: 10px;
        margin-top: 10px;
        line-height: 1.8;
    }

    .listaFuerzas {
        max-height: none;
        overflow: visible;
    }

    .panel .tarjetaFuerzaNeta {
        border-color: #a16207;
    }

    .panel .tarjetaFuerzaNeta strong {
        color: #facc15;
    }

    .panel .tarjetaFuerzaNeta .mediciones span {
        color: #fde68a;
    }

`;

document.head.appendChild(estilosFuerzas);


// ==========================================
// PLANO CARTESIANO
// ==========================================

// Ajusta el tamaño del canvas

function ajustarCanvas() {

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    dibujar();
}


// Conversión de coordenadas

function pantallaX(x) {

    return canvas.width / 2 + x * escala;
}

function pantallaY(y) {

    return canvas.height / 2 - y * escala;
}


// ==========================================
// CAMPO ELÉCTRICO
// ==========================================

// Calcula el campo eléctrico resultante

function calcularCampo(x, y, excluir = null) {

    let Ex = 0;
    let Ey = 0;

    for (const carga of cargas) {

        if (carga.id === excluir) {
            continue;
        }

        const q = carga.q * 1e-6;

        const dx = x - carga.x;
        const dy = y - carga.y;

        const r = Math.hypot(dx, dy);

        if (r === 0) {

            return {
                x: NaN,
                y: NaN,
                magnitud: NaN
            };
        }

        const factor = K * q / Math.pow(r, 3);

        Ex += factor * dx;
        Ey += factor * dy;
    }

    return {
        x: Ex,
        y: Ey,
        magnitud: Math.hypot(Ex, Ey)
    };
}


// Calcula el ángulo de un vector

function calcularAngulo(x, y) {

    const magnitud = Math.hypot(x, y);

    if (!Number.isFinite(magnitud) ||
        magnitud === 0) {

        return NaN;
    }

    const angulo =
        Math.atan2(y, x) * 180 / Math.PI;

    return (angulo + 360) % 360;
}




// Formatea los resultados numéricos

function formatoMedicion(numero, unidad = "") {

    if (!Number.isFinite(numero)) {
        return "Indefinido";
    }

    if (numero === 0) {
        return "0.00";
    }

    if (unidad === "N" ||
        Math.abs(numero) >= 1000000 ||
        Math.abs(numero) < 0.01) {

        return numero.toExponential(4);
    }

    return numero.toFixed(2);
}



// Formatea un resultado con su unidad

function resultadoUnidad(numero, unidad) {

    return Number.isFinite(numero)
        ? formatoMedicion(numero, unidad) + " " + unidad
        : "Indefinido";
}


// Dibuja las flechas del campo eléctrico

function dibujarFlecha(x, y, angulo, longitud, opacidad) {

    const punta = longitud * 0.28;
    const anchoPunta = longitud * 0.15;

    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(angulo);

    ctx.globalAlpha = opacidad;

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();

    ctx.moveTo(-longitud / 2, 0);
    ctx.lineTo(longitud / 2, 0);

    ctx.moveTo(longitud / 2 - punta, -anchoPunta);
    ctx.lineTo(longitud / 2, 0);
    ctx.lineTo(longitud / 2 - punta, anchoPunta);

    ctx.stroke();

    ctx.restore();
}


// Representa el campo eléctrico

function dibujarCampo() {

    if (!campo.checked || cargas.length === 0) {
        return;
    }

    const separacion = 65;

    const inicioY = dimension.value === "1D"
        ? canvas.height / 2
        : separacion / 2;

    const finY = dimension.value === "1D"
        ? canvas.height / 2
        : canvas.height - separacion / 2;

    for (let px = separacion / 2;
         px < canvas.width;
         px += separacion) {

        for (let py = inicioY;
             py <= finY;
             py += separacion) {

            const x =
                (px - canvas.width / 2) / escala;

            const y =
                (canvas.height / 2 - py) / escala;

            const cerca = cargas.some(carga =>

                Math.hypot(
                    x - carga.x,
                    y - carga.y
                ) < 0.75
            );

            if (cerca) {
                continue;
            }

            const E = calcularCampo(x, y);

            if (!Number.isFinite(E.magnitud) ||
                E.magnitud < 1e-9) {

                continue;
            }

            const angulo = Math.atan2(-E.y, E.x);

            const intensidad =
                E.magnitud / (E.magnitud + 500);

            const longitud = direccion.checked
                ? 40
                : 28 + intensidad * 20;

            const opacidad = direccion.checked
                ? 1
                : 0.08 + intensidad * 0.92;

            dibujarFlecha(
                px,
                py,
                angulo,
                longitud,
                opacidad
            );
        }
    }
}


// Dibuja el plano cartesiano

function dibujarPlano() {

    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    const centroX = canvas.width / 2;
    const centroY = canvas.height / 2;

    if (cuadricula.checked) {

        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1;

        ctx.beginPath();

        for (let x = centroX % escala;
             x < canvas.width;
             x += escala) {

            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
        }

        for (let y = centroY % escala;
             y < canvas.height;
             y += escala) {

            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
        }

        ctx.stroke();
    }

    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(0, centroY);
    ctx.lineTo(canvas.width, centroY);

    if (dimension.value === "2D") {

        ctx.moveTo(centroX, 0);
        ctx.lineTo(centroX, canvas.height);
    }

    ctx.stroke();
}


// Numera los ejes cartesianos

function dibujarNumeracion() {

    const centroX = canvas.width / 2;
    const centroY = canvas.height / 2;

    ctx.save();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px Arial";

    ctx.fillText(
        "x (m)",
        canvas.width - 45,
        centroY - 10
    );

    if (dimension.value === "2D") {

        ctx.fillText(
            "y (m)",
            centroX + 10,
            20
        );
    }

    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    const limiteX =
        Math.floor(centroX / escala);

    for (let x = -limiteX;
         x <= limiteX;
         x++) {

        if (x !== 0) {

            ctx.fillText(
                x,
                pantallaX(x),
                centroY + 16
            );
        }
    }

    if (dimension.value === "2D") {

        const limiteY =
            Math.floor(centroY / escala);

        ctx.textAlign = "right";

        for (let y = -limiteY;
             y <= limiteY;
             y++) {

            if (y !== 0) {

                ctx.fillText(
                    y,
                    centroX - 8,
                    pantallaY(y) + 4
                );
            }
        }
    }

    ctx.textAlign = "right";

    ctx.fillText(
        "0",
        centroX - 8,
        centroY + 16
    );

    ctx.restore();
}


// ==========================================
// ETIQUETAS Y PREVENCIÓN DE SUPERPOSICIONES
// ==========================================

// Reserva un espacio dentro del plano

function reservarEspacio(x, y, ancho, alto) {

    etiquetasOcupadas.push({
        x: x,
        y: y,
        ancho: ancho,
        alto: alto
    });
}


// Reserva el espacio de las cargas y sensores

function reservarObjetos() {

    for (const carga of cargas) {

        reservarEspacio(
            pantallaX(carga.x),
            pantallaY(carga.y),
            radio * 2 + 12,
            radio * 2 + 12
        );
    }

    for (const sensor of sensores) {

        reservarEspacio(
            pantallaX(sensor.x),
            pantallaY(sensor.y),
            radioSensor * 2 + 10,
            radioSensor * 2 + 10
        );
    }

    // Reserva el espacio de las herramientas,
    // el zoom y la leyenda visible

    const rectCanvas =
        canvas.getBoundingClientRect();

    const elementos = [
        document.querySelector(".herramientas"),
        document.querySelector(".controlesZoom"),
        obtener("leyendaPlano")
    ];

    for (const elemento of elementos) {

        if (!elemento || elemento.hidden) {
            continue;
        }

        const rect =
            elemento.getBoundingClientRect();

        if (rect.width === 0 ||
            rect.height === 0) {

            continue;
        }

        reservarEspacio(

            rect.left - rectCanvas.left +
                rect.width / 2,

            rect.top - rectCanvas.top +
                rect.height / 2,

            rect.width + 8,

            rect.height + 8

        );
    }
}


// Programa una etiqueta para dibujarla al final

function agregarEtiqueta(
    texto,
    x,
    y,
    color,
    prioridad = 1,
    origen = null
) {

    etiquetasPendientes.push({
        texto: texto,
        x: x,
        y: y,
        color: color,
        prioridad: prioridad,
        origen: origen
    });
}


// Comprueba si una etiqueta se superpone

function etiquetaOcupada(x, y, ancho, alto) {

    return etiquetasOcupadas.some(e =>

        Math.abs(x - e.x) <
            (ancho + e.ancho) / 2 + 4 &&

        Math.abs(y - e.y) <
            (alto + e.alto) / 2 + 4
    );
}


// Dibuja etiquetas de uno o varios renglones

function dibujarEtiqueta(
    texto,
    x,
    y,
    color,
    origen = null
) {

    ctx.save();

    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lineas = texto.split("\n");

    const alturaLinea = 18;

    const ancho = Math.max(
        ...lineas.map(
            linea => ctx.measureText(linea).width
        )
    ) + 16;

    const alto = lineas.length * alturaLinea + 8;

    if (ancho + 8 > canvas.width ||
        alto + 8 > canvas.height) {

        ctx.restore();
        return;
    }

    let posicion = null;

    const pasoY = alto + 8;
    const pasoX = ancho + 8;

    // Busca una posición libre cerca del objeto

    const desplazamientos = [

        [0, 0],

        [0, -pasoY],
        [0, pasoY],

        [pasoX, 0],
        [-pasoX, 0],

        [pasoX, -pasoY],
        [-pasoX, -pasoY],

        [pasoX, pasoY],
        [-pasoX, pasoY],

        [0, -pasoY * 2],
        [0, pasoY * 2],

        [pasoX * 2, 0],
        [-pasoX * 2, 0]

    ];

    for (const desplazamiento of desplazamientos) {

        const px = Math.max(

            ancho / 2 + 4,

            Math.min(
                canvas.width - ancho / 2 - 4,
                x + desplazamiento[0]
            )
        );

        const py = Math.max(

            alto / 2 + 4,

            Math.min(
                canvas.height - alto / 2 - 4,
                y + desplazamiento[1]
            )
        );

        if (!etiquetaOcupada(
            px,
            py,
            ancho,
            alto
        )) {

            posicion = {
                x: px,
                y: py
            };

            break;
        }
    }

    // Evita saturar el plano

    if (!posicion) {

        ctx.restore();
        return;
    }

    const px = posicion.x;
    const py = posicion.y;

    reservarEspacio(
        px,
        py,
        ancho,
        alto
    );

    // Conecta las etiquetas de los sensores
    // con su posición dentro del plano

    if (origen) {

        const dx = origen.x - px;
        const dy = origen.y - py;

        const factor = Math.max(
            Math.abs(dx) / (ancho / 2),
            Math.abs(dy) / (alto / 2)
        );

        if (factor > 1) {

            const finalX = px + dx / factor;
            const finalY = py + dy / factor;

            const distancia = Math.hypot(
                finalX - origen.x,
                finalY - origen.y
            );

            if (distancia > radioSensor) {

                const inicioX = origen.x +
                    (finalX - origen.x) /
                    distancia * radioSensor;

                const inicioY = origen.y +
                    (finalY - origen.y) /
                    distancia * radioSensor;

                ctx.strokeStyle = color;
                ctx.lineWidth = 1;

                ctx.setLineDash([3, 3]);

                ctx.beginPath();

                ctx.moveTo(inicioX, inicioY);

                ctx.lineTo(finalX, finalY);

                ctx.stroke();

                ctx.setLineDash([]);
            }
        }
    }

    // Fondo oscuro

    ctx.fillStyle = "rgba(8, 12, 20, 0.96)";

    ctx.beginPath();

    ctx.roundRect(
        px - ancho / 2,
        py - alto / 2,
        ancho,
        alto,
        6
    );

    ctx.fill();

    // Borde de color

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;

    ctx.stroke();

    // Dibuja los renglones del texto

    ctx.fillStyle = color;

    lineas.forEach((linea, i) => {

        const posicionY =
            py - (lineas.length - 1)
            * alturaLinea / 2
            + i * alturaLinea;

        ctx.fillText(
            linea,
            px,
            posicionY
        );
    });

    ctx.restore();
}


// Dibuja las etiquetas por prioridad

function dibujarEtiquetasPendientes() {

    etiquetasPendientes.sort(
        (a, b) => a.prioridad - b.prioridad
    );

    for (const etiqueta of etiquetasPendientes) {

        dibujarEtiqueta(

            etiqueta.texto,

            etiqueta.x,

            etiqueta.y,

            etiqueta.color,

            etiqueta.origen

        );
    }
}


// ==========================================
// VALIDACIONES
// ==========================================

function mostrarMensaje(texto) {

    obtener("mensaje").textContent = texto;
}


// Verifica si una posición está ocupada

function posicionOcupada(x, y, id = null) {

    return cargas.some(carga =>

        carga.id !== id &&

        Math.hypot(
            carga.x - x,
            carga.y - y
        ) < 0.6
    );
}


// Verifica la posición de los sensores

function sensorOcupado(x, y, id = null) {

    return sensores.some(sensor =>

        sensor.id !== id &&

        Math.hypot(
            sensor.x - x,
            sensor.y - y
        ) < 0.3
    );
}


// Verifica los límites del plano

function posicionValida(x, y, margen = radio) {

    const px = pantallaX(x);
    const py = pantallaY(y);

    return (
        px >= margen &&
        px <= canvas.width - margen &&
        py >= margen &&
        py <= canvas.height - margen
    );
}


// Busca una posición disponible

function buscarPosicion(esSensor = false) {

    const limiteX = Math.floor(
        (canvas.width / 2 - 30) / escala
    );

    const limiteY = dimension.value === "1D"
        ? 0
        : Math.max(
            0,
            Math.floor(
                (canvas.height / 2 - 100) / escala
            )
        );

    for (let y = 0; y <= limiteY; y++) {

        for (const py of [y, -y]) {

            for (let x = 0; x <= limiteX; x++) {

                for (const px of [x, -x]) {

                    if (!posicionValida(
                        px,
                        py,
                        esSensor ? radioSensor : radio
                    )) {

                        continue;
                    }

                    if (posicionOcupada(px, py)) {
                        continue;
                    }

                    if (esSensor &&
                        sensorOcupado(px, py)) {

                        continue;
                    }

                    return {
                        x: px,
                        y: py
                    };
                }
            }
        }
    }

    return null;
}


// ==========================================
// CARGAS ELÉCTRICAS
// ==========================================

// Agrega una carga

function agregarCarga(signo) {

    if (cargas.length >= MAX_CARGAS) {

        mostrarMensaje(
            "Límite de 50 cargas alcanzado."
        );

        return;
    }

    const posicion = buscarPosicion();

    if (!posicion) {

        mostrarMensaje(
            "No hay espacio disponible para otra carga."
        );

        return;
    }

    cargas.push({
        id: contador++,
        q: signo,
        x: posicion.x,
        y: posicion.y
    });

    mostrarMensaje("");

    dibujar();
}


// Elimina una carga

function eliminarCarga(id) {

    cargas = cargas.filter(
        carga => carga.id !== id
    );

    cargaSeleccionada = null;

    mostrarMensaje("");

    dibujar();
}


// Modifica los datos de una carga

function modificarCarga(id, propiedad, valor) {

    const carga = cargas.find(
        c => c.id === id
    );

    if (!carga) {
        return;
    }

    const numero = Number(valor);

    if (valor.trim() === "" ||
        !Number.isFinite(numero)) {

        dibujar();

        mostrarMensaje(
            "Ingresa un número válido."
        );

        return;
    }

    if (propiedad === "q") {

        if (numero === 0) {

            dibujar();

            mostrarMensaje(
                "La carga debe ser distinta de cero."
            );

            return;
        }

        if (!Number.isFinite(K * numero * 1e-6)) {

            dibujar();

            mostrarMensaje(
                "El valor de la carga es demasiado grande."
            );

            return;
        }

        carga.q = numero;

        mostrarMensaje("");

        dibujar();

        return;
    }

    const nuevaX = propiedad === "x"
        ? numero
        : carga.x;

    const nuevaY = dimension.value === "1D"
        ? 0
        : propiedad === "y"
            ? numero
            : carga.y;

    if (!posicionValida(nuevaX, nuevaY)) {

        dibujar();

        mostrarMensaje(
            "La posición está fuera del plano."
        );

        return;
    }

    if (posicionOcupada(nuevaX, nuevaY, id)) {

        dibujar();

        mostrarMensaje(
            "La posición está ocupada por otra carga."
        );

        return;
    }

    carga.x = nuevaX;
    carga.y = nuevaY;

    mostrarMensaje("");

    dibujar();
}


// Dibuja una carga eléctrica

function dibujarCarga(carga) {

    const x = pantallaX(carga.x);
    const y = pantallaY(carga.y);

    ctx.save();

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        radio,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = carga.q > 0
        ? COLOR_POSITIVA
        : COLOR_NEGATIVA;

    ctx.fill();

    // Resalta la carga seleccionada

    if (fuerzas.checked &&
        Number(cargaAnalizada.value) === carga.id) {

        ctx.strokeStyle = COLOR_FUERZA;
        ctx.lineWidth = 3;

        ctx.stroke();
    }

    ctx.fillStyle = "white";
    ctx.font = "bold 25px Arial";

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
        carga.q > 0 ? "+" : "−",
        x,
        y
    );

    ctx.restore();

    // Etiqueta de la carga

    if (valores.checked) {

        agregarEtiqueta(

            "q" + carga.id + " = " +
                carga.q + " µC",

            x,

            y + 40,

            "#e2e8f0",

            0

        );
    }
}


// Actualiza los contadores

function actualizarContador() {

    const positivas = cargas.filter(
        carga => carga.q > 0
    ).length;

    const negativas = cargas.filter(
        carga => carga.q < 0
    ).length;

    obtener("contadorCargas").textContent =
        "Cargas: " + cargas.length +
        " / " + MAX_CARGAS;

    obtener("resumenCargas").textContent =
        positivas + " positivas | " +
        negativas + " negativas";

    obtener("progresoCargas").style.width =
        cargas.length / MAX_CARGAS * 100 + "%";

    obtener("positiva").disabled =
        cargas.length >= MAX_CARGAS;

    obtener("negativa").disabled =
        cargas.length >= MAX_CARGAS;
}


// Actualiza las tarjetas de cargas

function actualizarLista() {

    const lista = obtener("listaCargas");

    const desplazamiento = lista.scrollTop;

    lista.innerHTML = "";

    actualizarContador();

    if (cargas.length === 0) {

        lista.textContent = "No hay cargas.";

        return;
    }

    cargas.forEach(carga => {

        const tarjeta = document.createElement("div");

        tarjeta.className = "tarjetaCarga";

        const color = carga.q > 0
            ? COLOR_POSITIVA
            : COLOR_NEGATIVA;

        tarjeta.innerHTML = `

            <div class="encabezadoCarga">

                <strong style="color: ${color}">
                    Carga q${carga.id}
                </strong>

                <button
                    class="eliminarCarga"
                    title="Eliminar carga"
                    onclick="eliminarCarga(${carga.id})">
                    X
                </button>

            </div>

            <div class="datosCarga">

                <label>
                    q (µC)

                    <input
                        type="number"
                        step="any"
                        value="${carga.q}"
                        onchange="modificarCarga(
                            ${carga.id}, 'q', this.value
                        )">
                </label>

                <label>
                    x (m)

                    <input
                        type="number"
                        step="any"
                        value="${carga.x.toFixed(2)}"
                        onchange="modificarCarga(
                            ${carga.id}, 'x', this.value
                        )">
                </label>

                <label>
                    y (m)

                    <input
                        type="number"
                        step="any"
                        value="${carga.y.toFixed(2)}"

                        ${dimension.value === "1D"
                            ? "disabled" : ""}

                        onchange="modificarCarga(
                            ${carga.id}, 'y', this.value
                        )">
                </label>

            </div>
        `;

        lista.appendChild(tarjeta);
    });

    lista.scrollTop = desplazamiento;
}


// ==========================================
// SENSORES DE CAMPO ELÉCTRICO
// ==========================================

// Agrega un sensor

function agregarSensor() {

    if (sensores.length >= MAX_SENSORES) {

        mostrarMensaje(
            "Límite de 10 sensores alcanzado."
        );

        return;
    }

    const posicion = buscarPosicion(true);

    if (!posicion) {

        mostrarMensaje(
            "No hay espacio disponible para otro sensor."
        );

        return;
    }

    sensores.push({
        id: contadorSensor++,
        x: posicion.x,
        y: posicion.y
    });

    mostrarMensaje("");

    dibujar();
}


// Elimina un sensor

function eliminarSensor(id) {

    sensores = sensores.filter(
        sensor => sensor.id !== id
    );

    sensorSeleccionado = null;

    mostrarMensaje("");

    dibujar();
}


// Modifica las coordenadas de un sensor

function modificarSensor(id, eje, valor) {

    const sensor = sensores.find(
        s => s.id === id
    );

    if (!sensor) {
        return;
    }

    const numero = Number(valor);

    if (valor.trim() === "" ||
        !Number.isFinite(numero)) {

        dibujar();

        mostrarMensaje(
            "Ingresa una coordenada válida."
        );

        return;
    }

    const nuevaX = eje === "x"
        ? numero
        : sensor.x;

    const nuevaY = dimension.value === "1D"
        ? 0
        : eje === "y"
            ? numero
            : sensor.y;

    if (!posicionValida(
        nuevaX,
        nuevaY,
        radioSensor
    )) {

        dibujar();

        mostrarMensaje(
            "El sensor está fuera del plano."
        );

        return;
    }

    if (sensorOcupado(
        nuevaX,
        nuevaY,
        id
    )) {

        dibujar();

        mostrarMensaje(
            "La posición está ocupada por otro sensor."
        );

        return;
    }

    sensor.x = nuevaX;
    sensor.y = nuevaY;

    mostrarMensaje("");

    dibujar();
}


// Calcula las mediciones del sensor

function medirSensor(sensor) {

    const E = calcularCampo(
        sensor.x,
        sensor.y
    );

    return {
        x: E.x,
        y: E.y,
        magnitud: E.magnitud,
        angulo: calcularAngulo(E.x, E.y)
    };
}


// ==========================================
// REPRESENTACIÓN DE VECTORES
// ==========================================

function dibujarVector(

    x,
    y,
    vector,
    color,
    longitud,
    grosor = 3.5,
    discontinuo = false

) {

    if (!Number.isFinite(vector.magnitud) ||
        vector.magnitud === 0) {

        return;
    }

    const angulo =
        Math.atan2(-vector.y, vector.x);

    const punta =
        Math.min(12, longitud * 0.3);

    const anchoPunta =
        punta * 0.6;

    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(angulo);

    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (discontinuo) {

        ctx.setLineDash([6, 5]);
    }

    ctx.beginPath();

    ctx.moveTo(0, 0);
    ctx.lineTo(longitud, 0);

    ctx.stroke();

    ctx.setLineDash([]);

    ctx.beginPath();

    ctx.moveTo(
        longitud - punta,
        -anchoPunta
    );

    ctx.lineTo(
        longitud,
        0
    );

    ctx.lineTo(
        longitud - punta,
        anchoPunta
    );

    ctx.stroke();

    ctx.restore();
}


// Dibuja el sensor y su vector

function dibujarSensor(sensor) {

    const x = pantallaX(sensor.x);
    const y = pantallaY(sensor.y);

    const E = medirSensor(sensor);

    const intensidad =
        E.magnitud / (E.magnitud + 500);

    const longitud =
        40 + intensidad * 100;

    dibujarVector(

        x,

        y,

        E,

        COLOR_VECTOR_SENSOR,

        longitud

    );

    ctx.save();

    ctx.beginPath();

    ctx.arc(
        x,
        y,
        radioSensor,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = COLOR_SENSOR;

    ctx.fill();

    ctx.strokeStyle = "#d8b4fe";
    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.restore();

    // Agrupa el nombre, la magnitud y
    // el ángulo dentro de una sola etiqueta

    let texto = "Sensor S" + sensor.id;

    if (valores.checked) {

        const magnitud = Number.isFinite(E.magnitud)
            ? formatoMedicion(E.magnitud) + " N/C"
            : "Campo indefinido";

        const angulo = Number.isFinite(E.angulo)
            ? formatoMedicion(E.angulo) + "°"
            : "Ángulo indefinido";

        texto += "\n" + magnitud;

        texto += "\n" + angulo;
    }

    agregarEtiqueta(

        texto,

        x,

        y + (valores.checked ? 56 : 32),

        COLOR_VECTOR_SENSOR,

        1,

        {
            x: x,
            y: y
        }

    );
}


// Actualiza las tarjetas de sensores

function actualizarSensores() {

    const lista = obtener("listaSensores");

    const desplazamiento = lista.scrollTop;

    lista.innerHTML = "";

    obtener("contadorSensores").textContent =
        "Sensores: " + sensores.length +
        " / " + MAX_SENSORES;

    obtener("agregarSensor").disabled =
        sensores.length >= MAX_SENSORES;

    if (sensores.length === 0) {

        lista.textContent = "No hay sensores.";

        return;
    }

    sensores.forEach(sensor => {

        const E = medirSensor(sensor);

        const tarjeta = document.createElement("div");

        tarjeta.className = "tarjetaSensor";

        tarjeta.innerHTML = `

            <div class="encabezadoCarga">

                <strong>Sensor S${sensor.id}</strong>

                <button
                    class="eliminarSensor"
                    title="Eliminar sensor"
                    onclick="eliminarSensor(${sensor.id})">
                    X
                </button>

            </div>

            <div class="datosCarga">

                <label>
                    x (m)

                    <input
                        type="number"
                        step="any"
                        value="${sensor.x.toFixed(2)}"
                        onchange="modificarSensor(
                            ${sensor.id}, 'x', this.value
                        )">
                </label>

                <label>
                    y (m)

                    <input
                        type="number"
                        step="any"
                        value="${sensor.y.toFixed(2)}"

                        ${dimension.value === "1D"
                            ? "disabled" : ""}

                        onchange="modificarSensor(
                            ${sensor.id}, 'y', this.value
                        )">
                </label>

            </div>

            <div class="mediciones">

                <div>
                    Magnitud
                    <span>
                        ${resultadoUnidad(E.magnitud, "N/C")}
                    </span>
                </div>

                <div>
                    Ángulo
                    <span>
                        ${resultadoUnidad(E.angulo, "°")}
                    </span>
                </div>

                <div>
                    Ex
                    <span>
                        ${resultadoUnidad(E.x, "N/C")}
                    </span>
                </div>

                <div>
                    Ey
                    <span>
                        ${resultadoUnidad(E.y, "N/C")}
                    </span>
                </div>

            </div>
        `;

        lista.appendChild(tarjeta);
    });

    lista.scrollTop = desplazamiento;
}


// ==========================================
// LEY DE COULOMB
// ==========================================

// Calcula la fuerza de una carga sobre otra

function calcularFuerza(carga, otraCarga) {

    // Conversión de microcoulombs a coulombs

    const q1 = carga.q * 1e-6;
    const q2 = otraCarga.q * 1e-6;

    // Diferencia entre coordenadas

    const dx = carga.x - otraCarga.x;
    const dy = carga.y - otraCarga.y;

    // Distancia entre las cargas

    const r = Math.hypot(dx, dy);

    const tipo = Math.sign(q1) === Math.sign(q2)
        ? "Repulsión"
        : "Atracción";

    // Evita la división entre cero

    if (r === 0) {

        return {
            origen: otraCarga.id,
            x: NaN,
            y: NaN,
            magnitud: NaN,
            angulo: NaN,
            distancia: r,
            tipo: tipo
        };
    }

    // Ley de Coulomb en forma vectorial

    const factor =
        K * q1 * q2 / Math.pow(r, 3);

    const Fx = factor * dx;
    const Fy = factor * dy;

    return {
        origen: otraCarga.id,
        x: Fx,
        y: Fy,
        magnitud: Math.hypot(Fx, Fy),
        angulo: calcularAngulo(Fx, Fy),
        distancia: r,
        tipo: tipo
    };
}


// Calcula todas las fuerzas sobre una carga

function calcularFuerzasIndividuales(carga) {

    const resultados = [];

    for (const otraCarga of cargas) {

        if (carga.id === otraCarga.id) {
            continue;
        }

        resultados.push(
            calcularFuerza(carga, otraCarga)
        );
    }

    return resultados;
}


// Calcula la fuerza neta

function calcularFuerzaNeta(carga) {

    let Fx = 0;
    let Fy = 0;

    const resultados =
        calcularFuerzasIndividuales(carga);

    // Principio de superposición

    for (const F of resultados) {

        Fx += F.x;
        Fy += F.y;
    }

    return {
        x: Fx,
        y: Fy,
        magnitud: Math.hypot(Fx, Fy),
        angulo: calcularAngulo(Fx, Fy),
        individuales: resultados
    };
}


// Ajusta la longitud visual de las fuerzas

function longitudFuerza(magnitud) {

    const intensidad =
        magnitud / (magnitud + 0.001);

    return 35 + intensidad * 110;
}


// ==========================================
// FUERZAS INDIVIDUALES
// ==========================================

function dibujarFuerzasIndividuales() {

    if (!fuerzas.checked ||
        !individuales.checked) {

        return;
    }

    const id = Number(cargaAnalizada.value);

    const carga = cargas.find(
        c => c.id === id
    );

    if (!carga) {
        return;
    }

    const resultados =
        calcularFuerzasIndividuales(carga);

    const x = pantallaX(carga.x);
    const y = pantallaY(carga.y);

    const direcciones = [];

    for (const F of resultados) {

        if (!Number.isFinite(F.magnitud) ||
            F.magnitud === 0) {

            continue;
        }

        const longitud =
            longitudFuerza(F.magnitud);

        const angulo =
            Math.atan2(-F.y, F.x);

        // Detecta fuerzas con direcciones similares

        let coincidencias = 0;

        for (const anterior of direcciones) {

            const diferencia = Math.abs(

                Math.atan2(

                    Math.sin(angulo - anterior),

                    Math.cos(angulo - anterior)

                )
            );

            if (diferencia < Math.PI / 12) {

                coincidencias++;
            }
        }

        direcciones.push(angulo);

        // Alterna los vectores a ambos lados

        const lado =
            coincidencias % 2 === 0 ? 1 : -1;

        const nivel =
            Math.floor(coincidencias / 2);

        const separacion =
            lado * Math.min(18 + nivel * 14, 74);

        const inicioX =
            x - Math.sin(angulo) * separacion;

        const inicioY =
            y + Math.cos(angulo) * separacion;

        // Conecta visualmente los vectores
        // desplazados con la carga analizada

        if (Math.abs(separacion) > radio) {

            ctx.save();

            ctx.strokeStyle = COLOR_INDIVIDUAL;
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1;

            ctx.setLineDash([3, 4]);

            ctx.beginPath();

            ctx.moveTo(x, y);

            ctx.lineTo(inicioX, inicioY);

            ctx.stroke();

            ctx.restore();
        }

        // Dibuja el vector individual

        dibujarVector(

            inicioX,

            inicioY,

            F,

            COLOR_INDIVIDUAL,

            longitud,

            2.5,

            true

        );

        if (valores.checked) {

            const px =
                inicioX +
                Math.cos(angulo) * longitud;

            const py =
                inicioY +
                Math.sin(angulo) * longitud;

            agregarEtiqueta(

                "F" + F.origen + "→" + carga.id,

                px,

                py + lado * 25,

                COLOR_INDIVIDUAL,

                3

            );
        }
    }
}


// ==========================================
// FUERZAS RESULTANTES
// ==========================================

function dibujarFuerzasNetas() {

    if (!fuerzas.checked) {
        return;
    }

    for (const carga of cargas) {

        const F = calcularFuerzaNeta(carga);

        if (!Number.isFinite(F.magnitud)) {
            continue;
        }

        const x = pantallaX(carga.x);
        const y = pantallaY(carga.y);

        // Indica cuando la fuerza neta es cero

        if (F.magnitud === 0) {

            if (valores.checked) {

                agregarEtiqueta(

                    "F" + carga.id + " = 0 N",

                    x,

                    y - 40,

                    COLOR_FUERZA,

                    2

                );
            }

            continue;
        }

        const longitud =
            longitudFuerza(F.magnitud);

        const angulo =
            Math.atan2(-F.y, F.x);

        // Separa ligeramente las fuerzas opuestas

        const separacion = 5;

        const inicioX =
            x - Math.sin(angulo) * separacion;

        const inicioY =
            y + Math.cos(angulo) * separacion;

        dibujarVector(

            inicioX,

            inicioY,

            F,

            COLOR_FUERZA,

            longitud,

            3.5

        );

        if (valores.checked) {

            const px =
                inicioX +
                Math.cos(angulo) * longitud * 0.65;

            const py =
                inicioY +
                Math.sin(angulo) * longitud * 0.65;

            const desplazamiento =
                Math.cos(angulo) >= 0
                    ? -40
                    : 40;

            agregarEtiqueta(

                "F" + carga.id + " = " +
                    formatoMedicion(F.magnitud, "N") + " N",

                px,

                py + desplazamiento,

                COLOR_FUERZA,

                2

            );
        }
    }
}


// ==========================================
// PANEL DE FUERZAS ELÉCTRICAS
// ==========================================

// Actualiza el selector de cargas

function actualizarSelectorFuerzas() {

    const anterior = cargaAnalizada.value;

    cargaAnalizada.innerHTML = "";

    const opcionInicial =
        document.createElement("option");

    opcionInicial.value = "";

    opcionInicial.textContent =
        "Selecciona una carga";

    cargaAnalizada.appendChild(opcionInicial);

    for (const carga of cargas) {

        const opcion =
            document.createElement("option");

        opcion.value = carga.id;

        opcion.textContent =
            "Carga q" + carga.id +
            " (" + carga.q + " µC)";

        cargaAnalizada.appendChild(opcion);
    }

    if (cargas.some(
        carga => String(carga.id) === anterior
    )) {

        cargaAnalizada.value = anterior;

    } else if (cargas.length > 0) {

        cargaAnalizada.value = cargas[0].id;
    }

    cargaAnalizada.disabled =
        cargas.length === 0;
}


// Actualiza los resultados de las fuerzas

function actualizarResultadosFuerzas() {

    const resultados =
        obtener("resultadosFuerzas");

    const id =
        Number(cargaAnalizada.value);

    const carga = cargas.find(
        c => c.id === id
    );

    if (!carga) {

        resultados.textContent =
            "No hay cargas para analizar.";

        return;
    }

    const F = calcularFuerzaNeta(carga);

    let contenido = `

        <div class="tarjetaFuerza tarjetaFuerzaNeta">

            <strong>
                Fuerza neta sobre q${carga.id}
            </strong>

            <div class="mediciones">

                <div>
                    Magnitud
                    <span>
                        ${resultadoUnidad(F.magnitud, "N")}
                    </span>
                </div>

                <div>
                    Ángulo
                    <span>
                        ${resultadoUnidad(F.angulo, "°")}
                    </span>
                </div>

                <div>
                    Fx
                    <span>
                        ${resultadoUnidad(F.x, "N")}
                    </span>
                </div>

                <div>
                    Fy
                    <span>
                        ${resultadoUnidad(F.y, "N")}
                    </span>
                </div>

            </div>

        </div>

        <div class="listaFuerzas">
    `;

    if (F.individuales.length === 0) {

        contenido += `

            <p style="font-size: 12px; color: #94a3b8;">
                No existen otras cargas que ejerzan
                una fuerza eléctrica.
            </p>

        `;
    }

    for (const individual of F.individuales) {

        contenido += `

            <div class="tarjetaFuerza">

                <strong>
                    Fuerza de q${individual.origen}
                    sobre q${carga.id}
                </strong>

                <div class="detalleFuerza">

                    Tipo: ${individual.tipo}

                    <br>

                    Distancia:
                    ${resultadoUnidad(
                        individual.distancia, "m"
                    )}

                </div>

                <div class="mediciones">

                    <div>
                        Magnitud
                        <span>
                            ${resultadoUnidad(
                                individual.magnitud, "N"
                            )}
                        </span>
                    </div>

                    <div>
                        Ángulo
                        <span>
                            ${resultadoUnidad(
                                individual.angulo, "°"
                            )}
                        </span>
                    </div>

                    <div>
                        Fx
                        <span>
                            ${resultadoUnidad(
                                individual.x, "N"
                            )}
                        </span>
                    </div>

                    <div>
                        Fy
                        <span>
                            ${resultadoUnidad(
                                individual.y, "N"
                            )}
                        </span>
                    </div>

                </div>

            </div>
        `;
    }

    contenido += "</div>";

    const listaAnterior =
        resultados.querySelector(".listaFuerzas");

    const desplazamiento = listaAnterior
        ? listaAnterior.scrollTop
        : 0;

    resultados.innerHTML = contenido;

    const listaNueva =
        resultados.querySelector(".listaFuerzas");

    if (listaNueva) {

        listaNueva.scrollTop = desplazamiento;
    }
}


// ==========================================
// ACTUALIZACIÓN GENERAL
// ==========================================

function dibujar() {

    // Limpia las etiquetas del dibujo anterior

    etiquetasOcupadas.length = 0;
    etiquetasPendientes.length = 0;

    actualizarSelectorFuerzas();

    dibujarPlano();

    dibujarCampo();

    dibujarNumeracion();

    // Reserva el espacio de los objetos

    reservarObjetos();

    // Representa los vectores

    dibujarFuerzasIndividuales();

    dibujarFuerzasNetas();

    // Dibuja las cargas y sensores

    cargas.forEach(dibujarCarga);

    sensores.forEach(dibujarSensor);

    // Dibuja las etiquetas al final

    dibujarEtiquetasPendientes();

    // Actualiza el panel lateral

    actualizarLista();

    actualizarSensores();

    actualizarResultadosFuerzas();
}


// ==========================================
// MOVIMIENTO DE CARGAS Y SENSORES
// ==========================================

// Detecta la selección de un objeto

canvas.addEventListener(

    "pointerdown",

    function(evento) {

        const rect =
            canvas.getBoundingClientRect();

        const x =
            evento.clientX - rect.left;

        const y =
            evento.clientY - rect.top;

        cargaSeleccionada = null;
        sensorSeleccionado = null;

        sensorSeleccionado =
            [...sensores].reverse().find(

                sensor => Math.hypot(

                    x - pantallaX(sensor.x),

                    y - pantallaY(sensor.y)

                ) <= radioSensor + 4
            );

        if (sensorSeleccionado) {

            canvas.setPointerCapture(
                evento.pointerId
            );

            return;
        }

        cargaSeleccionada = cargas.find(

            carga => Math.hypot(

                x - pantallaX(carga.x),

                y - pantallaY(carga.y)

            ) <= radio
        );

        if (cargaSeleccionada) {

            cargaAnalizada.value =
                cargaSeleccionada.id;

            canvas.setPointerCapture(
                evento.pointerId
            );

            dibujar();
        }
    }
);


// Permite mover cargas y sensores

canvas.addEventListener(

    "pointermove",

    function(evento) {

        if (!cargaSeleccionada &&
            !sensorSeleccionado) {

            return;
        }

        const rect =
            canvas.getBoundingClientRect();

        const margen = sensorSeleccionado
            ? radioSensor
            : radio;

        const x = Math.max(

            margen,

            Math.min(
                canvas.width - margen,
                evento.clientX - rect.left
            )
        );

        const y = Math.max(

            margen,

            Math.min(
                canvas.height - margen,
                evento.clientY - rect.top
            )
        );

        const nuevaX =
            (x - canvas.width / 2) / escala;

        const nuevaY = dimension.value === "1D"
            ? 0
            : (canvas.height / 2 - y) / escala;

        if (sensorSeleccionado) {

            if (!sensorOcupado(
                nuevaX,
                nuevaY,
                sensorSeleccionado.id
            )) {

                sensorSeleccionado.x = nuevaX;
                sensorSeleccionado.y = nuevaY;

                mostrarMensaje("");

                dibujar();
            }

            return;
        }

        if (cargaSeleccionada) {

            if (!posicionOcupada(
                nuevaX,
                nuevaY,
                cargaSeleccionada.id
            )) {

                cargaSeleccionada.x = nuevaX;
                cargaSeleccionada.y = nuevaY;

                mostrarMensaje("");

                dibujar();
            }
        }
    }
);


// Suelta el objeto seleccionado

function soltarObjeto() {

    cargaSeleccionada = null;
    sensorSeleccionado = null;
}

canvas.addEventListener(
    "pointerup",
    soltarObjeto
);

canvas.addEventListener(
    "pointercancel",
    soltarObjeto
);

canvas.addEventListener(
    "lostpointercapture",
    soltarObjeto
);


// ==========================================
// BOTONES PRINCIPALES
// ==========================================

obtener("positiva").onclick = function() {

    agregarCarga(1);
};

obtener("negativa").onclick = function() {

    agregarCarga(-1);
};

obtener("agregarSensor").onclick =
    agregarSensor;


// Reinicia la simulación

obtener("reiniciar").onclick = function() {

    cargas = [];
    sensores = [];

    contador = 1;
    contadorSensor = 1;

    cargaSeleccionada = null;
    sensorSeleccionado = null;

    mostrarMensaje("");

    cambiarZoom(1);
};


// ==========================================
// DIMENSIONES DEL SIMULADOR
// ==========================================

dimension.addEventListener(

    "change",

    function() {

        if (dimension.value === "1D") {

            const ordenadas =
                [...cargas].sort(
                    (a, b) => a.x - b.x
                );

            const limite =
                (canvas.width / 2 - radio) / escala;

            const separacion = 0.600001;

            const espacioNecesario =
                Math.max(0, cargas.length - 1)
                * separacion;

            const sensoresOrdenados =
                [...sensores].sort(
                    (a, b) => a.x - b.x
                );

            const separacionSensor = 0.35;

            const espacioSensores =
                Math.max(0, sensores.length - 1)
                * separacionSensor;

            if (espacioNecesario > limite * 2 ||
                espacioSensores > limite * 2) {

                dimension.value = "2D";

                mostrarMensaje(
                    "No hay suficiente espacio disponible en 1D."
                );

                return;
            }

            const inicio =
                -espacioNecesario / 2;

            ordenadas.forEach(

                (carga, i) => {

                    carga.x =
                        inicio + i * separacion;

                    carga.y = 0;
                }
            );

            const inicioSensores =
                -espacioSensores / 2;

            sensoresOrdenados.forEach(

                (sensor, i) => {

                    sensor.x =
                        inicioSensores +
                        i * separacionSensor;

                    sensor.y = 0;
                }
            );
        }

        cargaSeleccionada = null;
        sensorSeleccionado = null;

        mostrarMensaje("");

        dibujar();
    }
);


// ==========================================
// OPCIONES DE VISUALIZACIÓN
// ==========================================

cuadricula.addEventListener(
    "change",
    dibujar
);

valores.addEventListener(
    "change",
    dibujar
);

campo.addEventListener(

    "change",

    function() {

        direccion.disabled =
            !campo.checked;

        dibujar();
    }
);

direccion.addEventListener(
    "change",
    dibujar
);


// Opciones de fuerzas eléctricas

fuerzas.addEventListener(

    "change",

    function() {

        individuales.disabled =
            !fuerzas.checked;

        dibujar();
    }
);

individuales.addEventListener(
    "change",
    dibujar
);

cargaAnalizada.addEventListener(
    "change",
    dibujar
);


// ==========================================
// CONTROL DEL ZOOM
// ==========================================

const botonAcercar = obtener("acercar");
const botonAlejar = obtener("alejar");
const botonRestablecer = obtener("restablecerZoom");

const nivelZoom = obtener("nivelZoom");


// Actualiza el indicador del zoom

function actualizarIndicadorZoom() {

    nivelZoom.textContent =
        Math.round(zoom * 100) + " %";

    botonAcercar.disabled =
        zoom >= ZOOM_MAX;

    botonAlejar.disabled =
        zoom <= ZOOM_MIN;
}


// Modifica la escala del plano

function cambiarZoom(nuevoZoom) {

    zoom = Math.max(

        ZOOM_MIN,

        Math.min(
            ZOOM_MAX,
            nuevoZoom
        )
    );

    zoom =
        Math.round(zoom * 100) / 100;

    escala =
        ESCALA_BASE * zoom;

    actualizarIndicadorZoom();

    dibujar();
}


// Acerca el plano

botonAcercar.addEventListener(

    "click",

    function() {

        cambiarZoom(
            zoom + PASO_ZOOM
        );
    }
);


// Aleja el plano

botonAlejar.addEventListener(

    "click",

    function() {

        cambiarZoom(
            zoom - PASO_ZOOM
        );
    }
);


// Restablece el zoom

botonRestablecer.addEventListener(

    "click",

    function() {

        cambiarZoom(1);
    }
);


// Permite utilizar la rueda del ratón

canvas.addEventListener(

    "wheel",

    function(evento) {

        evento.preventDefault();

        if (evento.deltaY < 0) {

            cambiarZoom(
                zoom + PASO_ZOOM
            );

        } else if (evento.deltaY > 0) {

            cambiarZoom(
                zoom - PASO_ZOOM
            );
        }

    },

    { passive: false }
);


// ==========================================
// LEYENDA DE COLORES
// ==========================================

const mostrarLeyenda =
    obtener("mostrarLeyenda");

const leyendaPlano =
    obtener("leyendaPlano");


// Muestra u oculta la leyenda

mostrarLeyenda.addEventListener(

    "change",

    function() {

        leyendaPlano.hidden =
            !mostrarLeyenda.checked;

        dibujar();
    }
);


// ==========================================
// INICIALIZACIÓN DEL SIMULADOR
// ==========================================

window.addEventListener(
    "resize",
    ajustarCanvas
);

leyendaPlano.hidden =
    !mostrarLeyenda.checked;

direccion.disabled =
    !campo.checked;

actualizarIndicadorZoom();

ajustarCanvas();
