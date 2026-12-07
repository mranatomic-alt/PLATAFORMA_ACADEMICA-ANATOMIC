/* ==========================================================================
   ANATOMIC — admin.js
   Panel de administración (privado). Roles: administrador (todo) y
   docente/editor (contenidos). Dashboard, CRUD de biblioteca, videoteca,
   PVP, exámenes, banco de preguntas y simulacros; gestión de usuarios;
   carga masiva CSV; edición JSON de procesos, temarios y matriz UNSA 2027;
   respaldos (exportar/importar) y registro de actividades.
   En modo demo todo persiste en localStorage; en producción en Supabase.
   ========================================================================== */
'use strict';

const ADMIN = {
  pestanaActual: 'dashboard',

  /* Definición de pestañas y roles con acceso. */
  PESTANAS: [
    { id: 'dashboard', titulo: 'Dashboard', roles: ['admin', 'editor'] },
    { id: 'biblioteca', titulo: 'Biblioteca', roles: ['admin', 'editor'] },
    { id: 'videoteca', titulo: 'Videoteca', roles: ['admin', 'editor'] },
    { id: 'pvp', titulo: 'PVP', roles: ['admin', 'editor'] },
    { id: 'preguntas', titulo: 'Banco de preguntas', roles: ['admin', 'editor'] },
    { id: 'simulacros', titulo: 'Simulacros', roles: ['admin', 'editor'] },
    { id: 'examenes', titulo: 'Exámenes', roles: ['admin', 'editor'] },
    { id: 'procesos', titulo: 'Procesos', roles: ['admin'] },
    { id: 'temarios', titulo: 'Temarios', roles: ['admin'] },
    { id: 'matriz', titulo: 'Matriz UNSA 2027', roles: ['admin'] },
    { id: 'usuarios', titulo: 'Usuarios', roles: ['admin'] },
    { id: 'csv', titulo: 'Carga CSV', roles: ['admin'] },
    { id: 'respaldos', titulo: 'Respaldos', roles: ['admin'] },
    { id: 'actividad', titulo: 'Actividad', roles: ['admin'] }
  ],

  render(cont) {
    cont.innerHTML = '';
    const permitidas = this.PESTANAS.filter((p) => p.roles.includes(A.usuario.rol));
    if (!permitidas.some((p) => p.id === this.pestanaActual)) {
      this.pestanaActual = 'dashboard';
    }

    const menu = A.utils.el('nav', { clase: 'menu-admin', 'aria-label': 'Menú del panel' });
    permitidas.forEach((p) => {
      menu.append(A.utils.el('button', {
        'aria-selected': String(p.id === this.pestanaActual),
        onclick: () => { this.pestanaActual = p.id; this.render(cont); }
      }, p.titulo));
    });

    const cuerpo = A.utils.el('div', { clase: 'panel-admin__contenido', id: 'adminCuerpo' });
    cont.append(
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('header', { clase: 'cabecera-seccion fila-flex' },
          A.utils.el('div', {},
            A.utils.el('h2', { texto: 'Panel de administración' }),
            A.utils.el('p', { clase: 'subtitulo', texto: 'Gestión de contenidos, usuarios y configuración de la plataforma.' })
          ),
          A.utils.el('span', { clase: 'chip chip--cian', texto: A.usuario.nombre }),
          A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', onclick: () => A.ir('inicio') }, 'Ver la web')
        ),
        A.utils.el('div', { clase: 'panel-admin' }, menu, cuerpo)
      )
    );

    const renderizador = {
      dashboard: () => this.pintarDashboard(cuerpo),
      biblioteca: () => this.crudBiblioteca(cuerpo),
      videoteca: () => this.crudVideoteca(cuerpo),
      pvp: () => this.crudPVP(cuerpo),
      preguntas: () => this.crudPreguntas(cuerpo),
      simulacros: () => this.crudSimulacros(cuerpo),
      examenes: () => this.crudExamenes(cuerpo),
      procesos: () => this.editorJSON(cuerpo, 'procesos', 'Procesos de admisión'),
      temarios: () => this.editorJSON(cuerpo, 'temarios', 'Temarios'),
      matriz: () => this.editorMatriz(cuerpo),
      usuarios: () => this.gestionUsuarios(cuerpo),
      csv: () => this.cargaCSV(cuerpo),
      respaldos: () => this.respaldos(cuerpo),
      actividad: () => this.actividad(cuerpo)
    }[this.pestanaActual];

    (renderizador || (() => this.pintarDashboard(cuerpo)))();
  },

  /* ==================== DASHBOARD ==================== */
  pintarDashboard(cont) {
    cont.innerHTML = '';
    const usuarios = A.auth.usuarios();
    const biblioteca = A.coleccion('biblioteca').biblioteca || [];
    const videos = A.coleccion('videoteca').videos || [];
    const practicas = A.coleccion('pvp').practicas || [];
    const preguntasPVP = practicas.reduce((s, p) => s + (p.preguntas || []).length, 0);
    const banco = A.coleccion('preguntas').preguntas || [];
    const simulacros = A.coleccion('examenes').simulacros || [];
    const examenes = A.coleccion('examenes').examenes || [];
    const intentosTotales = usuarios.reduce((s, u) =>
      s + A.al.obtener(A.claves.intentos(u.id), []).length, 0);

    const metricas = [
      { valor: usuarios.filter((u) => u.rol === 'estudiante').length, rotulo: 'Estudiantes' },
      { valor: usuarios.filter((u) => u.estado === 'activo').length, rotulo: 'Usuarios activos' },
      { valor: usuarios.filter((u) => u.estado === 'bloqueado').length, rotulo: 'Bloqueados' },
      { valor: biblioteca.length, rotulo: 'Materiales' },
      { valor: videos.length, rotulo: 'Videos' },
      { valor: preguntasPVP, rotulo: 'Preguntas PVP' },
      { valor: banco.length, rotulo: 'Banco de preguntas' },
      { valor: simulacros.length, rotulo: 'Simulacros' },
      { valor: examenes.length, rotulo: 'Exámenes' },
      { valor: intentosTotales, rotulo: 'Intentos totales' }
    ];

    cont.append(
      A.utils.el('div', { clase: 'malla' },
        metricas.map((m) => A.utils.el('div', { clase: 'dato-metrica' },
          A.utils.el('span', { clase: 'valor', texto: String(m.valor) }),
          A.utils.el('span', { clase: 'rotulo', texto: m.rotulo })
        ))
      ),
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Actividad reciente' }),
        this.actividadLista(8)
      )
    );
  },

  /* ==================== AYUDANTES DE FORMULARIO ==================== */
  /* Construye un formulario a partir de una definición de campos.
     Devuelve { formulario, datos() } para leer los valores. */
  formulario(campos, valores = {}) {
    const form = A.utils.el('form', { novalidate: true });
    campos.forEach((campo) => {
      const valor = valores[campo.clave] ?? '';
      const envoltura = A.utils.el('div', { clase: 'campo' });
      envoltura.append(A.utils.el('label', { clase: 'campo__etiqueta', for: 'f-' + campo.clave },
        campo.etiqueta + (campo.requerido ? ' *' : '')));
      if (campo.tipo === 'textarea') {
        envoltura.append(A.utils.el('textarea', { clase: 'entrada', id: 'f-' + campo.clave, rows: 5, texto: valor }));
      } else if (campo.tipo === 'select') {
        const sel = A.utils.el('select', { clase: 'entrada', id: 'f-' + campo.clave });
        (campo.opciones || []).forEach((op) => {
          sel.append(A.utils.el('option', { value: op.valor, texto: op.etiqueta }));
        });
        sel.value = String(valor);
        envoltura.append(sel);
      } else {
        envoltura.append(A.utils.el('input', {
          clase: 'entrada', id: 'f-' + campo.clave,
          type: campo.tipo || 'text', value: String(valor),
          placeholder: campo.placeholder || ''
        }));
      }
      if (campo.ayuda) {
        envoltura.append(A.utils.el('p', { clase: 'campo__ayuda', texto: campo.ayuda }));
      }
      form.append(envoltura);
    });

    const datos = () => {
      const salida = {};
      campos.forEach((campo) => {
        const nodo = document.getElementById('f-' + campo.clave);
        if (!nodo) return;
        let valor = nodo.value;
        if (campo.tipo === 'number') valor = Number(valor) || 0;
        if (campo.enteras) valor = valor.toString().split(',').map((x) => x.trim()).filter(Boolean);
        salida[campo.clave] = valor;
      });
      return salida;
    };
    return { formulario: form, datos };
  },

  /* Abre el modal editor (nuevo o edición) de una entidad. */
  modalEditor({ titulo, campos, valores, alGuardar }) {
    const { formulario, datos } = this.formulario(campos, valores);
    A.modal({
      titulo,
      subtitulo: 'Los cambios se guardan al pulsar Guardar.',
      contenido: formulario,
      grande: true,
      botones: [
        {
          texto: 'Guardar', clase: 'btn--primario', cerrar: false,
          accion: () => {
            const valoresNuevos = datos();
            const faltantes = campos.filter((c) => c.requerido &&
              (valoresNuevos[c.clave] === '' || valoresNuevos[c.clave] == null));
            if (faltantes.length) {
              A.toast('Completa: ' + faltantes.map((f) => f.etiqueta).join(', '), 'error');
              return;
            }
            alGuardar({ ...valores, ...valoresNuevos });
            document.querySelector('#modalFondo .btn-icono')?.click();
          }
        },
        { texto: 'Cancelar', clase: 'btn--fantasma' }
      ]
    });
  },

  /* Tabla CRUD genérica con botones de editar y eliminar. */
  crudGenerico(cont, { coleccion, titulo, campos, lista, guardar, nuevoValor, columnas }) {
    cont.innerHTML = '';
    const filas = lista();

    const cabecera = A.utils.el('header', { clase: 'fila-flex' },
      A.utils.el('div', {},
        A.utils.el('h3', { texto: titulo }),
        A.utils.el('p', { clase: 'subtitulo', texto: filas.length + ' registro(s). Edita, elimina o agrega nuevos.' })
      ),
      A.utils.el('button', {
        clase: 'btn btn--primario btn--compacto',
        onclick: () => this.modalEditor({
          titulo: 'Nuevo: ' + titulo,
          campos, valores: nuevoValor(),
          alGuardar: (valores) => {
            filas.push(valores);
            guardar(filas);
            A.registrarActividad('Creación', coleccion + ': ' + (valores.titulo || valores.nombre || valores.id));
            A.toast('Registro creado.', 'exito');
            this.render(document.getElementById('vista-admin'));
          }
        })
      }, A.icono('mas', 16), 'Nuevo'));

    const tabla = A.utils.el('div', { clase: 'tabla-envoltura' },
      A.utils.el('table', { clase: 'tabla' },
        A.utils.el('thead', {},
          A.utils.el('tr', {},
            columnas.map((c) => A.utils.el('th', { texto: c.etiqueta })),
            A.utils.el('th', { texto: 'Acciones' })
          )
        ),
        A.utils.el('tbody', {},
          filas.map((fila) => A.utils.el('tr', {},
            columnas.map((c) => A.utils.el('td', { texto: c.valor(fila) })),
            A.utils.el('td', {},
              A.utils.el('div', { clase: 'acciones-fila' },
                A.utils.el('button', {
                  clase: 'btn btn--fantasma',
                  'aria-label': 'Editar ' + (fila.titulo || fila.nombre || fila.id),
                  onclick: () => this.modalEditor({
                    titulo: 'Editar: ' + (fila.titulo || fila.nombre || fila.id),
                    campos, valores: fila,
                    alGuardar: (valores) => {
                      Object.assign(fila, valores);
                      guardar(filas);
                      A.registrarActividad('Edición', coleccion + ': ' + (fila.titulo || fila.nombre || fila.id));
                      A.toast('Cambios guardados.', 'exito');
                      this.render(document.getElementById('vista-admin'));
                    }
                  })
                }, A.icono('editar', 15), 'Editar'),
                A.utils.el('button', {
                  clase: 'btn btn--peligro',
                  'aria-label': 'Eliminar ' + (fila.titulo || fila.nombre || fila.id),
                  onclick: async () => {
                    if (!(await A.confirmar('¿Eliminar este registro de forma permanente?'))) return;
                    const idx = filas.indexOf(fila);
                    if (idx >= 0) filas.splice(idx, 1);
                    guardar(filas);
                    A.registrarActividad('Eliminación', coleccion + ': ' + (fila.titulo || fila.nombre || fila.id));
                    A.toast('Registro eliminado.');
                    this.render(document.getElementById('vista-admin'));
                  }
                }, A.icono('basura', 15), 'Eliminar')
              )
            )
          ))
        )
      )
    );
    cont.append(cabecera, tabla);
  },

  /* ==================== BIBLIOTECA ==================== */
  crudBiblioteca(cont) {
    const campos = [
      { clave: 'titulo', etiqueta: 'Título', requerido: true },
      { clave: 'editorial', etiqueta: 'Editorial' },
      { clave: 'curso', etiqueta: 'Curso', requerido: true },
      { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: [
        { valor: 'Compendio', etiqueta: 'Compendio' },
        { valor: 'Libro', etiqueta: 'Libro' },
        { valor: 'Separata', etiqueta: 'Separata' },
        { valor: 'Antología', etiqueta: 'Antología' }
      ] },
      { clave: 'anio', etiqueta: 'Año', tipo: 'number' },
      { clave: 'enlace', etiqueta: 'Enlace del material (PDF)', tipo: 'url', ayuda: 'Enlace externo o ruta relativa: assets/docs/mi-material.pdf' },
      { clave: 'portada', etiqueta: 'Portada (ruta de imagen)', tipo: 'url', ayuda: 'Por ejemplo: assets/img/portada-aritmetica.png' },
      { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
      { clave: 'etiquetas', etiqueta: 'Etiquetas (separadas por coma)', tipo: 'text', enteras: true }
    ];
    this.crudGenerico(cont, {
      coleccion: 'biblioteca',
      titulo: 'Biblioteca virtual',
      campos,
      lista: () => A.coleccion('biblioteca').biblioteca || [],
      guardar: (filas) => A.guardarColeccion('biblioteca', { biblioteca: filas }),
      nuevoValor: () => ({ id: A.utils.uid(), titulo: '', editorial: '', curso: '', tipo: 'Compendio', anio: new Date().getFullYear(), enlace: '', portada: '', descripcion: '', etiquetas: [], fechaRegistro: new Date().toISOString().slice(0, 10) }),
      columnas: [
        { etiqueta: 'Título', valor: (f) => f.titulo },
        { etiqueta: 'Curso', valor: (f) => f.curso },
        { etiqueta: 'Tipo', valor: (f) => f.tipo },
        { etiqueta: 'Enlace', valor: (f) => (f.enlace && f.enlace !== '#' ? 'Sí' : 'Pendiente') }
      ]
    });
  },

  /* ==================== VIDEOTECA ==================== */
  crudVideoteca(cont) {
    const cursos = this.cursosDelTemario();
    const campos = [
      { clave: 'titulo', etiqueta: 'Título de la clase', requerido: true },
      { clave: 'curso', etiqueta: 'Curso', tipo: 'select', opciones: cursos.map((c) => ({ valor: c, etiqueta: c })) },
      { clave: 'tema', etiqueta: 'Tema' },
      { clave: 'docente', etiqueta: 'Docente', requerido: true },
      { clave: 'proveedor', etiqueta: 'Proveedor', tipo: 'select', opciones: [
        { valor: 'YouTube', etiqueta: 'YouTube' }, { valor: 'Vimeo', etiqueta: 'Vimeo' }
      ] },
      { clave: 'idVideo', etiqueta: 'ID o URL del video', ayuda: 'Pega la URL completa de YouTube/Vimeo o solo el ID.' },
      { clave: 'permiso', etiqueta: 'Permiso', tipo: 'select', opciones: [
        { valor: 'publico', etiqueta: 'Público (todos)' },
        { valor: 'estudiante', etiqueta: 'Solo estudiantes' }
      ] },
      { clave: 'material', etiqueta: 'Material complementario (enlace)', tipo: 'url' },
      { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' }
    ];
    this.crudGenerico(cont, {
      coleccion: 'videoteca',
      titulo: 'Videoteca',
      campos,
      lista: () => A.coleccion('videoteca').videos || [],
      guardar: (filas) => A.guardarColeccion('videoteca', { videos: filas }),
      nuevoValor: () => ({ id: A.utils.uid(), titulo: '', curso: 'General', tema: '', docente: '', proveedor: 'YouTube', idVideo: '', permiso: 'estudiante', material: '', descripcion: '', fechaRegistro: new Date().toISOString().slice(0, 10) }),
      columnas: [
        { etiqueta: 'Título', valor: (f) => f.titulo },
        { etiqueta: 'Curso', valor: (f) => f.curso },
        { etiqueta: 'Docente', valor: (f) => f.docente },
        { etiqueta: 'Video', valor: (f) => (f.idVideo ? 'Sí' : 'Pendiente') }
      ]
    });
  },

  /* ==================== PVP (prácticas) ==================== */
  crudPVP(cont) {
    const cursos = this.cursosDelTemario();
    const campos = [
      { clave: 'titulo', etiqueta: 'Título de la práctica', requerido: true },
      { clave: 'curso', etiqueta: 'Curso', tipo: 'select', opciones: cursos.map((c) => ({ valor: c, etiqueta: c })) },
      { clave: 'tema', etiqueta: 'Tema' },
      { clave: 'dificultad', etiqueta: 'Dificultad', tipo: 'select', opciones: [
        { valor: 'facil', etiqueta: 'Fácil' }, { valor: 'media', etiqueta: 'Media' }, { valor: 'dificil', etiqueta: 'Difícil' }
      ] },
      { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
      { clave: 'preguntas', etiqueta: 'Preguntas (formato JSON)', tipo: 'textarea', ayuda: 'Arreglo JSON de preguntas: [{ "id": "p1", "enunciado": "…", "alternativas": ["…","…","…","…","…"], "correcta": 0, "explicacion": "…", "dificultad": "facil" }]. La alternativa correcta usa índice 0–4.' }
    ];

    const aTexto = (valor) => JSON.stringify(valor || [], null, 2);
    this.crudGenerico(cont, {
      coleccion: 'pvp',
      titulo: 'Prácticas PVP',
      campos,
      lista: () => A.coleccion('pvp').practicas || [],
      guardar: (filas) => A.guardarColeccion('pvp', { practicas: filas }),
      nuevoValor: () => ({ id: A.utils.uid(), titulo: '', curso: 'Razonamiento Matemático', tema: '', dificultad: 'media', descripcion: '', preguntas: [] }),
      columnas: [
        { etiqueta: 'Título', valor: (f) => f.titulo },
        { etiqueta: 'Curso', valor: (f) => f.curso },
        { etiqueta: 'Dificultad', valor: (f) => f.dificultad },
        { etiqueta: 'Preguntas', valor: (f) => String((f.preguntas || []).length) }
      ]
    });

    /* Al guardar, interpretar el textarea JSON de preguntas. */
    cont.append(A.utils.el('p', { clase: 'campo__ayuda', texto: 'La edición de preguntas se hace en JSON dentro del formulario: es la estructura del archivo data/pvp.json.' }));
  },

  /* Conversión de texto JSON ↔ arreglo al abrir/guardar PVP. */
  prepararCamposPVP(campos, valores) {
    const v = { ...valores };
    v.preguntas = JSON.stringify(v.preguntas || [], null, 2);
    return { campos, valores: v };
  },

  /* ==================== BANCO DE PREGUNTAS ==================== */
  crudPreguntas(cont) {
    const ejes = this.ejesDelTemario();
    const cursos = this.cursosDelTemario();
    const campos = [
      { clave: 'id', etiqueta: 'ID (único)', requerido: true },
      { clave: 'eje', etiqueta: 'Eje temático', tipo: 'select', opciones: ejes.map((e) => ({ valor: e, etiqueta: e })) },
      { clave: 'curso', etiqueta: 'Curso', tipo: 'select', opciones: cursos.map((c) => ({ valor: c, etiqueta: c })) },
      { clave: 'tema', etiqueta: 'Tema' },
      { clave: 'dificultad', etiqueta: 'Dificultad', tipo: 'select', opciones: [
        { valor: 'facil', etiqueta: 'Fácil' }, { valor: 'media', etiqueta: 'Media' }, { valor: 'dificil', etiqueta: 'Difícil' }
      ] },
      { clave: 'enunciado', etiqueta: 'Enunciado', tipo: 'textarea', requerido: true },
      { clave: 'alt1', etiqueta: 'Alternativa A', requerido: true },
      { clave: 'alt2', etiqueta: 'Alternativa B', requerido: true },
      { clave: 'alt3', etiqueta: 'Alternativa C', requerido: true },
      { clave: 'alt4', etiqueta: 'Alternativa D', requerido: true },
      { clave: 'alt5', etiqueta: 'Alternativa E', requerido: true },
      { clave: 'correcta', etiqueta: 'Alternativa correcta', tipo: 'select', opciones: [
        { valor: '0', etiqueta: 'A' }, { valor: '1', etiqueta: 'B' }, { valor: '2', etiqueta: 'C' }, { valor: '3', etiqueta: 'D' }, { valor: '4', etiqueta: 'E' }
      ] },
      { clave: 'explicacion', etiqueta: 'Explicación', tipo: 'textarea' }
    ];

    cont.innerHTML = '';
    const banco = A.coleccion('preguntas').preguntas || [];

    cont.append(
      A.utils.el('header', { clase: 'fila-flex' },
        A.utils.el('div', {},
          A.utils.el('h3', { texto: 'Banco de preguntas (simulacros)' }),
          A.utils.el('p', { clase: 'subtitulo', texto: banco.length + ' preguntas disponibles para armar simulacros.' })
        ),
        A.utils.el('button', {
          clase: 'btn btn--primario btn--compacto',
          onclick: () => {
            const valores = { id: 'q' + String(banco.length + 1).padStart(3, '0'), correcta: '0', dificultad: 'media', eje: ejes[0], curso: cursos[0] };
            this.modalEditor({
              titulo: 'Nueva pregunta',
              campos,
              valores: this.planasDePregunta(valores),
              alGuardar: (v) => {
                banco.push(this.redondearPregunta(v, valores.id));
                A.guardarColeccion('preguntas', { preguntas: banco });
                A.registrarActividad('Creación', 'pregunta: ' + v.id);
                A.toast('Pregunta creada.', 'exito');
                this.render(document.getElementById('vista-admin'));
              }
            });
          }
        }, A.icono('mas', 16), 'Nueva')
      ),
      A.utils.el('div', { clase: 'tabla-envoltura' },
        A.utils.el('table', { clase: 'tabla' },
          A.utils.el('thead', {},
            A.utils.el('tr', {}, ['ID', 'Eje', 'Curso', 'Dificultad', 'Acciones'].map((t) => A.utils.el('th', { texto: t })))
          ),
          A.utils.el('tbody', {},
            banco.map((p) => A.utils.el('tr', {},
              A.utils.el('td', { texto: p.id }),
              A.utils.el('td', { texto: p.eje }),
              A.utils.el('td', { texto: p.curso }),
              A.utils.el('td', { texto: p.dificultad }),
              A.utils.el('td', {},
                A.utils.el('div', { clase: 'acciones-fila' },
                  A.utils.el('button', {
                    clase: 'btn btn--fantasma',
                    onclick: () => this.modalEditor({
                      titulo: 'Editar pregunta ' + p.id,
                      campos,
                      valores: this.planasDePregunta(p),
                      alGuardar: (v) => {
                        Object.assign(p, this.redondearPregunta(v, p.id));
                        A.guardarColeccion('preguntas', { preguntas: banco });
                        A.registrarActividad('Edición', 'pregunta: ' + p.id);
                        A.toast('Pregunta actualizada.', 'exito');
                        this.render(document.getElementById('vista-admin'));
                      }
                    })
                  }, A.icono('editar', 15), 'Editar'),
                  A.utils.el('button', {
                    clase: 'btn btn--peligro',
                    onclick: async () => {
                      if (!(await A.confirmar('¿Eliminar la pregunta ' + p.id + '?'))) return;
                      banco.splice(banco.indexOf(p), 1);
                      A.guardarColeccion('preguntas', { preguntas: banco });
                      A.registrarActividad('Eliminación', 'pregunta: ' + p.id);
                      this.render(document.getElementById('vista-admin'));
                    }
                  }, A.icono('basura', 15), 'Eliminar')
                )
              )
            ))
          )
        )
      )
    );
  },

  /* Aplana una pregunta para el formulario (alternativas sueltas). */
  planasDePregunta(p) {
    const [alt1, alt2, alt3, alt4, alt5] = (p.alternativas || []).concat(['', '', '', '', '']);
    return { ...p, alt1, alt2, alt3, alt4, alt5, correcta: String(p.correcta ?? 0) };
  },

  /* Reconstruye la pregunta a partir del formulario. */
  redondearPregunta(v, id) {
    return {
      id: v.id || id,
      eje: v.eje, curso: v.curso, tema: v.tema, dificultad: v.dificultad,
      enunciado: v.enunciado,
      alternativas: [v.alt1, v.alt2, v.alt3, v.alt4, v.alt5].filter((x) => x !== ''),
      correcta: Number(v.correcta) || 0,
      explicacion: v.explicacion
    };
  },

  /* ==================== SIMULACROS ==================== */
  crudSimulacros(cont) {
    const ejes = this.ejesDelTemario();
    const campos = [
      { clave: 'id', etiqueta: 'ID', requerido: true },
      { clave: 'nombre', etiqueta: 'Nombre del simulacro', requerido: true },
      { clave: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea' },
      { clave: 'duracionMinutos', etiqueta: 'Duración (minutos)', tipo: 'number' },
      { clave: 'cantidadPreguntas', etiqueta: 'Cantidad de preguntas', tipo: 'number' },
      { clave: 'eje', etiqueta: 'Filtro por eje (opcional)', tipo: 'select', opciones: [{ valor: '', etiqueta: '(todos los ejes)' }].concat(ejes.map((e) => ({ valor: e, etiqueta: e }))) }
    ];
    const examenObj = () => A.coleccion('examenes');
    this.crudGenerico(cont, {
      coleccion: 'simulacros',
      titulo: 'Simulacros',
      campos,
      lista: () => examenObj().simulacros || [],
      guardar: (filas) => {
        const obj = { ...examenObj(), simulacros: filas };
        A.guardarColeccion('examenes', obj);
      },
      nuevoValor: () => ({ id: A.utils.uid(), nombre: '', descripcion: '', duracionMinutos: 20, cantidadPreguntas: 12, filtro: {} }),
      columnas: [
        { etiqueta: 'Nombre', valor: (f) => f.nombre },
        { etiqueta: 'Preguntas', valor: (f) => String(f.cantidadPreguntas) },
        { etiqueta: 'Minutos', valor: (f) => String(f.duracionMinutos) },
        { etiqueta: 'Filtro', valor: (f) => f.eje || (f.filtro && (f.filtro.eje || (f.filtro.simulacro && 'Simulacro cerrado'))) || '—' }
      ]
    });
  },

  /* ==================== EXÁMENES (repositorio) ==================== */
  crudExamenes(cont) {
    const campos = [
      { clave: 'titulo', etiqueta: 'Título', requerido: true },
      { clave: 'universidad', etiqueta: 'Universidad' },
      { clave: 'anio', etiqueta: 'Año', tipo: 'number' },
      { clave: 'proceso', etiqueta: 'Proceso' },
      { clave: 'area', etiqueta: 'Área' },
      { clave: 'enlace', etiqueta: 'Enlace del examen (PDF)', tipo: 'url', ayuda: 'Sube el PDF a assets/docs y registra la ruta, o un enlace externo autorizado.' },
      { clave: 'solucionario', etiqueta: 'Enlace del solucionario', tipo: 'url' },
      { clave: 'clave', etiqueta: 'Clave de respuestas' },
      { clave: 'nota', etiqueta: 'Nota interna', tipo: 'textarea' }
    ];
    const examenObj = () => A.coleccion('examenes');
    this.crudGenerico(cont, {
      coleccion: 'examenes',
      titulo: 'Repositorio de exámenes',
      campos,
      lista: () => examenObj().examenes || [],
      guardar: (filas) => {
        const obj = { ...examenObj(), examenes: filas };
        A.guardarColeccion('examenes', obj);
      },
      nuevoValor: () => ({ id: A.utils.uid(), titulo: '', universidad: 'UNSA', anio: new Date().getFullYear(), proceso: 'Ordinario', area: 'Ingenierías', enlace: '', solucionario: '', clave: '', nota: '' }),
      columnas: [
        { etiqueta: 'Título', valor: (f) => f.titulo },
        { etiqueta: 'Año', valor: (f) => String(f.anio) },
        { etiqueta: 'Proceso', valor: (f) => f.proceso },
        { etiqueta: 'Area', valor: (f) => f.area },
        { etiqueta: 'PDF', valor: (f) => (f.enlace ? 'Sí' : 'Pendiente') }
      ]
    });
  },

  /* Catálogos derivados del temario para los formularios. */
  ejesDelTemario() {
    const temario = (A.coleccion('temarios').temarios || [])[0] || {};
    return (temario.ejes || []).map((e) => e.nombre);
  },

  cursosDelTemario() {
    const temario = (A.coleccion('temarios').temarios || [])[0] || {};
    return ['General'].concat(
      (temario.ejes || []).flatMap((e) => (e.cursos || []).map((c) => c.nombre))
    );
  },

  /* ==================== EDITORES JSON (procesos / temarios) ==================== */
  editorJSON(cont, nombreColeccion, titulo) {
    cont.innerHTML = '';
    const datos = A.coleccion(nombreColeccion);
    cont.append(
      A.utils.el('header', {},
        A.utils.el('h3', { texto: 'Editor: ' + titulo }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Edita el JSON con cuidado (misma estructura que data/' + nombreColeccion + '.json). Valida antes de guardar; también puedes descargar una copia.' })
      ),
      A.utils.el('div', { clase: 'editor-json' },
        A.utils.el('textarea', { id: 'jsonEditor', 'aria-label': 'Editor JSON de ' + titulo, spellcheck: 'false' })
      ),
      A.utils.el('div', { clase: 'fila-flex', style: 'margin-top:10px' },
        A.utils.el('button', { clase: 'btn btn--secundario btn--compacto', id: 'btnJsonValidar' }, A.icono('check', 16), 'Validar'),
        A.utils.el('button', { clase: 'btn btn--primario btn--compacto', id: 'btnJsonGuardar' }, A.icono('subir', 16), 'Guardar'),
        A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', id: 'btnJsonDescargar' }, A.icono('descargar', 16), 'Descargar copia'),
        A.utils.el('span', { clase: 'estado-json', id: 'jsonEstado', texto: 'Listo para validar.' })
      )
    );
    const area = document.getElementById('jsonEditor');
    area.value = JSON.stringify(datos, null, 2);

    document.getElementById('btnJsonValidar').onclick = () => {
      try {
        JSON.parse(area.value);
        document.getElementById('jsonEstado').textContent = 'JSON válido ✓';
        document.getElementById('jsonEstado').className = 'estado-json ok';
      } catch (e) {
        document.getElementById('jsonEstado').textContent = 'Error: ' + e.message;
        document.getElementById('jsonEstado').className = 'estado-json error';
      }
    };
    document.getElementById('btnJsonGuardar').onclick = () => {
      try {
        const nuevo = JSON.parse(area.value);
        A.guardarColeccion(nombreColeccion, nuevo);
        A.registrarActividad('Edición JSON', nombreColeccion);
        A.toast('Datos guardados en el navegador (ediciones demo).', 'exito');
        document.getElementById('jsonEstado').textContent = 'Guardado ✓ (localStorage)';
      } catch (e) {
        document.getElementById('jsonEstado').textContent = 'Error: ' + e.message;
        document.getElementById('jsonEstado').className = 'estado-json error';
      }
    };
    document.getElementById('btnJsonDescargar').onclick = () => this.descargarArchivo(
      nombreColeccion + '-respaldo.json', area.value
    );
  },

  /* ==================== MATRIZ UNSA 2027 ==================== */
  editorMatriz(cont) {
    cont.innerHTML = '';
    const matriz = A.coleccion('matriz-unsa-2027');
    cont.append(
      A.utils.el('header', {},
        A.utils.el('h3', { texto: 'Matriz de evaluación UNSA 2027' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Fuente: ' + (matriz.fuente || '—') + '. Estado actual: ' + (matriz.estado || '—') })
      ),
      A.utils.el('div', { clase: 'aviso-provisional' },
        A.icono('alerta', 18),
        A.utils.el('span', {},
          A.utils.el('strong', { texto: 'PROVISIONAL – verificar con la resolución oficial. ' }),
          'Cambia preguntas o puntajes por asignatura; usa "Recalcular totales" para que las sumas por eje y área queden consistentes.'
        )
      ),
      A.utils.el('div', { clase: 'editor-json' },
        A.utils.el('textarea', { id: 'matrizEditor', 'aria-label': 'Editor JSON de la matriz', spellcheck: 'false' })
      ),
      A.utils.el('div', { clase: 'fila-flex', style: 'margin-top:10px' },
        A.utils.el('button', { clase: 'btn btn--secundario btn--compacto', id: 'btnMatrizValidar' }, A.icono('check', 16), 'Validar'),
        A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', id: 'btnMatrizRecalcular' }, A.icono('calculadora', 16), 'Recalcular totales'),
        A.utils.el('button', { clase: 'btn btn--primario btn--compacto', id: 'btnMatrizGuardar' }, A.icono('subir', 16), 'Guardar'),
        A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', id: 'btnMatrizDescargar' }, A.icono('descargar', 16), 'Descargar copia'),
        A.utils.el('span', { clase: 'estado-json', id: 'matrizEstado', texto: 'Puntaje por respuesta correcta; penalización en 0 por defecto.' })
      )
    );
    const area = document.getElementById('matrizEditor');
    area.value = JSON.stringify(matriz, null, 2);

    document.getElementById('btnMatrizValidar').onclick = () => {
      try {
        JSON.parse(area.value);
        document.getElementById('matrizEstado').textContent = 'JSON válido ✓';
        document.getElementById('matrizEstado').className = 'estado-json ok';
      } catch (e) {
        document.getElementById('matrizEstado').textContent = 'Error: ' + e.message;
        document.getElementById('matrizEstado').className = 'estado-json error';
      }
    };

    /* Recalcula totales por asignatura, eje y área a partir de preguntas × puntaje. */
    const recalcular = () => {
      try {
        const m = JSON.parse(area.value);
        let problemas = 0;
        (m.areas || []).forEach((areaMatriz) => {
          let sumaPreguntas = 0, sumaPuntos = 0;
          (areaMatriz.ejes || []).forEach((eje) => {
            let ejePreguntas = 0, ejePuntos = 0;
            (eje.asignaturas || []).forEach((asig) => {
              asig.puntajeTotal = Number((asig.preguntas * asig.puntajePorPregunta).toFixed(6));
              ejePreguntas += asig.preguntas;
              ejePuntos += asig.puntajeTotal;
            });
            eje.totalPreguntas = ejePreguntas;
            eje.puntajeTotal = Number(ejePuntos.toFixed(6));
            sumaPreguntas += ejePreguntas;
            sumaPuntos += ejePuntos;
          });
          areaMatriz.totalPreguntas = sumaPreguntas;
          areaMatriz.puntajeMaximo = Number(sumaPuntos.toFixed(6));
          if (sumaPreguntas !== 80) problemas++;
        });
        area.value = JSON.stringify(m, null, 2);
        document.getElementById('matrizEstado').textContent =
          'Recalculado ✓ (' + (m.areas || []).length + ' áreas). ' +
          (problemas ? 'Ojo: hay áreas sin 80 preguntas en total.' : 'Todas las áreas suman 80 preguntas.');
        document.getElementById('matrizEstado').className = 'estado-json ' + (problemas ? 'error' : 'ok');
      } catch (e) {
        document.getElementById('matrizEstado').textContent = 'Error: ' + e.message;
        document.getElementById('matrizEstado').className = 'estado-json error';
      }
    };
    document.getElementById('btnMatrizRecalcular').onclick = recalcular;

    document.getElementById('btnMatrizGuardar').onclick = () => {
      try {
        const m = JSON.parse(area.value);
        A.guardarColeccion('matriz-unsa-2027', m);
        A.registrarActividad('Edición', 'matriz UNSA 2027');
        A.toast('Matriz guardada. La calculadora ya usa los nuevos valores.', 'exito');
      } catch (e) {
        document.getElementById('matrizEstado').textContent = 'Error: ' + e.message;
        document.getElementById('matrizEstado').className = 'estado-json error';
      }
    };
    document.getElementById('btnMatrizDescargar').onclick = () =>
      this.descargarArchivo('matriz-unsa-2027-respaldo.json', area.value);
  },

  /* ==================== GESTIÓN DE USUARIOS ==================== */
  gestionUsuarios(cont) {
    cont.innerHTML = '';
    const usuarios = A.auth.usuarios();

    cont.append(
      A.utils.el('header', { clase: 'fila-flex' },
        A.utils.el('div', {},
          A.utils.el('h3', { texto: 'Usuarios' }),
          A.utils.el('p', { clase: 'subtitulo', texto: usuarios.length + ' cuenta(s). Crea, bloquea, habilita, cambia el rol o elimina.' })
        ),
        A.utils.el('button', {
          clase: 'btn btn--primario btn--compacto',
          onclick: () => this.modalEditor({
            titulo: 'Nuevo usuario',
            campos: [
              { clave: 'nombre', etiqueta: 'Nombre completo', requerido: true },
              { clave: 'correo', etiqueta: 'Correo', requerido: true },
              { clave: 'clave', etiqueta: 'Contraseña inicial', requerido: true, ayuda: 'Mínimo 8 caracteres con letras y números.' },
              { clave: 'rol', etiqueta: 'Rol', tipo: 'select', opciones: [
                { valor: 'estudiante', etiqueta: 'Estudiante' },
                { valor: 'editor', etiqueta: 'Docente / Editor' },
                { valor: 'admin', etiqueta: 'Administrador' }
              ] },
              { clave: 'proceso', etiqueta: 'Proceso', tipo: 'select', opciones: ['ceprunsa', 'ordinario', 'quintos'].map((p) => ({ valor: p, etiqueta: p })) },
              { clave: 'area', etiqueta: 'Área', tipo: 'select', opciones: [
                { valor: 'ingenierias', etiqueta: 'Ingenierías' },
                { valor: 'biomedicas', etiqueta: 'Biomédicas' },
                { valor: 'sociales', etiqueta: 'Sociales' }
              ] },
              { clave: 'carrera', etiqueta: 'Carrera de interés' }
            ],
            valores: { rol: 'estudiante', proceso: 'ordinario', area: 'sociales' },
            alGuardar: async (v) => {
              if (usuarios.some((u) => u.correo === v.correo)) {
                A.toast('Ese correo ya existe.', 'error');
                return;
              }
              usuarios.push({
                id: A.utils.uid(),
                nombre: v.nombre, correo: v.correo,
                claveHash: await A.auth.hashClave(v.clave),
                rol: v.rol, estado: 'activo',
                proceso: v.proceso, area: v.area, carrera: v.carrera,
                creadoEn: new Date().toISOString()
              });
              A.auth.guardarUsuarios(usuarios);
              A.registrarActividad('Creación de usuario', v.correo);
              A.toast('Usuario creado.', 'exito');
              this.render(document.getElementById('vista-admin'));
            }
          })
        }, A.icono('mas', 16), 'Nuevo usuario')
      ),
      A.utils.el('div', { clase: 'tabla-envoltura' },
        A.utils.el('table', { clase: 'tabla' },
          A.utils.el('thead', {},
            A.utils.el('tr', {}, ['Nombre', 'Correo', 'Rol', 'Estado', 'Acciones'].map((t) => A.utils.el('th', { texto: t })))
          ),
          A.utils.el('tbody', {},
            usuarios.map((u) => A.utils.el('tr', {},
              A.utils.el('td', { texto: u.nombre }),
              A.utils.el('td', { texto: u.correo }),
              A.utils.el('td', { texto: u.rol }),
              A.utils.el('td', {},
                A.utils.el('span', { clase: 'chip ' + (u.estado === 'activo' ? 'chip--exito' : 'chip--error'), texto: u.estado })
              ),
              A.utils.el('td', {},
                A.utils.el('div', { clase: 'acciones-fila' },
                  A.utils.el('button', {
                    clase: 'btn btn--fantasma',
                    title: u.estado === 'bloqueado' ? 'Habilitar' : 'Bloquear',
                    onclick: () => {
                      u.estado = u.estado === 'bloqueado' ? 'activo' : 'bloqueado';
                      A.auth.guardarUsuarios(usuarios);
                      A.registrarActividad('Cambio de estado', u.correo + ' → ' + u.estado);
                      this.render(document.getElementById('vista-admin'));
                    }
                  }, A.icono('candado', 15), u.estado === 'bloqueado' ? 'Habilitar' : 'Bloquear'),
                  A.utils.el('button', {
                    clase: 'btn btn--fantasma',
                    title: 'Cambiar rol',
                    onclick: () => {
                      const orden = ['estudiante', 'editor', 'admin'];
                      u.rol = orden[(orden.indexOf(u.rol) + 1) % orden.length];
                      A.auth.guardarUsuarios(usuarios);
                      A.registrarActividad('Cambio de rol', u.correo + ' → ' + u.rol);
                      this.render(document.getElementById('vista-admin'));
                    }
                  }, A.icono('escudo', 15), 'Rol: ' + u.rol),
                  A.utils.el('button', {
                    clase: 'btn btn--peligro',
                    onclick: async () => {
                      if (!(await A.confirmar('¿Eliminar a ' + u.nombre + '? Su progreso también se perderá.'))) return;
                      usuarios.splice(usuarios.indexOf(u), 1);
                      A.auth.guardarUsuarios(usuarios);
                      A.al.borrar(A.claves.progreso(u.id));
                      A.al.borrar(A.claves.intentos(u.id));
                      A.registrarActividad('Eliminación de usuario', u.correo);
                      this.render(document.getElementById('vista-admin'));
                    }
                  }, A.icono('basura', 15), 'Eliminar')
                )
              )
            ))
          )
        )
      )
    );
  },

  /* ==================== CARGA MASIVA CSV ==================== */
  cargaCSV(cont) {
    cont.innerHTML = '';
    cont.append(
      A.utils.el('header', {},
        A.utils.el('h3', { texto: 'Carga masiva por CSV' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Pega el contenido de un CSV o carga el archivo; revisa la vista previa e impórtalo. Plantillas en assets/docs (plantilla-biblioteca.csv, plantilla-videoteca.csv, plantilla-preguntas.csv, plantilla-usuarios.csv).' })
      ),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('div', { clase: 'campo campo-inline' },
          A.utils.el('label', { clase: 'campo__etiqueta', for: 'csvDestino' }, 'Destino'),
          A.utils.el('select', { clase: 'entrada', id: 'csvDestino' },
            [
              { valor: 'biblioteca', etiqueta: 'Biblioteca' },
              { valor: 'videoteca', etiqueta: 'Videoteca' },
              { valor: 'preguntas', etiqueta: 'Banco de preguntas' },
              { valor: 'usuarios', etiqueta: 'Usuarios' }
            ].map((o) => A.utils.el('option', { value: o.valor, texto: o.etiqueta }))
          )
        ),
        A.utils.el('div', { clase: 'campo campo-inline' },
          A.utils.el('label', { clase: 'campo__etiqueta', for: 'csvArchivo' }, 'Archivo CSV'),
          A.utils.el('input', { clase: 'entrada', id: 'csvArchivo', type: 'file', accept: '.csv,text/csv' })
        )
      ),
      A.utils.el('div', { clase: 'campo' },
        A.utils.el('label', { clase: 'campo__etiqueta', for: 'csvTexto' }, 'O pega aquí el contenido CSV (primera fila: encabezados)'),
        A.utils.el('textarea', { clase: 'entrada', id: 'csvTexto', rows: 8, placeholder: 'titulo,curso,tipo,enlace,editorial…' })
      ),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('button', { clase: 'btn btn--secundario btn--compacto', id: 'btnCsvPrever' }, A.icono('ojo', 16), 'Vista previa'),
        A.utils.el('button', { clase: 'btn btn--primario btn--compacto', id: 'btnCsvImportar' }, A.icono('subir', 16), 'Importar'),
        A.utils.el('span', { clase: 'estado-json', id: 'csvEstado', texto: 'Sin datos aún.' })
      ),
      A.utils.el('div', { id: 'csvPrevia' })
    );

    document.getElementById('csvArchivo').addEventListener('change', (e) => {
      const archivo = e.target.files[0];
      if (!archivo) return;
      archivo.text().then((t) => { document.getElementById('csvTexto').value = t; });
    });

    const leer = () => {
      const texto = document.getElementById('csvTexto').value.trim();
      if (!texto) return null;
      return this.parsearCSV(texto);
    };

    document.getElementById('btnCsvPrever').onclick = () => {
      const filas = leer();
      const estado = document.getElementById('csvEstado');
      const previa = document.getElementById('csvPrevia');
      previa.innerHTML = '';
      if (!filas) { estado.textContent = 'Pega o carga un CSV primero.'; estado.className = 'estado-json error'; return; }
      estado.textContent = `${filas.length - 1} fila(s) detectadas con ${filas[0].length} columna(s).`;
      estado.className = 'estado-json ok';
      previa.append(
        A.utils.el('div', { clase: 'tabla-envoltura', style: 'margin-top:10px' },
          A.utils.el('table', { clase: 'tabla' },
            A.utils.el('thead', {}, A.utils.el('tr', {}, filas[0].map((c) => A.utils.el('th', { texto: c })))),
            A.utils.el('tbody', {}, filas.slice(1, 6).map((f) =>
              A.utils.el('tr', {}, f.map((c) => A.utils.el('td', { texto: c })))))
          )
        )
      );
    };

    document.getElementById('btnCsvImportar').onclick = async () => {
      const filas = leer();
      const estado = document.getElementById('csvEstado');
      if (!filas || filas.length < 2) {
        estado.textContent = 'No hay filas para importar.';
        estado.className = 'estado-json error';
        return;
      }
      const destino = document.getElementById('csvDestino').value;
      const [encabezados, ...datos] = filas;
      const objetos = datos.filter((f) => f.length === encabezados.length)
        .map((f) => Object.fromEntries(encabezados.map((c, i) => [c, f[i]])));

      if (destino === 'usuarios') {
        const usuarios = A.auth.usuarios();
        for (const o of objetos) {
          if (!o.correo || usuarios.some((u) => u.correo === o.correo)) continue;
          usuarios.push({
            id: A.utils.uid(),
            nombre: o.nombre || o.correo,
            correo: o.correo,
            claveHash: await A.auth.hashClave(o.clave || 'Anatomic2027'),
            rol: ['admin', 'editor'].includes(o.rol) ? o.rol : 'estudiante',
            estado: 'activo',
            proceso: o.proceso || 'ordinario',
            area: o.area || 'sociales',
            carrera: o.carrera || '',
            creadoEn: new Date().toISOString()
          });
        }
        A.auth.guardarUsuarios(usuarios);
        A.registrarActividad('Carga CSV', usuarios.length + ' usuarios totales');
      } else if (destino === 'biblioteca') {
        const actuales = A.coleccion('biblioteca').biblioteca || [];
        objetos.forEach((o) => actuales.push({
          id: A.utils.uid(),
          titulo: o.titulo || '', editorial: o.editorial || '', curso: o.curso || '',
          tipo: o.tipo || 'Compendio', anio: Number(o.anio) || 2026,
          descripcion: o.descripcion || '', portada: o.portada || '',
          enlace: o.enlace || '', etiquetas: (o.etiquetas || '').split(',').map((x) => x.trim()).filter(Boolean),
          fechaRegistro: new Date().toISOString().slice(0, 10)
        }));
        A.guardarColeccion('biblioteca', { biblioteca: actuales });
        A.registrarActividad('Carga CSV', 'biblioteca: +' + objetos.length);
      } else if (destino === 'videoteca') {
        const actuales = A.coleccion('videoteca').videos || [];
        objetos.forEach((o) => actuales.push({
          id: A.utils.uid(),
          titulo: o.titulo || '', curso: o.curso || 'General', tema: o.tema || '',
          docente: o.docente || '', proveedor: o.proveedor || 'YouTube',
          idVideo: o.idVideo || '', permiso: o.permiso || 'estudiante',
          material: o.material || '', descripcion: o.descripcion || '',
          fechaRegistro: new Date().toISOString().slice(0, 10)
        }));
        A.guardarColeccion('videoteca', { videos: actuales });
        A.registrarActividad('Carga CSV', 'videoteca: +' + objetos.length);
      } else if (destino === 'preguntas') {
        const banco = A.coleccion('preguntas').preguntas || [];
        objetos.forEach((o) => banco.push({
          id: o.id || A.utils.uid(),
          eje: o.eje || 'Aptitud Académica', curso: o.curso || '', tema: o.tema || '',
          dificultad: o.dificultad || 'media',
          enunciado: o.enunciado || '',
          alternativas: [o.alt1, o.alt2, o.alt3, o.alt4, o.alt5].filter(Boolean),
          correcta: Number(o.correcta) || 0,
          explicacion: o.explicacion || ''
        }));
        A.guardarColeccion('preguntas', { preguntas: banco });
        A.registrarActividad('Carga CSV', 'preguntas: +' + objetos.length);
      }
      estado.textContent = `Importadas ${objetos.length} fila(s) a ${destino}.`;
      estado.className = 'estado-json ok';
      A.toast('Importación completada.', 'exito');
    };
  },

  /* Analizador CSV con soporte de comillas y separadores , o ; */
  parsearCSV(texto) {
    const filas = [];
    let fila = [], campo = '', entreComillas = false;
    const separadores = (texto.match(/;/g) || []).length > (texto.match(/,/g) || []).length ? [';', ','] : [',', ';'];
    const sep = separadores[0];
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (entreComillas) {
        if (c === '"') {
          if (texto[i + 1] === '"') { campo += '"'; i++; }
          else entreComillas = false;
        } else campo += c;
      } else if (c === '"') {
        entreComillas = true;
      } else if (c === sep) {
        fila.push(campo.trim()); campo = '';
      } else if (c === '\n') {
        fila.push(campo.trim()); campo = '';
        if (fila.some((x) => x !== '')) filas.push(fila);
        fila = [];
      } else if (c !== '\r') {
        campo += c;
      }
    }
    fila.push(campo.trim());
    if (fila.some((x) => x !== '')) filas.push(fila);
    return filas;
  },

  /* ==================== RESPALDOS ==================== */
  respaldos(cont) {
    cont.innerHTML = '';
    cont.append(
      A.utils.el('header', {},
        A.utils.el('h3', { texto: 'Respaldos de la información' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Exporta toda la información editable (contenidos, usuarios y actividades) en un solo JSON, o importa un respaldo anterior. En producción, usa además los respaldos automáticos de Supabase.' })
      ),
      A.utils.el('div', { clase: 'rejilla-2' },
        A.utils.el('div', { clase: 'tarjeta' },
          A.utils.el('h4', { texto: 'Exportar' }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Descarga un respaldo completo en JSON con fecha incluida.' }),
          A.utils.el('button', { clase: 'btn btn--primario', onclick: () => this.exportarTodo() }, A.icono('descargar', 16), 'Exportar todo')
        ),
        A.utils.el('div', { clase: 'tarjeta' },
          A.utils.el('h4', { texto: 'Importar' }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Restaura un respaldo exportado previamente (reemplaza las ediciones actuales).' }),
          A.utils.el('input', { clase: 'entrada', type: 'file', id: 'archivoRespaldo', accept: '.json,application/json' }),
          A.utils.el('button', { clase: 'btn btn--secundario', style: 'margin-top:10px', onclick: () => this.importarRespaldo() }, A.icono('subir', 16), 'Importar respaldo')
        )
      ),
      A.utils.el('div', { clase: 'tarjeta', style: 'margin-top:14px' },
        A.utils.el('h4', { texto: 'Restaurar datos de fábrica (demo)' }),
        A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Elimina las ediciones del administrador y vuelve a los JSON originales del repositorio. No borra usuarios.' }),
        A.utils.el('button', {
          clase: 'btn btn--peligro',
          onclick: async () => {
            if (!(await A.confirmar('Se eliminarán todas las ediciones de contenido (no los usuarios). ¿Continuar?'))) return;
            const ediciones = { ...A.ediciones };
            ['biblioteca', 'videoteca', 'pvp', 'examenes', 'preguntas', 'procesos', 'temarios', 'matriz-unsa-2027'].forEach((k) => delete ediciones[k]);
            A.ediciones = ediciones;
            A.al.guardar(A.claves.ediciones, ediciones);
            A.registrarActividad('Restauración', 'datos de fábrica');
            A.toast('Contenidos restaurados a los JSON originales.', 'exito');
            this.render(document.getElementById('vista-admin'));
          }
        }, A.icono('refrescar', 16), 'Restaurar contenidos')
      )
    );
  },

  exportarTodo() {
    const respaldo = {
      generadoEn: new Date().toISOString(),
      plataforma: 'ANATOMIC',
      modo: A.modo,
      biblioteca: A.coleccion('biblioteca'),
      videoteca: A.coleccion('videoteca'),
      pvp: A.coleccion('pvp'),
      examenes: A.coleccion('examenes'),
      preguntas: A.coleccion('preguntas'),
      procesos: A.coleccion('procesos'),
      temarios: A.coleccion('temarios'),
      'matriz-unsa-2027': A.coleccion('matriz-unsa-2027'),
      usuarios: A.auth.usuarios(),
      actividad: A.al.obtener(A.claves.actividad, [])
    };
    this.descargarArchivo(
      'anatomic-respaldo-' + new Date().toISOString().slice(0, 10) + '.json',
      JSON.stringify(respaldo, null, 2)
    );
    A.registrarActividad('Exportación', 'respaldo completo');
  },

  importarRespaldo() {
    const entrada = document.getElementById('archivoRespaldo');
    const archivo = entrada.files && entrada.files[0];
    if (!archivo) { A.toast('Selecciona primero un archivo de respaldo.', 'error'); return; }
    archivo.text().then((texto) => {
      try {
        const respaldo = JSON.parse(texto);
        const claves = ['biblioteca', 'videoteca', 'pvp', 'examenes', 'preguntas', 'procesos', 'temarios', 'matriz-unsa-2027'];
        let aplicadas = 0;
        claves.forEach((k) => {
          if (respaldo[k] !== undefined) { A.guardarColeccion(k, respaldo[k]); aplicadas++; }
        });
        if (respaldo.usuarios) A.auth.guardarUsuarios(respaldo.usuarios);
        if (respaldo.actividad) A.al.guardar(A.claves.actividad, respaldo.actividad);
        A.registrarActividad('Importación', 'respaldo con ' + aplicadas + ' colecciones');
        A.toast('Respaldo importado: ' + aplicadas + ' colecciones aplicadas.', 'exito');
        this.render(document.getElementById('vista-admin'));
      } catch (e) {
        A.toast('El archivo no es un respaldo válido: ' + e.message, 'error');
      }
    });
  },

  descargarArchivo(nombre, contenido) {
    const blob = new Blob([contenido], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = A.utils.el('a', { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },

  /* ==================== ACTIVIDAD ==================== */
  actividad(cont) {
    cont.innerHTML = '';
    const registro = A.al.obtener(A.claves.actividad, []);
    cont.append(
      A.utils.el('header', { clase: 'fila-flex' },
        A.utils.el('div', {},
          A.utils.el('h3', { texto: 'Registro de actividades administrativas' }),
          A.utils.el('p', { clase: 'subtitulo', texto: registro.length + ' evento(s) recientes en este navegador.' })
        ),
        A.utils.el('button', {
          clase: 'btn btn--fantasma btn--compacto',
          onclick: () => this.descargarArchivo('anatomic-actividad.json', JSON.stringify(registro, null, 2))
        }, A.icono('descargar', 16), 'Exportar')
      ),
      this.actividadLista(100)
    );
  },

  actividadLista(limite) {
    const registro = A.al.obtener(A.claves.actividad, []).slice(0, limite);
    if (!registro.length) {
      return A.utils.el('p', { clase: 'texto-tenue', texto: 'Sin actividades registradas todavía.' });
    }
    return A.utils.el('div', { clase: 'tabla-envoltura' },
      A.utils.el('table', { clase: 'tabla' },
        A.utils.el('thead', {}, A.utils.el('tr', {}, ['Fecha', 'Usuario', 'Acción', 'Detalle'].map((t) => A.utils.el('th', { texto: t })))),
        A.utils.el('tbody', {},
          registro.map((r) => A.utils.el('tr', {},
            A.utils.el('td', { texto: A.utils.fmtFecha(r.fecha) }),
            A.utils.el('td', { texto: r.usuario }),
            A.utils.el('td', { texto: r.accion }),
            A.utils.el('td', { texto: r.detalle })
          ))
        )
      )
    );
  }
};

A.admin = ADMIN;
A.vistas.admin = (cont) => ADMIN.render(cont);
