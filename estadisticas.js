/* ==========================================================================
   ANATOMIC — estadisticas.js
   Historial de simulacros y prácticas, porcentaje de aciertos, cursos con
   mayor y menor rendimiento, evolución con gráficos (canvas) y ranking
   local opcional. Datos por usuario (localStorage en modo demo).
   ========================================================================== */
'use strict';

const ESTADISTICAS = {
  intentos() {
    return A.usuario ? A.al.obtener(A.claves.intentos(A.usuario.id), []) : [];
  },

  color(nombre) {
    const estilo = getComputedStyle(document.documentElement);
    return estilo.getPropertyValue(nombre).trim() || '#00E1FD';
  },

  render(cont) {
    cont.innerHTML = '';
    const intentos = this.intentos();
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Mis estadísticas' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Tu evolución en simulacros y prácticas: aciertos, rendimiento por curso y ranking local.' })
        )
      )
    );
    if (!intentos.length) {
      cont.querySelector('.contenedor').append(A.vacioNodo({
        titulo: 'Aún no tienes intentos registrados',
        mensaje: 'Realiza un simulacro o una práctica PVP y aquí verás tu evolución, aciertos por curso y ranking.',
        textoBoton: 'Ir a simulacros',
        accion: () => A.ir('simulacros')
      }));
      return;
    }
    cont.querySelector('.contenedor').append(
      this.tarjetasResumen(intentos),
      A.utils.el('div', { clase: 'grafico-envoltura' },
        A.utils.el('h3', { texto: 'Evolución del porcentaje de aciertos' }),
        A.utils.el('canvas', { id: 'graficoEvolucion', role: 'img', 'aria-label': 'Gráfico de línea con la evolución de tus aciertos por intento.' })
      ),
      A.utils.el('div', { clase: 'grafico-envoltura' },
        A.utils.el('h3', { texto: 'Rendimiento por curso' }),
        A.utils.el('canvas', { id: 'graficoCursos', role: 'img', 'aria-label': 'Gráfico de barras con tu porcentaje de aciertos por curso.' })
      ),
      this.tablaHistorial(intentos),
      this.tablaRanking()
    );

    requestAnimationFrame(() => {
      this.graficoLinea(document.getElementById('graficoEvolucion'), intentos);
      this.graficoBarras(document.getElementById('graficoCursos'), this.porCurso(intentos));
    });
  },

  pct(intento) {
    return intento.total ? Math.round((intento.aciertos / intento.total) * 100) : 0;
  },

  tarjetasResumen(intentos) {
    const simulacros = intentos.filter((i) => i.tipo === 'simulacro');
    const promedio = Math.round(intentos.reduce((s, i) => s + this.pct(i), 0) / intentos.length);
    const mejor = Math.max(...intentos.map((i) => this.pct(i)));
    const porCurso = this.porCurso(intentos);
    const cursos = Object.entries(porCurso).filter(([, v]) => v.total >= 2);
    cursos.sort((a, b) => b[1].pct - a[1].pct);
    const mejorCurso = cursos[0] ? `${cursos[0][0]} (${cursos[0][1].pct}%)` : '—';
    const peorCurso = cursos.length > 1 ? `${cursos[cursos.length - 1][0]} (${cursos[cursos.length - 1][1].pct}%)` : '—';

    const tarjetas = [
      { valor: String(simulacros.length), rotulo: 'Simulacros realizados' },
      { valor: intentos.length - simulacros.length, rotulo: 'Prácticas PVP' },
      { valor: promedio + '%', rotulo: 'Promedio de aciertos' },
      { valor: mejor + '%', rotulo: 'Mejor intento' }
    ];
    return A.utils.el('div', { clase: 'malla' },
      tarjetas.map((t) =>
        A.utils.el('div', { clase: 'dato-metrica' },
          A.utils.el('span', { clase: 'valor', texto: String(t.valor) }),
          A.utils.el('span', { clase: 'rotulo', texto: t.rotulo })
        )
      ).concat([
        A.utils.el('div', { clase: 'dato-metrica' },
          A.utils.el('span', { clase: 'valor', texto: mejorCurso, style: 'font-size:1rem' }),
          A.utils.el('span', { clase: 'rotulo', texto: 'Curso con mayor rendimiento' })
        ),
        A.utils.el('div', { clase: 'dato-metrica' },
          A.utils.el('span', { clase: 'valor', texto: peorCurso, style: 'font-size:1rem' }),
          A.utils.el('span', { clase: 'rotulo', texto: 'Curso con menor rendimiento' })
        )
      ])
    );
  },

  porCurso(intentos) {
    const resumen = {};
    intentos.forEach((intento) =>
      (intento.detalle || []).forEach((d) => {
        if (!d.curso) return;
        resumen[d.curso] = resumen[d.curso] || { aciertos: 0, total: 0 };
        resumen[d.curso].total++;
        if (d.correcto) resumen[d.curso].aciertos++;
      })
    );
    Object.keys(resumen).forEach((c) => {
      resumen[c].pct = resumen[c].total ? Math.round((resumen[c].aciertos / resumen[c].total) * 100) : 0;
    });
    return resumen;
  },

  tablaHistorial(intentos) {
    return A.utils.el('section', {},
      A.utils.el('h3', { texto: 'Historial de intentos' }),
      A.utils.el('div', { clase: 'tabla-envoltura' },
        A.utils.el('table', { clase: 'tabla' },
          A.utils.el('thead', {},
            A.utils.el('tr', {},
              ['Fecha', 'Evaluación', 'Aciertos', '%', 'Duración'].map((t) => A.utils.el('th', { texto: t }))
            )
          ),
          A.utils.el('tbody', {},
            intentos.slice(0, 20).map((i) =>
              A.utils.el('tr', {},
                A.utils.el('td', { texto: A.utils.fmtFecha(i.fecha) }),
                A.utils.el('td', { texto: i.simulacroNombre || i.tipo }),
                A.utils.el('td', { clase: 'num', texto: `${i.aciertos}/${i.total}` }),
                A.utils.el('td', { clase: 'num', texto: this.pct(i) + '%' }),
                A.utils.el('td', { clase: 'num', texto: A.utils.fmtTiempo(i.duracionSeg || 0) })
              )
            )
          )
        )
      )
    );
  },

  tablaRanking() {
    const usuarios = A.auth.usuarios().filter((u) => u.rol === 'estudiante');
    const filas = usuarios.map((u) => {
      const intentos = A.al.obtener(A.claves.intentos(u.id), []);
      const promedio = intentos.length
        ? Math.round(intentos.reduce((s, i) => s + this.pct(i), 0) / intentos.length)
        : null;
      return { nombre: u.nombre, intentos: intentos.length, promedio };
    }).filter((f) => f.intentos > 0);
    filas.sort((a, b) => (b.promedio || 0) - (a.promedio || 0));

    if (!filas.length) return null;
    return A.utils.el('section', {},
      A.utils.el('h3', { texto: 'Ranking local (demo)' }),
      A.utils.el('p', { clase: 'subtitulo', texto: 'Promedio de aciertos de los estudiantes registrados en este navegador. En producción, el ranking usa la base de datos.' }),
      A.utils.el('div', { clase: 'tabla-envoltura' },
        A.utils.el('table', { clase: 'tabla' },
          A.utils.el('thead', {},
            A.utils.el('tr', {}, ['#', 'Estudiante', 'Intentos', 'Promedio'].map((t) => A.utils.el('th', { texto: t })))
          ),
          A.utils.el('tbody', {},
            filas.map((f, i) =>
              A.utils.el('tr', { style: f.nombre === A.usuario.nombre ? 'outline:1px solid var(--cian-medio)' : '' },
                A.utils.el('td', { texto: String(i + 1) }),
                A.utils.el('td', { texto: f.nombre }),
                A.utils.el('td', { clase: 'num', texto: String(f.intentos) }),
                A.utils.el('td', { clase: 'num', texto: (f.promedio ?? 0) + '%' })
              )
            )
          )
        )
      )
    );
  },

  /* ---------- Gráficos en canvas (sin librerías externas) ---------- */
  preparar(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const ancho = canvas.clientWidth || 600;
    const alto = canvas.clientHeight || 240;
    canvas.width = ancho * dpr;
    canvas.height = alto * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, ancho, alto);
    return { ctx, ancho, alto };
  },

  graficoLinea(canvas, intentos) {
    if (!canvas) return;
    const { ctx, ancho, alto } = this.preparar(canvas);
    const datos = [...intentos].reverse().map((i) => this.pct(i));
    const color = this.color('--cian-electrico');
    const eje = this.color('--borde');
    const texto = this.color('--texto-secundario');
    const margen = { izq: 36, der: 14, arriba: 16, abajo: 26 };
    const anchoTrazo = ancho - margen.izq - margen.der;
    const altoTrazo = alto - margen.arriba - margen.abajo;
    const px = (i) => margen.izq + (datos.length > 1 ? (i / (datos.length - 1)) * anchoTrazo : anchoTrazo / 2);
    const py = (v) => margen.arriba + (1 - v / 100) * altoTrazo;

    ctx.strokeStyle = eje;
    ctx.lineWidth = 1;
    ctx.fillStyle = texto;
    ctx.font = '11px "Open Sans", sans-serif';
    for (let v = 0; v <= 100; v += 25) {
      const y = py(v);
      ctx.beginPath(); ctx.moveTo(margen.izq, y); ctx.lineTo(ancho - margen.der, y); ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(v + '%', margen.izq - 6, y + 4);
    }
    if (datos.length) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      datos.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))));
      ctx.stroke();
      datos.forEach((v, i) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px(i), py(v), 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = texto;
      ctx.textAlign = 'center';
      datos.forEach((_, i) => {
        if (datos.length <= 12 || i % Math.ceil(datos.length / 8) === 0) {
          ctx.fillText(String(i + 1), px(i), alto - 8);
        }
      });
    }
  },

  graficoBarras(canvas, porCurso) {
    if (!canvas) return;
    const entradas = Object.entries(porCurso).sort((a, b) => b[1].pct - a[1].pct).slice(0, 10);
    const filas = Math.max(entradas.length, 1);
    const altoDeseado = 34 + filas * 34;
    canvas.style.height = altoDeseado + 'px';
    const { ctx, ancho, alto } = this.preparar(canvas);
    const color = this.color('--cian-medio');
    const texto = this.color('--texto-secundario');
    const eje = this.color('--borde');

    entradas.forEach(([curso, d], i) => {
      const y = 18 + i * 34;
      ctx.fillStyle = texto;
      ctx.font = '11px "Open Sans", sans-serif';
      ctx.textAlign = 'left';
      const etiqueta = curso.length > 26 ? curso.slice(0, 24) + '…' : curso;
      ctx.fillText(etiqueta, 8, y + 12);
      const x0 = Math.min(190, ancho * 0.35);
      const anchoBarra = ancho - x0 - 52;
      ctx.fillStyle = eje;
      ctx.fillRect(x0, y + 4, anchoBarra, 12);
      ctx.fillStyle = color;
      ctx.fillRect(x0, y + 4, Math.max(2, (d.pct / 100) * anchoBarra), 12);
      ctx.fillStyle = texto;
      ctx.textAlign = 'right';
      ctx.fillText(d.pct + '%', ancho - 8, y + 15);
    });
    if (!entradas.length) {
      ctx.fillStyle = texto;
      ctx.textAlign = 'center';
      ctx.fillText('Sin datos por curso todavía.', ancho / 2, alto / 2);
    }
  }
};

A.estadisticas = ESTADISTICAS;
A.vistas.estadisticas = (cont) => ESTADISTICAS.render(cont);
