/* ==========================================================================
   ANATOMIC — videoteca.js
   Clases grabadas por curso y docente, con material complementario y
   acceso según permisos (público o solo estudiantes con sesión).
   El administrador agrega/edita/elimina videos desde el panel.
   ========================================================================== */
'use strict';

const VIDEOTECA = {
  todos() {
    return A.coleccion('videoteca').videos || [];
  },

  idYouTube(video) {
    const id = String(video.idVideo || '').trim();
    if (!id) return '';
    /* Acepta URL completa de YouTube o el ID tal cual. */
    const m = id.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{6,}$/.test(id) ? id : '');
  },

  render(cont) {
    cont.innerHTML = '';
    const busquedaInicial = (A.filtroPrevio && A.filtroPrevio.vista === 'videoteca') ? A.filtroPrevio.texto : '';
    A.filtroPrevio = null;

    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Videoteca' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Clases grabadas por curso, tema y docente. El acceso a los videos marcados para estudiantes requiere iniciar sesión.' })
        ),
        this.barra(),
        A.utils.el('div', { id: 'videotecaLista', clase: 'malla malla--ancha' })
      )
    );

    const estado = { texto: busquedaInicial, curso: '', docente: '' };
    const aplicar = () => this.pintarLista(estado);
    this.bindBarra(estado, aplicar);
    aplicar();
  },

  barra() {
    const cursos = [...new Set(this.todos().map((v) => v.curso))].sort();
    const docentes = [...new Set(this.todos().map((v) => v.docente))].sort();
    return A.utils.el('div', { clase: 'fila-flex' },
      A.utils.el('div', { clase: 'campo campo-inline', style: 'flex:2 1 240px' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'vidBuscar' }, 'Buscar'),
        A.utils.el('input', { clase: 'entrada', id: 'vidBuscar', type: 'search', placeholder: 'Buscar clase, tema o docente…' })
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'vidCurso' }, 'Curso'),
        A.utils.el('select', { clase: 'entrada', id: 'vidCurso' },
          A.utils.el('option', { value: '', texto: 'Todos los cursos' }),
          cursos.map((c) => A.utils.el('option', { value: c, texto: c }))
        )
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'vidDocente' }, 'Docente'),
        A.utils.el('select', { clase: 'entrada', id: 'vidDocente' },
          A.utils.el('option', { value: '', texto: 'Todos los docentes' }),
          docentes.map((d) => A.utils.el('option', { value: d, texto: d }))
        )
      )
    );
  },

  bindBarra(estado, aplicar) {
    const buscar = document.getElementById('vidBuscar');
    buscar.addEventListener('input', A.utils.debounce(() => { estado.texto = buscar.value; aplicar(); }, 200));
    const curso = document.getElementById('vidCurso');
    curso.addEventListener('change', () => { estado.curso = curso.value; aplicar(); });
    const docente = document.getElementById('vidDocente');
    docente.addEventListener('change', () => { estado.docente = docente.value; aplicar(); });
  },

  pintarLista(estado) {
    const destino = document.getElementById('videotecaLista');
    destino.innerHTML = '';
    let videos = this.todos();
    if (estado.texto) {
      const q = estado.texto.toLowerCase();
      videos = videos.filter((v) => [v.titulo, v.curso, v.tema, v.docente, v.descripcion].join(' ').toLowerCase().includes(q));
    }
    if (estado.curso) videos = videos.filter((v) => v.curso === estado.curso);
    if (estado.docente) videos = videos.filter((v) => v.docente === estado.docente);

    if (!videos.length) {
      destino.append(A.vacioNodo({
        titulo: 'Aún no hay clases grabadas aquí',
        mensaje: 'Cuando el docente publique sus clases aparecerán en esta sección. Vuelve pronto.',
        textoBoton: 'Quitar filtros',
        accion: () => A.router.mostrar('videoteca')
      }));
      return;
    }
    videos.forEach((v) => destino.append(this.tarjetaVideo(v)));
  },

  tarjetaVideo(video) {
    const id = this.idYouTube(video);
    const restringido = video.permiso === 'estudiante' && !A.usuario;

    return A.utils.el('article', { clase: 'tarjeta video-tarjeta' },
      A.utils.el('button', {
        clase: 'video-tarjeta__miniatura',
        'aria-label': (restringido ? 'Requiere sesión: ' : 'Reproducir: ') + video.titulo,
        onclick: () => this.reproducir(video, id, restringido)
      },
        restringido ? A.icono('candado', 28) : A.utils.el('span', { clase: 'sello-play' }, A.icono('reproducir', 24))
      ),
      A.utils.el('h3', { clase: 'tarjeta__titulo', texto: video.titulo }),
      A.utils.el('p', { clase: 'tarjeta__texto', texto: video.descripcion || '' }),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: video.curso }),
        A.utils.el('span', { clase: 'chip', texto: video.tema || '' }),
        A.utils.el('span', { clase: 'chip chip--piel', texto: video.docente })
      ),
      (restringido
        ? A.utils.el('span', { clase: 'chip chip--aviso' }, A.icono('candado', 14), 'Requiere sesión')
        : (video.material
          ? A.utils.el('a', { clase: 'enlace-icono', href: video.material, target: '_blank', rel: 'noopener' }, A.icono('doc', 16), 'Material complementario')
          : null))
    );
  },

  reproducir(video, id, restringido) {
    if (restringido) {
      A.toast('Este video es para estudiantes con sesión iniciada.', 'error');
      A.auth.abrirModal('ingresar');
      return;
    }
    let contenido;
    if (id) {
      contenido = `<div class="video-marco"><iframe src="https://www.youtube-nocookie.com/embed/${A.utils.escapar(id)}" title="${A.utils.escapar(video.titulo)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    } else {
      contenido = A.utils.el('div', {},
        A.utils.el('div', { clase: 'video-marco' },
          A.utils.el('div', { clase: 'video-marco__postergado' },
            A.utils.el('div', { clase: 'mascota mascota--pequeña' },
              A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 72, height: 72 })),
            A.utils.el('p', { texto: 'Esta clase de ejemplo aún no tiene video configurado.' }),
            A.utils.el('p', { clase: 'texto-tenue', texto: 'El administrador puede pegar el enlace de YouTube o Vimeo desde el panel de administración.' })
          )
        )
      );
    }
    A.modal({ titulo: video.titulo, subtitulo: `${video.curso} · ${video.docente}`, contenido, grande: true, botones: [] });
  }
};

A.videoteca = VIDEOTECA;
A.vistas.videoteca = (cont) => VIDEOTECA.render(cont);
