/* ==========================================================================
   ANATOMIC — biblioteca.js
   Biblioteca virtual: libros, compendios y separatas con buscador por
   curso / editorial / tema, favoritos y recientes por usuario.
   El administrador la edita desde el panel (ver js/admin.js).
   ========================================================================== */
'use strict';

const BIBLIOTECA = {
  recientes: () => (A.usuario
    ? A.al.obtener(`anatomic_recientes_${A.usuario.id}`, [])
    : A.al.obtener('anatomic_recientes_visitante', [])),

  marcarReciente(id) {
    const clave = A.usuario
      ? `anatomic_recientes_${A.usuario.id}`
      : 'anatomic_recientes_visitante';
    const lista = A.al.obtener(clave, []).filter((x) => x !== id);
    lista.unshift(id);
    A.al.guardar(clave, lista.slice(0, 12));
  },

  favoritos() {
    if (!A.usuario) return [];
    return A.al.obtener(A.claves.favoritos(A.usuario.id), []);
  },

  alternarFavorito(id) {
    if (!A.usuario) {
      A.toast('Inicia sesión para guardar favoritos.', 'error');
      A.auth.abrirModal('ingresar');
      return false;
    }
    let favoritos = this.favoritos();
    if (favoritos.includes(id)) favoritos = favoritos.filter((x) => x !== id);
    else favoritos.push(id);
    A.al.guardar(A.claves.favoritos(A.usuario.id), favoritos);
    return !favoritos.includes(id);
  },

  todos() {
    return A.coleccion('biblioteca').biblioteca || [];
  },

  render(cont) {
    cont.innerHTML = '';
    const busquedaInicial = (A.filtroPrevio && A.filtroPrevio.vista === 'biblioteca') ? A.filtroPrevio.texto : '';
    A.filtroPrevio = null;

    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion' },
          A.utils.el('h2', { texto: 'Biblioteca virtual' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Libros, compendios y separatas. Busca por título, curso, editorial o tema.' })
        ),
        this.barra(),
        A.utils.el('div', { id: 'bibliotecaLista', clase: 'malla malla--ancha' })
      )
    );

    const estado = { texto: busquedaInicial, curso: '', tipo: '', soloFavoritos: false };
    const aplicar = () => this.pintarLista(estado);
    this.bindBarra(estado, aplicar);
    aplicar();
  },

  barra() {
    const cursos = [...new Set(this.todos().map((l) => l.curso))].sort();
    const tipos = [...new Set(this.todos().map((l) => l.tipo))].sort();
    return A.utils.el('div', { clase: 'fila-flex', id: 'bibliotecaBarra' },
      A.utils.el('div', { clase: 'campo campo-inline', style: 'flex:2 1 260px' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'bibBuscar' }, 'Buscar'),
        A.utils.el('input', { clase: 'entrada', id: 'bibBuscar', type: 'search', placeholder: 'Buscar por título, editorial o tema…', value: '' })
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'bibCurso' }, 'Curso'),
        A.utils.el('select', { clase: 'entrada', id: 'bibCurso' },
          A.utils.el('option', { value: '', texto: 'Todos los cursos' }),
          cursos.map((c) => A.utils.el('option', { value: c, texto: c }))
        )
      ),
      A.utils.el('div', { clase: 'campo campo-inline' },
        A.utils.el('label', { clase: 'campo__etiqueta solo-lectores', for: 'bibTipo' }, 'Tipo'),
        A.utils.el('select', { clase: 'entrada', id: 'bibTipo' },
          A.utils.el('option', { value: '', texto: 'Todos los tipos' }),
          tipos.map((t) => A.utils.el('option', { value: t, texto: t }))
        )
      ),
      A.utils.el('label', { clase: 'chip', style: 'cursor:pointer' },
        A.utils.el('input', { id: 'bibFavoritos', type: 'checkbox', style: 'accent-color:#00E1FD' }),
        'Solo favoritos'
      )
    );
  },

  bindBarra(estado, aplicar) {
    const buscar = document.getElementById('bibBuscar');
    buscar.addEventListener('input', A.utils.debounce(() => { estado.texto = buscar.value; aplicar(); }, 200));
    const curso = document.getElementById('bibCurso');
    curso.addEventListener('change', () => { estado.curso = curso.value; aplicar(); });
    const tipo = document.getElementById('bibTipo');
    tipo.addEventListener('change', () => { estado.tipo = tipo.value; aplicar(); });
    const fav = document.getElementById('bibFavoritos');
    fav.addEventListener('change', () => { estado.soloFavoritos = fav.checked; aplicar(); });
  },

  pintarLista(estado) {
    const destino = document.getElementById('bibliotecaLista');
    if (!destino) return;
    destino.innerHTML = '';

    let libros = this.todos();
    if (estado.texto) {
      const q = estado.texto.toLowerCase();
      libros = libros.filter((l) =>
        [l.titulo, l.curso, l.editorial, l.tipo, (l.etiquetas || []).join(' '), l.descripcion]
          .join(' ').toLowerCase().includes(q)
      );
    }
    if (estado.curso) libros = libros.filter((l) => l.curso === estado.curso);
    if (estado.tipo) libros = libros.filter((l) => l.tipo === estado.tipo);
    if (estado.soloFavoritos) libros = libros.filter((l) => this.favoritos().includes(l.id));

    if (!libros.length) {
      destino.append(A.vacioNodo({
        titulo: 'Sin materiales que mostrar',
        mensaje: 'Ajusta los filtros o solicita material a tu docente. El administrador puede agregar nuevos títulos desde el panel.',
        textoBoton: 'Quitar filtros',
        accion: () => A.router.mostrar('biblioteca')
      }));
      return;
    }

    libros.forEach((libro) => destino.append(this.tarjetaLibro(libro)));
  },

  tarjetaLibro(libro) {
    const esFavorito = this.favoritos().includes(libro.id);
    return A.utils.el('article', { clase: 'tarjeta tarjeta--hover libro' },
      A.utils.el('div', { clase: 'libro__portada' },
        A.utils.el('img', { src: libro.portada || CONFIG.logoClaro, alt: 'Portada de ' + libro.titulo, loading: 'lazy' })
      ),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('h3', { clase: 'tarjeta__titulo', texto: libro.titulo, style: 'flex:1 1 auto;margin:0' }),
        A.utils.el('button', {
          clase: 'btn-icono libro__favorito',
          'aria-label': (esFavorito ? 'Quitar de' : 'Agregar a') + ' favoritos: ' + libro.titulo,
          'aria-pressed': String(esFavorito),
          title: 'Favorito',
          onclick: (e) => {
            const ahoraFav = this.alternarFavorito(libro.id);
            e.currentTarget.setAttribute('aria-pressed', String(ahoraFav));
            e.currentTarget.style.color = ahoraFav ? 'var(--cian-electrico)' : 'var(--texto-secundario)';
          }
        }, A.icono('estrella'))
      ),
      A.utils.el('p', { clase: 'tarjeta__texto', texto: libro.descripcion || '' }),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: libro.curso }),
        A.utils.el('span', { clase: 'chip', texto: libro.tipo }),
        A.utils.el('span', { clase: 'chip chip--piel', texto: libro.editorial })
      ),
      A.utils.el('button', {
        clase: 'btn btn--fantasma btn--compacto',
        onclick: () => {
          this.marcarReciente(libro.id);
          if (libro.enlace && libro.enlace !== '#') {
            window.open(libro.enlace, '_blank', 'noopener');
          } else {
            A.modal({
              titulo: libro.titulo,
              subtitulo: 'Material de ejemplo',
              contenido: A.utils.el('p', {
                texto: 'Este material es una muestra del catálogo: el administrador debe registrar el enlace del PDF (o colocar el archivo en assets/docs) desde el panel de administración. Recuerda publicar solo documentos propios, autorizados o de distribución permitida.'
              }),
              botones: [{ texto: 'Entendido', clase: 'btn--primario' }]
            });
          }
        }
      }, A.icono('doc', 16), 'Abrir material')
    );
  }
};

A.biblioteca = BIBLIOTECA;
A.vistas.biblioteca = (cont) => BIBLIOTECA.render(cont);
