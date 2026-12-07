/* ==========================================================================
   ANATOMIC — mapa.js
   Mapa de avance interactivo construido desde el temario del proceso.
   Cada tema se marca como pendiente / en proceso / dominado; los
   porcentajes se guardan por usuario en localStorage (modo demo).
   ========================================================================== */
'use strict';

const MAPA = {
  ESTADOS: ['pendiente', 'proceso', 'dominado'],
  ROTULOS: { pendiente: 'Pendiente', proceso: 'En proceso', dominado: 'Dominado' },

  /* Temario vigente para el proceso del usuario. */
  temarioDe(usuario) {
    const temarios = A.coleccion('temarios').temarios || [];
    return (
      temarios.find((t) => (t.procesos || []).includes(usuario.proceso)) ||
      temarios[0] || { ejes: [] }
    );
  },

  /* Progreso guardado del usuario activo. */
  progreso() {
    if (!A.usuario) return {};
    return A.al.obtener(A.claves.progreso(A.usuario.id), {});
  },

  guardarProgreso(progreso) {
    if (!A.usuario) return;
    A.al.guardar(A.claves.progreso(A.usuario.id), progreso);
  },

  /* Identificador estable de un tema: curso|unidad|tema. */
  idTema(curso, uIdx, tIdx) {
    return `${A.utils.slug(curso)}|${uIdx}|${tIdx}`;
  },

  /* Todos los nodos (temas) del temario con su id y título. */
  nodos(temario) {
    const nodos = [];
    (temario.ejes || []).forEach((eje) =>
      (eje.cursos || []).forEach((curso) =>
        (curso.unidades || []).forEach((unidad, uIdx) => {
          if (unidad.temas && unidad.temas.length) {
            unidad.temas.forEach((tema, tIdx) => {
              nodos.push({
                id: this.idTema(curso.nombre, uIdx, tIdx),
                titulo: typeof tema === 'string' ? tema : tema.titulo,
                curso: curso.nombre, eje: eje.nombre
              });
            });
          } else {
            nodos.push({
              id: this.idTema(curso.nombre, uIdx, 0),
              titulo: unidad.titulo,
              curso: curso.nombre, eje: eje.nombre
            });
          }
        })
      )
    );
    return nodos;
  },

  /* Estadísticas de avance por curso y total. */
  resumen(temario) {
    const progreso = this.progreso();
    const porCurso = {};
    let dominados = 0, enProceso = 0, total = 0;
    (temario.ejes || []).forEach((eje) =>
      (eje.cursos || []).forEach((curso) => {
        let dom = 0, proc = 0, n = 0;
        (curso.unidades || []).forEach((unidad, uIdx) => {
          const temas = unidad.temas && unidad.temas.length
            ? unidad.temas.map((t) => (typeof t === 'string' ? t : t.titulo))
            : [unidad.titulo];
          temas.forEach((_, tIdx) => {
            const id = this.idTema(curso.nombre, uIdx, tIdx);
            const estado = progreso[id] || 'pendiente';
            n++; total++;
            if (estado === 'dominado') { dom++; dominados++; }
            if (estado === 'proceso') { proc++; enProceso++; }
          });
        });
        porCurso[curso.nombre] = { dominados: dom, proceso: proc, total: n, eje: eje.nombre };
      })
    );
    const pct = total ? Math.round((dominados / total) * 100) : 0;
    return { porCurso, dominados, enProceso, total, pct };
  },

  /* Render de la vista completa. */
  render(cont) {
    const temario = this.temarioDe(A.usuario);
    const procesoNombre = ((A.coleccion('procesos').procesos || [])
      .find((p) => p.id === A.usuario.proceso) || {}).nombre || A.usuario.proceso;

    cont.innerHTML = '';
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        this.cabecera(procesoNombre),
        this.bloqueResumen(temario),
        this.leyenda(),
        this.bloqueCursos(temario)
      )
    );
  },

  cabecera(procesoNombre) {
    const areas = { ingenierias: 'Ingenierías', biomedicas: 'Biomédicas', sociales: 'Sociales' };
    return A.utils.el('header', { clase: 'cabecera-seccion fila-flex' },
      A.utils.el('div', {},
        A.utils.el('h2', { texto: 'Mapa de avance' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Toca cada tema para cambiar su estado: pendiente → en proceso → dominado.' })
      ),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: procesoNombre }),
        A.utils.el('span', { clase: 'chip', texto: areas[A.usuario.area] || A.usuario.area }),
        A.utils.el('span', { clase: 'chip chip--piel', texto: A.usuario.carrera || 'Carrera por definir' })
      )
    );
  },

  bloqueResumen(temario) {
    const r = this.resumen(temario);
    const circunferencia = 2 * Math.PI * 52;
    const avance = (r.pct / 100) * circunferencia;

    let mensaje = 'Empieza marcando tu primer tema dominado.';
    if (r.pct >= 100) mensaje = '¡Temario dominado! El búho está orgulloso de ti.';
    else if (r.pct >= 75) mensaje = '¡Gran avance! Ya falta poco para la meta.';
    else if (r.pct >= 25) mensaje = '¡Sigue así! El búho celebra tu constancia.';

    return A.utils.el('section', { clase: 'tarjeta progreso-global', 'aria-label': 'Resumen del avance' },
      A.utils.el('div', { clase: 'anillo' },
        `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
           <circle class="fondo" cx="60" cy="60" r="52" fill="none" stroke-width="10"/>
           <circle class="valor" cx="60" cy="60" r="52" fill="none" stroke-width="10"
             stroke-dasharray="${circunferencia}" stroke-dashoffset="${circunferencia - avance}"/>
         </svg>`,
        A.utils.el('span', { clase: 'anillo__texto', texto: r.pct + '%' })
      ),
      A.utils.el('div', {},
        A.utils.el('h3', { texto: 'Avance total del temario' }),
        A.utils.el('p', { clase: 'texto-secundario', texto: mensaje }),
        A.utils.el('p', { clase: 'texto-tenue', texto: `${r.dominados} dominados · ${r.enProceso} en proceso · ${r.total} temas` }),
        A.utils.el('button', {
          clase: 'btn btn--fantasma btn--compacto',
          onclick: async () => {
            const ok = await A.confirmar('Se perderán todos tus estados de avance. ¿Deseas reiniciar el mapa?', 'Reiniciar avance');
            if (ok) { this.guardarProgreso({}); A.router.mostrar('mapa'); A.toast('Mapa de avance reiniciado.'); }
          }
        }, A.icono('refrescar', 16), 'Reiniciar avance')
      )
    );
  },

  leyenda() {
    return A.utils.el('div', { clase: 'fila-flex', role: 'img', 'aria-label': 'Leyenda de estados' },
      A.utils.el('span', { clase: 'chip' }, '● Pendiente'),
      A.utils.el('span', { clase: 'chip chip--cian' }, '● En proceso'),
      A.utils.el('span', { clase: 'chip chip--exito' }, '● Dominado')
    );
  },

  bloqueCursos(temario) {
    const cont = A.utils.el('div', { clase: 'malla malla--ancha' });
    (temario.ejes || []).forEach((eje, eIdx) => {
      (eje.cursos || []).forEach((curso, cIdx) => {
        cont.append(this.tarjetaCurso(eje, curso, eIdx === 0 && cIdx === 0));
      });
    });
    return cont;
  },

  tarjetaCurso(eje, curso, abierto) {
    const datos = this.resumenPorCurso(curso);
    const cuerpo = A.utils.el('div', { clase: 'mapa-curso__cuerpo' });
    if (abierto) this.llenarCuerpo(cuerpo, curso);

    const cabecera = A.utils.el('div', { clase: 'mapa-curso__cabecera', role: 'button', tabindex: '0' },
      A.utils.el('h3', { clase: 'mapa-curso__titulo', texto: curso.nombre }),
      A.utils.el('div', { clase: 'barra-datos' },
        A.utils.el('div', { clase: 'barra', 'aria-hidden': 'true' },
          A.utils.el('div', { clase: 'barra__relleno' + (datos.pct === 100 ? ' barra__relleno--exito' : ''), style: `width:${datos.pct}%` })
        ),
        A.utils.el('span', { texto: `${datos.dominados}/${datos.total} · ${datos.pct}%` })
      ),
      A.utils.el('span', { clase: 'chip chip--piel', texto: eje.nombre })
    );

    const alternar = () => {
      if (cuerpo.childElementCount) cuerpo.innerHTML = '';
      else this.llenarCuerpo(cuerpo, curso);
    };
    cabecera.addEventListener('click', alternar);
    cabecera.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); }
    });

    return A.utils.el('article', { clase: 'mapa-curso' }, cabecera, cuerpo);
  },

  resumenPorCurso(curso) {
    const progreso = this.progreso();
    let dominados = 0, proceso = 0, total = 0;
    (curso.unidades || []).forEach((unidad, uIdx) => {
      const temas = unidad.temas && unidad.temas.length ? unidad.temas : [null];
      temas.forEach((_, tIdx) => {
        const id = this.idTema(curso.nombre, uIdx, temas.length === 1 && !unidad.temas?.length ? 0 : tIdx);
        const estado = progreso[id] || 'pendiente';
        total++;
        if (estado === 'dominado') dominados++;
        if (estado === 'proceso') proceso++;
      });
    });
    return { dominados, proceso, total, pct: total ? Math.round((dominados / total) * 100) : 0 };
  },

  llenarCuerpo(cuerpo, curso) {
    (curso.unidades || []).forEach((unidad, uIdx) => {
      const bloqueUnidad = A.utils.el('div', { clase: 'unidad' },
        A.utils.el('p', { clase: 'unidad__titulo', texto: unidad.titulo })
      );
      const temas = unidad.temas && unidad.temas.length
        ? unidad.temas.map((t) => (typeof t === 'string' ? t : t.titulo))
        : [unidad.titulo];
      const fila = A.utils.el('div', { clase: 'temas' });
      temas.forEach((titulo, tIdx) => {
        const id = this.idTema(curso.nombre, uIdx, unidad.temas && unidad.temas.length ? tIdx : 0);
        fila.append(this.nodoTema(id, titulo));
      });
      bloqueUnidad.append(fila);
      cuerpo.append(bloqueUnidad);
    });
  },

  nodoTema(id, titulo) {
    const progreso = this.progreso();
    const estado = progreso[id] || 'pendiente';
    const btn = A.utils.el('button', {
      clase: 'nodo-tema',
      'data-estado': estado,
      'aria-pressed': String(estado === 'dominado'),
      title: titulo + ' — ' + this.ROTULOS[estado] + ' (clic para cambiar)',
      onclick: () => {
        const p = this.progreso();
        const actual = p[id] || 'pendiente';
        const siguiente = this.ESTADOS[(this.ESTADOS.indexOf(actual) + 1) % this.ESTADOS.length];
        p[id] = siguiente === 'pendiente' ? undefined : siguiente;
        if (!p[id]) delete p[id];
        this.guardarProgreso(p);
        btn.dataset.estado = siguiente;
        btn.setAttribute('aria-pressed', String(siguiente === 'dominado'));
        btn.title = titulo + ' — ' + this.ROTULOS[siguiente] + ' (clic para cambiar)';
        if (siguiente === 'dominado') A.toast('¡Tema dominado! ' + titulo, 'exito');
        this.actualizarResumen();
      }
    }, titulo);
    return btn;
  },

  /* Refresca anillo y porcentajes sin re-renderizar todo el mapa. */
  actualizarResumen() {
    const temario = this.temarioDe(A.usuario);
    const r = this.resumen(temario);
    const texto = document.querySelector('#vista-mapa .anillo__texto');
    if (texto) texto.textContent = r.pct + '%';
    const detalle = document.querySelector('#vista-mapa .progreso-global .texto-tenue');
    if (detalle) detalle.textContent = `${r.dominados} dominados · ${r.enProceso} en proceso · ${r.total} temas`;
    const circunferencia = 2 * Math.PI * 52;
    const valor = document.querySelector('#vista-mapa .anillo .valor');
    if (valor) {
      valor.setAttribute('stroke-dashoffset', circunferencia * (1 - r.pct / 100));
    }
    /* Refresca la barra de cada curso abierto. */
    document.querySelectorAll('#vista-mapa .mapa-curso').forEach((tarjeta) => {
      const nombre = tarjeta.querySelector('.mapa-curso__titulo')?.textContent;
      const curso = this.buscarCurso(nombre);
      if (!curso) return;
      const d = this.resumenPorCurso(curso);
      const relleno = tarjeta.querySelector('.barra__relleno');
      if (relleno) {
        relleno.style.width = d.pct + '%';
        relleno.classList.toggle('barra__relleno--exito', d.pct === 100);
      }
      const etiqueta = tarjeta.querySelector('.barra-datos span');
      if (etiqueta) etiqueta.textContent = `${d.dominados}/${d.total} · ${d.pct}%`;
    });
  },

  buscarCurso(nombre) {
    const temario = this.temarioDe(A.usuario);
    for (const eje of temario.ejes || []) {
      for (const curso of eje.cursos || []) {
        if (curso.nombre === nombre) return curso;
      }
    }
    return null;
  }
};

A.mapa = MAPA;
A.vistas.mapa = (cont) => MAPA.render(cont);
