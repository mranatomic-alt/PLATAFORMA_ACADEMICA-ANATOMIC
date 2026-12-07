/* ==========================================================================
   ANATOMIC — calculadora.js
   Calculadora de puntaje según la matriz de evaluación del Proceso de
   Admisión UNSA 2027 (Resolución R.C.U. N.° 0028-2026). Toda la matriz
   vive en data/matriz-unsa-2027.json (editable desde el panel).
   IMPORTANTE: los valores son PROVISIONALES y deben verificarse con la
   resolución oficial antes de publicar resultados.
   ========================================================================== */
'use strict';

const CALCULADORA = {
  matriz() {
    return A.coleccion('matriz-unsa-2027');
  },

  render(cont) {
    cont.innerHTML = '';
    const matriz = this.matriz();
    this.area = this.area || (matriz.areas && matriz.areas[0] && matriz.areas[0].id);

    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Calculadora de puntaje — UNSA 2027' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Ingresa tus aciertos por curso y obtén tu puntaje según la matriz de evaluación del área elegida.' })
        ),
        A.utils.el('div', { clase: 'aviso-provisional' },
          A.icono('alerta', 18),
          A.utils.el('span', {},
            A.utils.el('strong', { texto: 'PROVISIONAL – verificar con la resolución oficial. ' }),
            'Matriz transcrita de la R.C.U. N.° 0028-2026 (documento adjunto). Penalización por respuesta incorrecta/en blanco: ' +
            (matriz.penalizacion ? `${matriz.penalizacion.respuestaIncorrecta} / ${matriz.penalizacion.respuestaEnBlanco}` : '0 / 0') + ' puntos. Edítala desde el panel si cambia.'
          )
        ),
        A.utils.el('div', { clase: 'tabs', role: 'tablist' },
          (matriz.areas || []).map((area) =>
            A.utils.el('button', {
              clase: 'tab', role: 'tab', 'aria-selected': String(area.id === this.area),
              onclick: () => { this.area = area.id; A.router.mostrar('calculadora'); }
            }, area.nombre)
          )
        ),
        A.utils.el('div', { id: 'calcCuerpo' })
      )
    );
    this.pintarArea();
  },

  pintarArea() {
    const matriz = this.matriz();
    const area = (matriz.areas || []).find((a) => a.id === this.area) || matriz.areas[0];
    const destino = document.getElementById('calcCuerpo');
    destino.innerHTML = '';

    const tabla = A.utils.el('div', {});
    let totalPuntos = 0;

    (area.ejes || []).forEach((eje) => {
      tabla.append(
        A.utils.el('h3', { clase: 'tarjeta__titulo', texto: `${eje.nombre} — ${eje.peso}` })
      );
      (eje.asignaturas || []).forEach((asig) => {
        const fila = A.utils.el('div', { clase: 'calc-fila' },
          A.utils.el('span', { clase: 'nombre', texto: asig.nombre }),
          A.utils.el('input', {
            clase: 'calc-entrada', type: 'number', min: 0, max: asig.preguntas, step: 1,
            value: 0, 'aria-label': `Aciertos de ${asig.nombre} (máx. ${asig.preguntas})`,
            'data-puntos': String(asig.puntajePorPregunta),
            'data-max': String(asig.preguntas),
            oninput: () => recalcular()
          }),
          A.utils.el('span', { clase: 'subtotal', texto: '0 / ' + asig.preguntas })
        );
        tabla.append(fila);
      });
    });

    const resultado = A.utils.el('div', { clase: 'tarjeta texto-centrado', id: 'calcResultado' });
    const recalcular = () => {
      let puntos = 0, aciertos = 0, preguntas = 0;
      tabla.querySelectorAll('.calc-entrada').forEach((inp) => {
        let valor = Math.round(Number(inp.value) || 0);
        if (valor < 0) valor = 0;
        if (valor > Number(inp.dataset.max)) { valor = Number(inp.dataset.max); inp.value = valor; }
        inp.value = valor;
        const subtotal = valor * Number(inp.dataset.puntos);
        inp.closest('.calc-fila').querySelector('.subtotal').textContent =
          `${A.utils.fmtNumero(subtotal, 2)} / ${A.utils.fmtNumero(Number(inp.dataset.max) * Number(inp.dataset.puntos), 2)}`;
        puntos += subtotal;
        aciertos += valor;
        preguntas += Number(inp.dataset.max);
      });
      const maximo = area.puntajeMaximo || 100;
      const pct = maximo ? Math.round((puntos / maximo) * 100) : 0;
      resultado.innerHTML = '';
      resultado.append(
        A.utils.el('div', { clase: 'calc-total' },
          A.utils.el('span', { clase: 'numero', texto: A.utils.fmtNumero(puntos, 2) }),
          A.utils.el('span', { clase: 'texto-secundario', texto: `/ ${A.utils.fmtNumero(maximo, 0)} puntos` })
        ),
        A.utils.el('div', { clase: 'barra', style: 'max-width:420px;margin:8px auto' },
          A.utils.el('div', { clase: 'barra__relleno', style: `width:${Math.min(100, pct)}%` })
        ),
        A.utils.el('p', { clase: 'texto-secundario', texto: `${aciertos} de ${preguntas} aciertos · ${pct}% del puntaje máximo del área ${area.nombre}` }),
        A.utils.el('button', {
          clase: 'btn btn--fantasma btn--compacto',
          onclick: () => { tabla.querySelectorAll('.calc-entrada').forEach((i) => { i.value = 0; }); recalcular(); }
        }, A.icono('refrescar', 16), 'Restablecer')
      );
    };

    destino.append(tabla, resultado);
    recalcular();
  }
};

A.calculadora = CALCULADORA;
A.vistas.calculadora = (cont) => CALCULADORA.render(cont);
