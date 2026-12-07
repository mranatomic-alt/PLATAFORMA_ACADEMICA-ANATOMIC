/* ==========================================================================
   ANATOMIC — pvp.js
   Zona de Prácticas de Velocidad y Precisión (PVP): prácticas por curso,
   tema y dificultad con 5 alternativas, corrección automática y
   retroalimentación inmediata. Editable por el administrador.
   ========================================================================== */
'use strict';

const PVP = {
  practicas() {
    return A.coleccion('pvp').practicas || [];
  },

  render(cont) {
    cont.innerHTML = '';
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Zona PVP — prácticas' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Prácticas rápidas con corrección automática. Filtra por curso, tema o dificultad y compite contra tus propios tiempos.' })
        ),
        this.barra(),
        A.utils.el('div', { id: 'pvpLista', clase: 'malla malla--ancha' })
      )
    );
    const estado = { curso: '', tema: '', dificultad: '' };
    const aplicar = () => this.pintarLista(estado);
    this.bindBarra(estado, aplicar);
    aplicar();
  },

  barra() {
    const practicas = this.practicas();
    const cursos = [...new Set(practicas.map((p) => p.curso))].sort();
    const temas = [...new Set(practicas.map((p) => p.tema).filter(Boolean))].sort();
    return A.utils.el('div', { clase: 'fila-flex' },
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'pvpCurso' }, 'Curso'),
        A.utils.el('select', { clase: 'entrada', id: 'pvpCurso' },
          A.utils.el('option', { value: '', texto: 'Todos los cursos' }),
          cursos.map((c) => A.utils.el('option', { value: c, texto: c }))
        )
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'pvpTema' }, 'Tema'),
        A.utils.el('select', { clase: 'entrada', id: 'pvpTema' },
          A.utils.el('option', { value: '', texto: 'Todos los temas' }),
          temas.map((t) => A.utils.el('option', { value: t, texto: t }))
        )
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'pvpDificultad' }, 'Dificultad'),
        A.utils.el('select', { clase: 'entrada', id: 'pvpDificultad' },
          A.utils.el('option', { value: '', texto: 'Cualquiera' }),
          ['facil', 'media', 'dificil'].map((d) =>
            A.utils.el('option', { value: d, texto: d === 'facil' ? 'Fácil' : d === 'media' ? 'Media' : 'Difícil' }))
        )
      )
    );
  },

  bindBarra(estado, aplicar) {
    const curso = document.getElementById('pvpCurso');
    const tema = document.getElementById('pvpTema');
    const dif = document.getElementById('pvpDificultad');
    curso.addEventListener('change', () => { estado.curso = curso.value; aplicar(); });
    tema.addEventListener('change', () => { estado.tema = tema.value; aplicar(); });
    dif.addEventListener('change', () => { estado.dificultad = dif.value; aplicar(); });
  },

  pintarLista(estado) {
    const destino = document.getElementById('pvpLista');
    destino.innerHTML = '';
    let practicas = this.practicas();
    if (estado.curso) practicas = practicas.filter((p) => p.curso === estado.curso);
    if (estado.tema) practicas = practicas.filter((p) => p.tema === estado.tema);
    if (estado.dificultad) practicas = practicas.filter((p) => p.dificultad === estado.dificultad);

    if (!practicas.length) {
      destino.append(A.vacioNodo({
        titulo: 'Sin prácticas con esos filtros',
        mensaje: 'Prueba con otra combinación de curso, tema y dificultad. El administrador puede crear más prácticas desde el panel.',
        textoBoton: 'Quitar filtros',
        accion: () => A.router.mostrar('pvp')
      }));
      return;
    }

    practicas.forEach((practica) => {
      destino.append(
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover' },
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('div', { clase: 'tarjeta__icono' }, A.icono('grafico')),
            A.utils.el('div', {},
              A.utils.el('h3', { clase: 'tarjeta__titulo', texto: practica.titulo }),
              A.utils.el('p', { clase: 'tarjeta__texto', texto: practica.descripcion || '' })
            )
          ),
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('span', { clase: 'chip chip--cian', texto: practica.curso }),
            practica.tema ? A.utils.el('span', { clase: 'chip', texto: practica.tema }) : null,
            A.utils.el('span', { clase: 'chip chip--piel', texto: (practica.dificultad || 'media') === 'facil' ? 'Fácil' : (practica.dificultad || 'media') === 'dificil' ? 'Difícil' : 'Media' }),
            A.utils.el('span', { clase: 'chip', texto: (practica.preguntas || []).length + ' preguntas' })
          ),
          A.utils.el('button', {
            clase: 'btn btn--primario btn--compacto',
            onclick: () => this.comenzar(practica)
          }, A.icono('reproducir', 16), 'Comenzar práctica')
        )
      );
    });
  },

  /* ---------- Ejecución de una práctica ---------- */
  comenzar(practica) {
    const cont = document.getElementById('vista-pvp');
    cont.innerHTML = '';
    cont.append(A.utils.el('div', { clase: 'contenedor' },
      A.utils.el('header', { clase: 'cabecera-seccion fila-flex' },
        A.utils.el('div', {},
          A.utils.el('h2', { texto: 'Práctica: ' + practica.titulo }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Elige la alternativa correcta; recibirás retroalimentación inmediata.' })
        ),
        A.utils.el('span', { clase: 'chip chip--cian', texto: practica.curso })
      ),
      A.utils.el('div', { id: 'pvpCorredor', clase: 'examen' })
    ));

    this.estado = {
      practica,
      indice: 0,
      aciertos: 0,
      respondidas: [],
      inicio: Date.now()
    };
    this.pintarPregunta();
  },

  pintarPregunta() {
    const { practica, indice } = this.estado;
    const preguntas = practica.preguntas || [];
    const pregunta = preguntas[indice];
    const destino = document.getElementById('pvpCorredor');
    destino.innerHTML = '';

    destino.append(
      A.utils.el('div', { clase: 'examen__barra' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: `Pregunta ${indice + 1} de ${preguntas.length}` }),
        A.utils.el('span', { clase: 'chip', texto: 'Aciertos: ' + this.estado.aciertos })
      ),
      A.utils.el('article', { clase: 'pregunta' },
        A.utils.el('p', { clase: 'pregunta__enunciado', texto: pregunta.enunciado }),
        A.utils.el('div', { clase: 'alternativas', role: 'group' },
          pregunta.alternativas.map((texto, i) =>
            A.utils.el('button', {
              clase: 'alternativa',
              onclick: (e) => this.responder(pregunta, i, e.currentTarget)
            },
              A.utils.el('span', { clase: 'alternativa__letra', texto: 'ABCDE'[i] }),
              A.utils.el('span', { texto })
            )
          )
        ),
        A.utils.el('div', { id: 'pvpRetro' })
      )
    );
  },

  responder(pregunta, i, boton) {
    const correcta = pregunta.correcta === i;
    const botones = boton.parentElement.querySelectorAll('.alternativa');
    botones.forEach((b, j) => {
      b.disabled = true;
      if (j === pregunta.correcta) b.classList.add('correcta');
      if (j === i && !correcta) b.classList.add('incorrecta');
    });

    this.estado.respondidas.push({
      preguntaId: pregunta.id,
      curso: this.estado.practica.curso,
      correcto: correcta
    });
    if (correcta) this.estado.aciertos++;

    const retro = document.getElementById('pvpRetro');
    retro.innerHTML = '';
    retro.append(
      A.utils.el('div', { clase: 'retroalimentacion' + (correcta ? '' : ' retroalimentacion--error') },
        A.utils.el('strong', { texto: correcta ? '¡Correcto! ' : 'Incorrecto. ' }),
        A.utils.el('span', { texto: pregunta.explicacion || 'Revisa la explicación con tu docente.' })
      )
    );

    const { practica, indice } = this.estado;
    const total = (practica.preguntas || []).length;
    if (indice + 1 < total) {
      retro.append(A.utils.el('button', {
        clase: 'btn btn--primario',
        onclick: () => { this.estado.indice++; this.pintarPregunta(); }
      }, 'Siguiente ', A.icono('flecha', 16)));
    } else {
      retro.append(A.utils.el('button', {
        clase: 'btn btn--exito',
        onclick: () => this.finalizar()
      }, 'Ver resultado ', A.icono('check', 16)));
    }
  },

  finalizar() {
    const { practica, aciertos, respondidas, inicio } = this.estado;
    const total = (practica.preguntas || []).length;
    const duracion = Math.round((Date.now() - inicio) / 1000);
    const pct = total ? Math.round((aciertos / total) * 100) : 0;

    if (A.usuario) {
      const intentos = A.al.obtener(A.claves.intentos(A.usuario.id), []);
      intentos.unshift({
        id: A.utils.uid(),
        tipo: 'pvp',
        simulacroId: practica.id,
        simulacroNombre: 'PVP — ' + practica.titulo,
        fecha: new Date().toISOString(),
        aciertos,
        total,
        duracionSeg: duracion,
        detalle: respondidas
      });
      A.al.guardar(A.claves.intentos(A.usuario.id), intentos.slice(0, 80));
    }

    let frase = 'La práctica hace al maestro: ¡inténtalo otra vez!';
    if (pct === 100) frase = '¡Perfecto! Dominio total de esta práctica.';
    else if (pct >= 70) frase = '¡Muy bien! Estás muy cerca de la perfección.';

    const destino = document.getElementById('pvpCorredor');
    destino.innerHTML = '';
    destino.append(
      A.utils.el('div', { clase: 'resultado-examen' },
        A.utils.el('div', { clase: 'mascota mascota--mediana' },
          A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
        A.utils.el('p', { clase: 'puntaje', texto: aciertos + '/' + total }),
        A.utils.el('p', { texto: pct + '% de aciertos · ' + A.utils.fmtTiempo(duracion) + ' de práctica' }),
        A.utils.el('p', { texto: frase }),
        !A.usuario ? A.utils.el('p', { clase: 'texto-tenue', texto: 'Inicia sesión para guardar tus resultados en las estadísticas.' }) : null,
        A.utils.el('div', { clase: 'fila-flex', style: 'justify-content:center' },
          A.utils.el('button', { clase: 'btn btn--primario', onclick: () => this.comenzar(practica) }, 'Repetir práctica'),
          A.utils.el('button', { clase: 'btn btn--fantasma', onclick: () => A.router.mostrar('pvp') }, 'Otra práctica')
        )
      )
    );
  }
};

A.pvp = PVP;
A.vistas.pvp = (cont) => PVP.render(cont);
