r/**
 * filtro_escoger.js (Versión compatible con Safari Mac y todos los navegadores)
 * En lugar de ocultar con CSS, reconstruye físicamente las opciones del <select>
 * para que NUNCA aparezcan opciones cruzadas.
 */
window.addEventListener('DOMContentLoaded', function () {
    const capaSelect = document.getElementById('id_capa');
    const escogerSelect = document.getElementById('id_escoger');

    if (!capaSelect || !escogerSelect) return;

    // Guardamos una copia en memoria de todas las opciones originales con su grupo
    const todasLasOpciones = [];
    const optgroups = escogerSelect.getElementsByTagName('optgroup');

    for (let g = 0; g < optgroups.length; g++) {
        const grupo = optgroups[g];
        const esProyecto = grupo.label.toUpperCase().includes('PROYECTO');
        const tipoGrupo = esProyecto ? 'PROYECTO' : 'POLITICA';

        for (let o = 0; o < grupo.children.length; o++) {
            const opt = grupo.children[o];
            todasLasOpciones.push({
                valor: opt.value,
                texto: opt.textContent,
                tipo: tipoGrupo
            });
        }
    }

    // Si no había optgroups y eran options planas
    if (todasLasOpciones.length === 0) {
        for (let o = 0; o < escogerSelect.options.length; o++) {
            const opt = escogerSelect.options[o];
            todasLasOpciones.push({
                valor: opt.value,
                texto: opt.textContent,
                tipo: 'PROYECTO' // fallback
            });
        }
    }

    function actualizarDesplegable() {
        const capaSeleccionada = capaSelect.value; // 'PROYECTO' o 'POLITICA'
        const valorActual = escogerSelect.value;

        // Vaciamos el desplegable por completo
        escogerSelect.innerHTML = '';

        // Filtramos SOLO las que corresponden a la capa activa
        const opcionesValidas = todasLasOpciones.filter(item => item.tipo === capaSeleccionada);

        let valorASeleccionar = null;

        opcionesValidas.forEach(item => {
            const nuevaOpcion = document.createElement('option');
            nuevaOpcion.value = item.valor;
            nuevaOpcion.textContent = item.texto;

            if (item.valor === valorActual) {
                nuevaOpcion.selected = true;
                valorASeleccionar = item.valor;
            }

            escogerSelect.appendChild(nuevaOpcion);
        });

        // Si la que estaba antes ya no existe en este grupo, dejamos la primera del nuevo grupo
        if (!valorASeleccionar && opcionesValidas.length > 0) {
            escogerSelect.value = opcionesValidas[0].value;
        }
    }

    // Ejecutar al cargar la página
    actualizarDesplegable();

    // Ejecutar cada vez que el usuario cambie entre PROYECTO y POLÍTICA
    capaSelect.addEventListener('change', actualizarDesplegable);
});
