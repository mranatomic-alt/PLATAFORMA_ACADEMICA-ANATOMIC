/* ==========================================================================
   ANATOMIC — simulacros.js
   Simulacros con temporizador, navegación entre preguntas, calificación
   automática y revisión con explicación; más el repositorio de exámenes
   anteriores (con solucionarios y claves) clasificado por año y proceso.
   ========================================================================== */
'use strict';

const SIMULACROS = {
  estado: null, // { simulacro, preguntas, indice, respuestas[], fin, temporizador }

  definiciones() {
    const datos = A.coleccion('examenes');
    return (datos && datos.simulacros) || [];
  },

  examenes() {
    const datos = A.coleccion('examenes');
    return (datos && datos.examenes) || [];
  },

  banco() {
    return A.coleccion('preguntas').preguntas || [];
  },

  render(cont) {
    cont.innerHTML = '';
    const pestana = this.pestana || 'simulacros';
    const lista = A.utils.el('div', { clase: 'tabs', role: 'tablist' });
    ['simulacros', 'examenes'].forEach((p) => {
      lista.append(A.utils.el('button', {
        clase: 'tab', role: 'tab', 'aria-selected': String(pestana === p),
        onclick: () => { this.pestana = p; A.router.mostrar('simulacros'); }
      }, p === 'simulacros' ? 'Simulacros' : 'Repositorio de exámenes'));
    });

    const cuerpo = A.utils.el('div', { id: 'simulacrosCuerpo' });
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Simulacros y exámenes' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Evalúate contra el reloj como en el examen real; revisa tus errores con explicación y consulta el repositorio de exámenes anteriores.' })
        ),
        lista, cuerpo
      )
    );
    if (pestana === 'simulacros') this.pintarSimulacros(cuerpo);
    else this.pintarExamenes(cuerpo);
  },

  /* ---------- Pestaña simulacros ---------- */
  pintarSimulacros(cont) {
    cont.innerHTML = '';
    const defs = this.definiciones();
    if (!defs.length) {
      cont.append(A.vacioNodo({
        titulo: 'No hay simulacros disponibles',
        mensaje: 'El administrador puede crear simulacros desde el panel de administración.',
        textoBoton: 'Volver al inicio',
        accion: () => A.ir('inicio')
      }));
      return;
    }
    const grid = A.utils.el('div', { clase: 'malla' });
    defs.forEach((sim) => {
      const banco = this.bancoFiltrado(sim);
      grid.append(
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover' },
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('div', { clase: 'tarjeta__icono' }, A.icono('reloj')),
            A.utils.el('div', {},
              A.utils.el('h3', { clase: 'tarjeta__titulo', texto: sim.nombre }),
              A.utils.el('p', { clase: 'tarjeta__texto', texto: sim.descripcion || '' })
            )
          ),
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('span', { clase: 'chip chip--cian', texto: `${Math.min(sim.cantidadPreguntas, banco.length)} preguntas` }),
            A.utils.el('span', { clase: 'chip', texto: sim.duracionMinutos + ' min' }),
            (sim.eje || (sim.filtro && sim.filtro.eje)) ? A.utils.el('span', { clase: 'chip chip--piel', texto: sim.eje || sim.filtro.eje }) : null,
            sim.area ? A.utils.el('span', { clase: 'chip chip--piel', texto: 'Área: ' + sim.area }) : null,
            sim.ponderado ? A.utils.el('span', { clase: 'chip', texto: 'Puntaje ponderado /100' }) : null
          ),
          A.utils.el('button', {
            clase: 'btn btn--primario btn--compacto',
            onclick: () => this.comenzar(sim)
          }, A.icono('reproducir', 16), 'Comenzar simulacro')
        )
      );
    });
    cont.append(grid);
  },

  bancoFiltrado(sim) {
    let banco = this.banco();
    if (sim.filtro && sim.filtro.simulacro) {
      /* Simulacro cerrado: solo sus preguntas, en el orden del examen */
      return banco.filter((p) => p.simulacro === sim.filtro.simulacro)
        .sort((a, b) => (a.orden || 0) - (b.orden || 0));
    }
    /* El panel guarda el eje en sim.eje; los JSON de ejemplo, en sim.filtro.eje */
    const eje = ('eje' in sim) ? sim.eje : (sim.filtro && sim.filtro.eje);
    if (eje) {
      banco = banco.filter((p) => p.eje === eje);
    }
    return banco;
  },

  /* ---------- Ejecución del simulacro ---------- */
  comenzar(sim) {
    const banco = this.bancoFiltrado(sim);
    const preguntas = (sim.ordenFijo ? banco : A.utils.barajar(banco)).slice(0, sim.cantidadPreguntas);
    this.estado = {
      simulacro: sim,
      preguntas,
      indice: 0,
      respuestas: new Array(preguntas.length).fill(null),
      inicio: Date.now(),
      limite: Date.now() + sim.duracionMinutos * 60 * 1000,
      temporizador: null
    };

    const cont = document.getElementById('vista-simulacros');
    cont.innerHTML = '';
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion fila-flex' },
          A.utils.el('div', {},
            A.utils.el('h2', { texto: sim.nombre }),
            A.utils.el('p', { clase: 'subtitulo', texto: 'Marca tus respuestas; puedes navegar entre preguntas y finalizar cuando quieras.' })
          ),
          A.utils.el('span', { clase: 'examen__reloj', id: 'simReloj', role: 'timer', 'aria-live': 'off', texto: A.utils.fmtTiempo(sim.duracionMinutos * 60) })
        ),
        A.utils.el('div', { id: 'simCorredor', clase: 'examen' })
      )
    );
    this.temporizar();
    this.pintarPregunta();
  },

  temporizar() {
    if (this.estado.temporizador) clearInterval(this.estado.temporizador);
    this.estado.temporizador = setInterval(() => {
      const restante = (this.estado.limite - Date.now()) / 1000;
      const nodo = document.getElementById('simReloj');
      if (nodo) {
        nodo.textContent = A.utils.fmtTiempo(restante);
        nodo.classList.toggle('urgente', restante < 300);
      }
      if (restante <= 0) {
        clearInterval(this.estado.temporizador);
        A.toast('El tiempo terminó: el simulacro se califica automáticamente.', 'error');
        this.finalizar(true);
      }
    }, 1000);
  },

  pintarPregunta() {
    const est = this.estado;
    const pregunta = est.preguntas[est.indice];
    const destino = document.getElementById('simCorredor');
    destino.innerHTML = '';

    destino.append(
      A.utils.el('div', { clase: 'examen__barra' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: `Pregunta ${est.indice + 1} de ${est.preguntas.length}` }),
        A.utils.el('span', { clase: 'chip', texto: pregunta.curso }),
        pregunta.tema ? A.utils.el('span', { clase: 'chip chip--piel', texto: pregunta.tema }) : null
      ),
      A.utils.el('article', { clase: 'pregunta' },
        A.utils.el('p', { clase: 'pregunta__enunciado', texto: pregunta.enunciado }),
        A.utils.el('div', { clase: 'alternativas', role: 'group' },
          pregunta.alternativas.map((texto, i) =>
            A.utils.el('button', {
              clase: 'alternativa',
              'aria-pressed': String(est.respuestas[est.indice] === i),
              onclick: () => {
                est.respuestas[est.indice] = i;
                this.pintarPregunta();
                this.pintarGrilla();
              }
            },
              A.utils.el('span', { clase: 'alternativa__letra', texto: 'ABCDE'[i] }),
              A.utils.el('span', { texto })
            )
          )
        )
      ),
      A.utils.el('div', { clase: 'examen__nav' },
        A.utils.el('button', {
          clase: 'btn btn--fantasma btn--compacto',
          onclick: () => { if (est.indice > 0) { est.indice--; this.pintarPregunta(); this.pintarGrilla(); } }
        }, '← Anterior'),
        A.utils.el('button', {
          clase: 'btn btn--fantasma btn--compacto',
          onclick: () => { if (est.indice < est.preguntas.length - 1) { est.indice++; this.pintarPregunta(); this.pintarGrilla(); } }
        }, 'Siguiente →'),
        A.utils.el('button', {
          clase: 'btn btn--primario btn--compacto empuje',
          onclick: async () => {
            const sinResponder = est.respuestas.filter((r) => r === null).length;
            if (sinResponder && !(await A.confirmar(`Tienes ${sinResponder} preguntas sin responder. ¿Finalizar de todos modos?`))) return;
            this.finalizar(false);
          }
        }, 'Finalizar ', A.icono('check', 16))
      ),
      A.utils.el('div', { clase: 'examen__grilla', id: 'simGrilla', 'aria-label': 'Mapa de preguntas' })
    );
    this.pintarGrilla();
  },

  pintarGrilla() {
    const est = this.estado;
    const grilla = document.getElementById('simGrilla');
    if (!grilla) return;
    grilla.innerHTML = '';
    est.preguntas.forEach((_, i) => {
      grilla.append(A.utils.el('button', {
        clase: 'nodo-pregunta' + (est.respuestas[i] !== null ? ' respondida' : '') + (i === est.indice ? ' actual' : ''),
        'aria-label': 'Ir a la pregunta ' + (i + 1),
        onclick: () => { est.indice = i; this.pintarPregunta(); this.pintarGrilla(); }
      }, String(i + 1)));
    });
  },

  /* ---------- Calificación ---------- */
  finalizar(porTiempo) {
    clearInterval(this.estado.temporizador);
    const est = this.estado;
    const duracion = Math.round((Date.now() - est.inicio) / 1000);
    const aciertos = est.preguntas.reduce((suma, p, i) =>
      suma + (est.respuestas[i] === p.correcta ? 1 : 0), 0);
    const total = est.preguntas.length;
    const pct = total ? Math.round((aciertos / total) * 100) : 0;
    /* Puntaje ponderado (matriz UNSA): suma del valor de cada pregunta acertada */
    const ponderado = est.simulacro.ponderado && est.preguntas.every((p) => typeof p.valor === 'number');
    const puntaje = ponderado
      ? est.preguntas.reduce((s, p, i) => s + (est.respuestas[i] === p.correcta ? p.valor : 0), 0)
      : null;
    const puntajeMax = ponderado ? est.preguntas.reduce((s, p) => s + p.valor, 0) : null;

    const detalle = est.preguntas.map((p, i) => ({
      preguntaId: p.id,
      curso: p.curso,
      correcto: est.respuestas[i] === p.correcta,
      respondida: est.respuestas[i] !== null
    }));

    if (A.usuario) {
      const intentos = A.al.obtener(A.claves.intentos(A.usuario.id), []);
      intentos.unshift({
        id: A.utils.uid(),
        tipo: 'simulacro',
        simulacroId: est.simulacro.id,
        simulacroNombre: est.simulacro.nombre,
        fecha: new Date().toISOString(),
        aciertos, total,
        puntaje: ponderado ? Math.round(puntaje * 1000) / 1000 : undefined,
        duracionSeg: duracion,
        detalle
      });
      A.al.guardar(A.claves.intentos(A.usuario.id), intentos.slice(0, 80));
    }

    let frase = 'Sigue practicando: cada simulacro cuenta.';
    if (pct >= 80) frase = '¡Excelente! Vas con nivel de ingreso.';
    else if (pct >= 60) frase = '¡Buen trabajo! Ajusta los detalles y llegarás.';
    const vistaDetalle = porTiempo ? 'El tiempo se agotó.' : 'Finalizado por ti.';

    const cont = document.getElementById('vista-simulacros');
    cont.innerHTML = '';
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('div', { clase: 'resultado-examen' },
          A.utils.el('div', { clase: 'mascota mascota--mediana' },
            A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
          A.utils.el('p', { clase: 'puntaje', texto: `${aciertos}/${total}` }),
          ponderado ? A.utils.el('p', { clase: 'chip chip--cian', style: 'font-size:1.05rem;padding:8px 16px;width:fit-content;margin:6px auto', texto: `Puntaje: ${puntaje.toFixed(3)} / ${Math.round(puntajeMax)} puntos` }) : null,
          A.utils.el('p', { texto: `${pct}% de aciertos · ${A.utils.fmtTiempo(duracion)} · ${vistaDetalle}` }),
          A.utils.el('p', { texto: frase }),
          !A.usuario ? A.utils.el('p', { clase: 'texto-tenue', texto: 'Inicia sesión para conservar tu historial en estadísticas.' }) : null,
          A.utils.el('div', { clase: 'fila-flex', style: 'justify-content:center' },
            A.utils.el('button', { clase: 'btn btn--primario', onclick: () => this.comenzar(est.simulacro) }, 'Repetir'),
            A.utils.el('button', { clase: 'btn btn--fantasma', onclick: () => A.router.mostrar('simulacros') }, 'Volver')
          )
        ),
        A.utils.el('section', {},
          A.utils.el('h3', { texto: 'Revisión con explicación' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Respuesta correcta en verde; tu respuesta equivocada en rojo.' }),
          this.revision(est)
        )
      )
    );
    window.scrollTo({ top: 0 });
  },

  /* Bloque de revisión de cada pregunta. */
  revision(est) {
    const cont = A.utils.el('div', { clase: 'examen' });
    est.preguntas.forEach((p, i) => {
      const mia = est.respuestas[i];
      const acierto = mia === p.correcta;
      cont.append(
        A.utils.el('article', { clase: 'pregunta' },
          A.utils.el('div', { clase: 'pregunta__meta' },
            A.utils.el('span', { clase: 'chip ' + (acierto ? 'chip--exito' : 'chip--error'), texto: acierto ? 'Correcta' : 'Incorrecta' }),
            A.utils.el('span', { clase: 'chip', texto: p.curso }),
            A.utils.el('span', { clase: 'chip chip--piel', texto: p.tema || '' })
          ),
          A.utils.el('p', { clase: 'pregunta__enunciado', texto: (i + 1) + '. ' + p.enunciado }),
          A.utils.el('div', { clase: 'alternativas' },
            p.alternativas.map((texto, j) => {
              const clases = [];
              if (j === p.correcta) clases.push('correcta');
              else if (j === mia) clases.push('incorrecta');
              return A.utils.el('div', {
                clase: 'alternativa ' + clases.join(' '),
                'aria-pressed': String(j === mia)
              },
                A.utils.el('span', { clase: 'alternativa__letra', texto: 'ABCDE'[j] }),
                A.utils.el('span', { texto }));
            })
          ),
          A.utils.el('div', { clase: 'retroalimentacion' + (acierto ? '' : ' retroalimentacion--error') },
            A.utils.el('strong', { texto: 'Explicación: ' }),
            A.utils.el('span', { texto: p.explicacion || '—' })
          )
        )
      );
    });
    return cont;
  },

  /* ---------- Pestaña repositorio de exámenes ---------- */
  pintarExamenes(cont) {
    cont.innerHTML = '';
    const examenes = this.examenes();
    const filtros = A.utils.el('div', { clase: 'fila-flex' },
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'examAnio' }, 'Año'),
        A.utils.el('select', { clase: 'entrada', id: 'examAnio' },
          A.utils.el('option', { value: '', texto: 'Todos los años' }),
          [...new Set(examenes.map((e) => e.anio))].sort((a, b) => b - a)
            .map((a) => A.utils.el('option', { value: a, texto: a }))
        )
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'examProceso' }, 'Proceso'),
        A.utils.el('select', { clase: 'entrada', id: 'examProceso' },
          A.utils.el('option', { value: '', texto: 'Todos los procesos' }),
          [...new Set(examenes.map((e) => e.proceso))].sort()
            .map((p) => A.utils.el('option', { value: p, texto: p }))
        )
      )
    );

    const lista = A.utils.el('div', { id: 'examenesLista', clase: 'malla malla--ancha' });
    const aplicar = () => {
      const anio = document.getElementById('examAnio').value;
      const proceso = document.getElementById('examProceso').value;
      lista.innerHTML = '';
      let visibles = examenes;
      if (anio) visibles = visibles.filter((e) => String(e.anio) === String(anio));
      if (proceso) visibles = visibles.filter((e) => e.proceso === proceso);
      if (!visibles.length) {
        lista.append(A.vacioNodo({
          titulo: 'Sin exámenes con esos filtros',
          mensaje: 'Coloca los PDF en assets/docs y registra los enlaces desde el panel. Publica solo documentos propios, autorizados o de distribución permitida.',
          textoBoton: 'Quitar filtros',
          accion: () => A.router.mostrar('simulacros')
        }));
        return;
      }
      visibles.forEach((e) => {
        lista.append(
          A.utils.el('article', { clase: 'tarjeta tarjeta--hover' },
            A.utils.el('div', { clase: 'fila-flex' },
              A.utils.el('div', { clase: 'tarjeta__icono' }, A.icono('doc')),
              A.utils.el('div', {},
                A.utils.el('h3', { clase: 'tarjeta__titulo', texto: e.titulo }),
                A.utils.el('p', { clase: 'tarjeta__texto', texto: e.nota || '' })
              )
            ),
            A.utils.el('div', { clase: 'fila-flex' },
              A.utils.el('span', { clase: 'chip chip--cian', texto: e.anio }),
              A.utils.el('span', { clase: 'chip', texto: e.proceso }),
              A.utils.el('span', { clase: 'chip chip--piel', texto: e.area })
            ),
            A.utils.el('div', { clase: 'fila-flex' },
              e.enlace ? A.utils.el('a', { clase: 'enlace-icono', href: e.enlace, target: '_blank', rel: 'noopener' }, A.icono('doc', 16), 'Examen') : null,
              e.solucionario ? A.utils.el('a', { clase: 'enlace-icono', href: e.solucionario, target: '_blank', rel: 'noopener' }, A.icono('check', 16), 'Solucionario') : null,
              e.clave ? A.utils.el('span', { clase: 'chip', texto: 'Clave: ' + e.clave }) : null
            )
          )
        );
      });
    };
    cont.append(filtros, lista);
    document.getElementById('examAnio')?.addEventListener('change', aplicar);
    document.getElementById('examProceso')?.addEventListener('change', aplicar);
    aplicar();
  }
};

A.simulacros = SIMULACROS;
A.vistas.simulacros = (cont) => SIMULACROS.render(cont);
