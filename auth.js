/* ==========================================================================
   ANATOMIC — auth.js
   Registro e inicio de sesión gratuitos, roles y sesión.
   MODO DEMO: usuarios en localStorage (seguridad solo demostrativa).
   MODO PRODUCCIÓN: autenticación de Supabase (GoTrue) + tabla 'perfiles'.
   ========================================================================== */
'use strict';

/* ---------- Utilidades de autenticación ---------- */
const AUTH = {
  /* Hash de contraseña. En contextos seguros usa SHA-256; si no existe
     crypto.subtle (p. ej. file://), usa un hash simple SOLO DEMOSTRATIVO.
     Nunca se guardan contraseñas en claro. */
  async hashClave(clave) {
    const texto = 'anatomic::' + clave;
    if (window.crypto && crypto.subtle) {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
      return 'sha256:' + [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381;
    for (const c of texto) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
    return 'djb2:' + h.toString(16);
  },

  correoValido(correo) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo); },

  claveValida(clave) {
    return typeof clave === 'string' &&
      clave.length >= 8 && /[a-zA-Z]/.test(clave) && /[0-9]/.test(clave);
  },

  /* Usuarios almacenados (modo demo). */
  usuarios() { return A.al.obtener(A.claves.usuarios, []); },

  guardarUsuarios(lista) { A.al.guardar(A.claves.usuarios, lista); },

  /* Siembra de usuarios de demostración (solo la primera vez). */
  async sembrarDemo() {
    if (A.modo !== 'demo') return;
    if (this.usuarios().length) return;

    const procesoActivo = (A.coleccion('procesos').procesos || [])[0] || {};
    const usuarios = [
      {
        id: 'u-admin-demo',
        nombre: 'Administrador ANATOMIC',
        correo: 'admin@anatomic.com',
        claveHash: await this.hashClave('Anatomic2027'),
        rol: 'admin',
        estado: 'activo',
        proceso: 'ceprunsa',
        area: 'ingenierias',
        carrera: 'Ciencia de la Computación',
        creadoEn: '2026-11-01T09:00:00.000Z'
      },
      {
        id: 'u-ana-demo',
        nombre: 'Ana Quispe Mamani',
        correo: 'ana@demo.com',
        claveHash: await this.hashClave('Estudiante2027'),
        rol: 'estudiante',
        estado: 'activo',
        proceso: 'ordinario',
        area: 'sociales',
        carrera: 'Derecho',
        creadoEn: '2026-11-12T10:00:00.000Z'
      },
      {
        id: 'u-luis-demo',
        nombre: 'Luis Mamani Condori',
        correo: 'luis@demo.com',
        claveHash: await this.hashClave('Estudiante2027'),
        rol: 'estudiante',
        estado: 'activo',
        proceso: 'ceprunsa',
        area: 'ingenierias',
        carrera: 'Ingeniería Civil',
        creadoEn: '2026-11-15T11:00:00.000Z'
      }
    ];
    this.guardarUsuarios(usuarios);

    /* Intentos de simulacro de ejemplo para las estadísticas y el ranking. */
    const preguntas = (A.coleccion('preguntas').preguntas || []);
    const siembraIntentos = (idUsuario, base, aciertos) => {
      const detalle = preguntas.slice(0, 12).map((p, i) => ({
        preguntaId: p.id,
        curso: p.curso,
        correcto: i < aciertos
      }));
      return [
        {
          id: A.utils.uid(),
          tipo: 'simulacro',
          simulacroId: 'sim-general',
          simulacroNombre: 'Simulacro General UNSA 2027 (muestra)',
          fecha: '2026-11-20T10:00:00.000Z',
          aciertos: aciertos,
          total: 12,
          duracionSeg: 900,
          detalle
        },
        {
          id: A.utils.uid(),
          tipo: 'simulacro',
          simulacroId: 'sim-general',
          simulacroNombre: 'Simulacro General UNSA 2027 (muestra)',
          fecha: '2026-11-27T10:00:00.000Z',
          aciertos: Math.min(12, aciertos + 2),
          total: 12,
          duracionSeg: 780,
          detalle: preguntas.slice(0, 12).map((p, i) => ({
            preguntaId: p.id,
            curso: p.curso,
            correcto: i < Math.min(12, aciertos + 2)
          }))
        }
      ];
    };
    A.al.guardar(A.claves.intentos('u-ana-demo'), siembraIntentos('u-ana-demo', 58, 8));
    A.al.guardar(A.claves.intentos('u-luis-demo'), siembraIntentos('u-luis-demo', 45, 6));
  },

  /* Restaura la sesión guardada. */
  async restaurarSesion() {
    const sesion = A.al.obtener(A.claves.sesion, null);
    if (!sesion) return;
    if (A.modo === 'produccion') {
      const tok = A.sb.token();
      if (!tok || tok.expira < Date.now()) { A.sb.salir(); return; }
      try {
        const perfiles = await A.sb.seleccionar('perfiles', 'select=*&id=eq.' + encodeURIComponent(tok.usuario.id));
        A.usuario = this.desdePerfilSupabase(perfiles[0], tok.usuario);
      } catch (e) {
        A.toast('No se pudo recuperar el perfil de Supabase.', 'error');
      }
      return;
    }
    const usuario = this.usuarios().find((u) => u.id === sesion.id);
    if (usuario && usuario.estado !== 'bloqueado') A.usuario = usuario;
    else A.al.borrar(A.claves.sesion);
  },

  desdePerfilSupabase(perfil, usuarioAuth) {
    if (!perfil) {
      return {
        id: usuarioAuth.id,
        nombre: (usuarioAuth.user_metadata && usuarioAuth.user_metadata.nombre) || 'Estudiante',
        correo: usuarioAuth.email,
        rol: 'estudiante',
        estado: 'activo',
        proceso: 'ordinario',
        area: 'sociales',
        carrera: ''
      };
    }
    return {
      id: perfil.id,
      nombre: perfil.nombre || 'Estudiante',
      correo: perfil.correo || usuarioAuth.email,
      rol: perfil.rol || 'estudiante',
      estado: perfil.estado || 'activo',
      proceso: perfil.proceso || 'ordinario',
      area: perfil.area || 'sociales',
      carrera: perfil.carrera || '',
      creadoEn: perfil.creado_en
    };
  },

  /* ---------- Registro ---------- */
  async registrar({ nombre, correo, clave, proceso, area, carrera }) {
    nombre = String(nombre || '').trim();
    correo = String(correo || '').trim().toLowerCase();
    const errores = {};
    if (nombre.length < 3) errores.nombre = 'Escribe tu nombre completo (mínimo 3 caracteres).';
    if (!this.correoValido(correo)) errores.correo = 'Escribe un correo válido, por ejemplo: nombre@correo.com';
    if (!this.claveValida(clave)) errores.clave = 'La contraseña debe tener 8 o más caracteres, con letras y números.';
    if (Object.keys(errores).length) return { errores };

    if (A.modo === 'produccion') {
      try {
        const usuarioAuth = await A.sb.registrar(correo, clave, { nombre, proceso, area, carrera, rol: 'estudiante' });
        await A.sb.insertar('perfiles', [{
          id: usuarioAuth.id,
          nombre, correo,
          rol: 'estudiante',
          estado: 'activo',
          proceso, area, carrera
        }]);
        return { ok: true };
      } catch (e) {
        return { errores: { general: e.message } };
      }
    }

    const usuarios = this.usuarios();
    if (usuarios.some((u) => u.correo === correo)) {
      return { errores: { correo: 'Ese correo ya está registrado. Inicia sesión.' } };
    }
    usuarios.push({
      id: A.utils.uid(),
      nombre,
      correo,
      claveHash: await this.hashClave(clave),
      rol: 'estudiante',
      estado: 'activo',
      proceso, area, carrera,
      creadoEn: new Date().toISOString()
    });
    this.guardarUsuarios(usuarios);
    A.registrarActividad('Registro de estudiante', nombre + ' <' + correo + '>');
    return { ok: true };
  },

  /* ---------- Inicio de sesión ---------- */
  async ingresar(correo, clave) {
    correo = String(correo || '').trim().toLowerCase();
    if (!correo || !clave) return { errores: { general: 'Completa correo y contraseña.' } };

    if (A.modo === 'produccion') {
      try {
        const usuarioAuth = await A.sb.ingresar(correo, clave);
        const perfiles = await A.sb.seleccionar('perfiles', 'select=*&id=eq.' + encodeURIComponent(usuarioAuth.id));
        A.usuario = this.desdePerfilSupabase(perfiles[0], usuarioAuth);
        this.trasSesion();
        return { ok: true };
      } catch (e) {
        return { errores: { general: e.message } };
      }
    }

    const usuario = this.usuarios().find((u) => u.correo === correo);
    if (!usuario) return { errores: { general: 'No existe una cuenta con ese correo.' } };
    if (usuario.estado === 'bloqueado') return { errores: { general: 'La cuenta está bloqueada. Contacta a la academia.' } };
    if (usuario.claveHash !== (await this.hashClave(clave))) {
      return { errores: { general: 'Contraseña incorrecta.' } };
    }
    A.usuario = usuario;
    A.al.guardar(A.claves.sesion, { id: usuario.id });
    this.trasSesion();
    return { ok: true };
  },

  trasSesion() {
    A.refrescarCabecera();
    A.router.mostrar(A.vistaActual);
  },

  salir() {
    A.usuario = null;
    A.al.borrar(A.claves.sesion);
    if (A.modo === 'produccion') A.sb.salir();
    A.refrescarCabecera();
    A.ir('inicio');
    A.toast('Sesión cerrada. ¡Hasta pronto!');
  },

  /* ---------- Actualización de perfil ---------- */
  actualizarPerfil(id, campos) {
    const usuarios = this.usuarios();
    const i = usuarios.findIndex((u) => u.id === id);
    if (i < 0) return false;
    usuarios[i] = { ...usuarios[i], ...campos };
    this.guardarUsuarios(usuarios);
    if (A.usuario && A.usuario.id === id) A.usuario = usuarios[i];
    return true;
  },

  async cambiarClave(id, actual, nueva) {
    const usuarios = this.usuarios();
    const i = usuarios.findIndex((u) => u.id === id);
    if (i < 0) return { errores: { general: 'Usuario no encontrado.' } };
    if (usuarios[i].claveHash !== (await this.hashClave(actual))) {
      return { errores: { actual: 'La contraseña actual no coincide.' } };
    }
    if (!this.claveValida(nueva)) {
      return { errores: { nueva: 'La nueva contraseña debe tener 8 o más caracteres, con letras y números.' } };
    }
    usuarios[i].claveHash = await this.hashClave(nueva);
    this.guardarUsuarios(usuarios);
    return { ok: true };
  },

  /* ---------- Arranque ---------- */
  async inicializar() {
    await this.sembrarDemo();
    await this.restaurarSesion();
    A.refrescarCabecera();
  },

  /* ---------- Modal de autenticación ---------- */
  abrirModal(pestana = 'ingresar') {
    const contenido = A.utils.el('div', { id: 'authContenido' });
    const m = A.modal({
      titulo: 'Bienvenido a ANATOMIC',
      subtitulo: 'El registro es gratuito: guarda tu avance, simulacros y favoritos.',
      contenido,
      grande: true
    });
    this.renderAuth(pestana, m);
  },

  renderAuth(pestana, modal) {
    const destino = document.getElementById('authContenido');
    if (!destino) return;
    destino.innerHTML = '';

    /* Pestañas Ingresar / Registrarme */
    const tabs = A.utils.el('div', { clase: 'tabs', role: 'tablist' },
      ['ingresar', 'registrarme'].map((p) =>
        A.utils.el('button', {
          clase: 'tab', role: 'tab',
          'aria-selected': String(p === pestana),
          onclick: () => this.renderAuth(p, modal)
        }, p === 'ingresar' ? 'Ingresar' : 'Registrarme')
      )
    );

    const error = A.utils.el('p', { clase: 'campo__error', id: 'authError', role: 'alert' });
    const formulario = pestana === 'ingresar' ? this.formIngreso() : this.formRegistro();

    destino.append(tabs, error, formulario);

    if (A.modo === 'demo') {
      destino.append(A.utils.el('p', { clase: 'campo__ayuda texto-centrado' },
        'Cuentas demo — Administrador: admin@anatomic.com / Anatomic2027 · Estudiante: ana@demo.com / Estudiante2027'
      ));
    }
  },

  formIngreso() {
    const form = A.utils.el('form', { id: 'formIngreso', novalidate: true });
    form.innerHTML = `
      <div class="campo">
        <label class="campo__etiqueta" for="ingCorreo">Correo electrónico <span class="req" aria-hidden="true">*</span></label>
        <input class="entrada" id="ingCorreo" name="correo" type="email" autocomplete="email" required aria-describedby="errCorreo">
      </div>
      <div class="campo">
        <label class="campo__etiqueta" for="ingClave">Contraseña <span class="req" aria-hidden="true">*</span></label>
        <input class="entrada" id="ingClave" name="clave" type="password" autocomplete="current-password" required>
      </div>
      <button class="btn btn--primario btn--bloque" type="submit">Ingresar</button>
    `;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const r = await this.ingresar(form.correo.value, form.clave.value);
      if (r.ok) {
        A.toast('¡Hola de nuevo, ' + A.usuario.nombre.split(' ')[0] + '!', 'exito');
        document.querySelector('#modalFondo .btn-icono')?.click();
        A.router.mostrar(A.vistaActual);
      } else if (r.errores) {
        this.pintarError(r.errores);
      }
    });
    return form;
  },

  formRegistro() {
    const procesos = A.coleccion('procesos').procesos || [];
    const carreras = A.coleccion('procesos').carreras || [];
    const form = A.utils.el('form', { id: 'formRegistro', novalidate: true });
    form.innerHTML = `
      <div class="campo">
        <label class="campo__etiqueta" for="regNombre">Nombre completo <span class="req" aria-hidden="true">*</span></label>
        <input class="entrada" id="regNombre" name="nombre" type="text" autocomplete="name" required>
        <p class="campo__error" id="errNombre"></p>
      </div>
      <div class="campo">
        <label class="campo__etiqueta" for="regCorreo">Correo electrónico <span class="req" aria-hidden="true">*</span></label>
        <input class="entrada" id="regCorreo" name="correo" type="email" autocomplete="email" required>
        <p class="campo__error" id="errCorreo"></p>
      </div>
      <div class="grupo-inline">
        <div class="campo campo-inline">
          <label class="campo__etiqueta" for="regClave">Contraseña <span class="req" aria-hidden="true">*</span></label>
          <input class="entrada" id="regClave" name="clave" type="password" autocomplete="new-password" required aria-describedby="ayClave">
          <p class="campo__ayuda" id="ayClave">Mínimo 8 caracteres, con letras y números.</p>
          <p class="campo__error" id="errClave"></p>
        </div>
        <div class="campo campo-inline">
          <label class="campo__etiqueta" for="regClave2">Confirmar contraseña <span class="req" aria-hidden="true">*</span></label>
          <input class="entrada" id="regClave2" name="clave2" type="password" autocomplete="new-password" required>
          <p class="campo__error" id="errClave2"></p>
        </div>
      </div>
      <div class="grupo-inline">
        <div class="campo campo-inline">
          <label class="campo__etiqueta" for="regProceso">Proceso</label>
          <select class="entrada" id="regProceso" name="proceso">
            ${procesos.filter((p) => ['ceprunsa', 'ordinario', 'quintos'].includes(p.id)).map((p) => `<option value="${p.id}">${p.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="campo campo-inline">
          <label class="campo__etiqueta" for="regArea">Área</label>
          <select class="entrada" id="regArea" name="area">
            <option value="ingenierias">Ingenierías</option>
            <option value="biomedicas">Biomédicas</option>
            <option value="sociales">Sociales</option>
          </select>
        </div>
      </div>
      <div class="campo">
        <label class="campo__etiqueta" for="regCarrera">Carrera de interés</label>
        <select class="entrada" id="regCarrera" name="carrera"></select>
      </div>
      <button class="btn btn--primario btn--bloque" type="submit">Crear mi cuenta gratuita</button>
      <p class="campo__ayuda">Al registrarte aceptas la política de privacidad de la plataforma.</p>
    `;

    /* Carreras filtradas por área (dinámicas). */
    const area = form.area;
    const carrera = form.carrera;
    const actualizarCarreras = () => {
      carrera.innerHTML = carreras
        .filter((c) => c.area === area.value)
        .map((c) => `<option value="${A.utils.escapar(c.nombre)}">${A.utils.escapar(c.nombre)}</option>`)
        .join('') || '<option value="">(sin carreras para esta área)</option>';
    };
    area.addEventListener('change', actualizarCarreras);
    actualizarCarreras();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.clave.value !== form.clave2.value) {
        this.pintarError({ clave2: 'Las contraseñas no coinciden.' });
        return;
      }
      const r = await this.registrar({
        nombre: form.nombre.value,
        correo: form.correo.value,
        clave: form.clave.value,
        proceso: form.proceso.value,
        area: form.area.value,
        carrera: form.carrera.value
      });
      if (r.ok) {
        await this.ingresar(form.correo.value, form.clave.value);
        A.toast('Cuenta creada. ¡Bienvenido, ' + A.usuario.nombre.split(' ')[0] + '!', 'exito');
        document.querySelector('#modalFondo .btn-icono')?.click();
        A.ir('mapa');
      } else if (r.errores) {
        this.pintarError(r.errores);
      }
    });
    return form;
  },

  /* Muestra errores de validación del formulario activo. */
  pintarError(errores) {
    ['Nombre', 'Correo', 'Clave', 'Clave2'].forEach((f) => {
      const nodo = document.getElementById('err' + f);
      if (nodo) nodo.textContent = '';
    });
    const general = document.getElementById('authError');
    if (general) general.textContent = errores.general || '';
    const mapa = {
      nombre: 'errNombre', correo: 'errCorreo',
      clave: 'errClave', clave2: 'errClave2'
    };
    Object.entries(errores).forEach(([campo, mensaje]) => {
      if (mapa[campo]) {
        const nodo = document.getElementById(mapa[campo]);
        nodo.textContent = mensaje;
        document.getElementById(mapa[campo].replace('err', 'reg') || '')?.setAttribute('aria-invalid', 'true');
      }
    });
  }
};

A.auth = AUTH;


/* ==========================================================================
   VISTA: MI CUENTA (perfil, avance, favoritos, historial, cerrar sesión)
   ========================================================================== */
A.vistas.cuenta = (cont) => {
  cont.innerHTML = '';
  const u = A.usuario;
  const areas = { ingenierias: 'Ingenierías', biomedicas: 'Biomédicas', sociales: 'Sociales' };
  const procesos = A.coleccion('procesos').procesos || [];
  const procesoNombre = (procesos.find((p) => p.id === u.proceso) || {}).nombre || u.proceso;

  /* Resumen de avance reutilizando el módulo del mapa. */
  const temario = A.mapa.temarioDe(u);
  const avance = A.mapa.resumen(temario);
  const favoritos = A.biblioteca.favoritos();
  const libros = (A.coleccion('biblioteca').biblioteca || []).filter((l) => favoritos.includes(l.id));
  const intentos = A.al.obtener(A.claves.intentos(u.id), []);

  cont.append(
    A.utils.el('div', { clase: 'contenedor' },
      A.utils.el('header', { clase: 'cabecera-seccion fila-flex' },
        A.utils.el('div', {},
          A.utils.el('h2', { texto: 'Mi cuenta' }),
          A.utils.el('p', { clase: 'subtitulo', texto: 'Tu perfil, avance, favoritos e historial de evaluaciones.' })
        ),
        A.utils.el('div', { clase: 'mascota mascota--pequeña' },
          A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 72, height: 72 }))
      ),
      A.utils.el('div', { clase: 'rejilla-2' },
        /* Tarjeta de perfil */
        A.utils.el('article', { clase: 'tarjeta' },
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: u.nombre }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: u.correo + ' · cuenta creada el ' + A.utils.fmtFecha(u.creadoEn) }),
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('span', { clase: 'chip chip--cian', texto: procesoNombre }),
            A.utils.el('span', { clase: 'chip', texto: areas[u.area] || u.area }),
            A.utils.el('span', { clase: 'chip chip--piel', texto: u.carrera || '—' }),
            A.utils.el('span', { clase: 'chip', texto: u.rol })
          ),
          A.utils.el('div', { clase: 'fila-flex', style: 'margin-top:14px' },
            A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', onclick: () => A.auth.modalEditarPerfil() },
              A.icono('editar', 15), 'Editar perfil'),
            A.utils.el('button', { clase: 'btn btn--fantasma btn--compacto', onclick: () => A.auth.modalCambiarClave() },
              A.icono('candado', 15), 'Cambiar contraseña')
          )
        ),
        /* Tarjeta de avance */
        A.utils.el('article', { clase: 'tarjeta' },
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: 'Avance del temario' }),
          A.utils.el('div', { clase: 'barra-datos', style: 'margin:6px 0 10px' },
            A.utils.el('div', { clase: 'barra', style: 'flex:1 1 100%' },
              A.utils.el('div', { clase: 'barra__relleno' + (avance.pct === 100 ? ' barra__relleno--exito' : ''), style: 'width:' + avance.pct + '%' })),
            A.utils.el('span', { texto: avance.pct + '%' })
          ),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: avance.dominados + ' temas dominados · ' + avance.enProceso + ' en proceso · ' + avance.total + ' en total.' }),
          A.utils.el('a', { clase: 'btn btn--primario btn--compacto', href: '#/mapa' }, A.icono('mapa', 15), 'Ir al mapa de avance'),
          A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: '#/estadisticas' }, A.icono('grafico', 15), 'Ver estadísticas')
        )
      ),
      /* Favoritos */
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Mis favoritos' }),
        libros.length
          ? A.utils.el('div', { clase: 'malla' },
              libros.map((l) => A.utils.el('article', { clase: 'tarjeta tarjeta--hover libro' },
                A.utils.el('div', { clase: 'libro__portada' },
                  A.utils.el('img', { src: l.portada || CONFIG.logoClaro, alt: 'Portada de ' + l.titulo, loading: 'lazy' })),
                A.utils.el('h4', { clase: 'tarjeta__titulo', texto: l.titulo }),
                A.utils.el('p', { clase: 'tarjeta__texto', texto: l.curso + ' · ' + l.tipo })
              )))
          : A.vacioNodo({ titulo: 'Sin favoritos aún', mensaje: 'Marca una estrella en la biblioteca para verla aquí.' })
      ),
      /* Historial */
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Mi historial' }),
        intentos.length
          ? A.utils.el('div', { clase: 'tabla-envoltura' },
              A.utils.el('table', { clase: 'tabla' },
                A.utils.el('thead', {}, A.utils.el('tr', {}, ['Fecha', 'Evaluación', 'Aciertos', '%'].map((t) => A.utils.el('th', { texto: t })))),
                A.utils.el('tbody', {},
                  intentos.slice(0, 10).map((i) => A.utils.el('tr', {},
                    A.utils.el('td', { texto: A.utils.fmtFecha(i.fecha) }),
                    A.utils.el('td', { texto: i.simulacroNombre || i.tipo }),
                    A.utils.el('td', { clase: 'num', texto: i.aciertos + '/' + i.total }),
                    A.utils.el('td', { clase: 'num', texto: (i.total ? Math.round(i.aciertos / i.total * 100) : 0) + '%' })
                  ))
                )
              ))
          : A.utils.el('p', { clase: 'texto-tenue', texto: 'Aún no realizas simulacros ni prácticas.' })
      ),
      A.utils.el('div', { clase: 'fila-flex', style: 'margin:18px 0' },
        A.utils.el('button', { clase: 'btn btn--peligro', onclick: () => A.auth.salir() }, A.icono('salir', 16), 'Cerrar sesión')
      )
    )
  );
};

/* Modal de edición de perfil. */
A.auth.modalEditarPerfil = () => {
  const u = A.usuario;
  const procesos = (A.coleccion('procesos').procesos || []).filter((p) => ['ceprunsa', 'ordinario', 'quintos'].includes(p.id));
  A.modal({
    titulo: 'Editar mi perfil',
    subtitulo: 'Actualiza tu proceso, área o carrera de interés.',
    contenido: (() => {
      const { formulario, datos } = A.admin.formulario([
        { clave: 'nombre', etiqueta: 'Nombre completo', requerido: true },
        { clave: 'proceso', etiqueta: 'Proceso', tipo: 'select', opciones: procesos.map((p) => ({ valor: p.id, etiqueta: p.nombre })) },
        { clave: 'area', etiqueta: 'Área', tipo: 'select', opciones: [
          { valor: 'ingenierias', etiqueta: 'Ingenierías' },
          { valor: 'biomedicas', etiqueta: 'Biomédicas' },
          { valor: 'sociales', etiqueta: 'Sociales' }
        ] },
        { clave: 'carrera', etiqueta: 'Carrera de interés' }
      ], { nombre: u.nombre, proceso: u.proceso, area: u.area, carrera: u.carrera || '' });
      A.admin._perfilDatos = datos;
      return formulario;
    })(),
    botones: [{
      texto: 'Guardar', clase: 'btn--primario', cerrar: false,
      accion: () => {
        const v = A.admin._perfilDatos();
        if (!v.nombre || v.nombre.trim().length < 3) { A.toast('Escribe tu nombre completo.', 'error'); return; }
        A.auth.actualizarPerfil(u.id, v);
        A.toast('Perfil actualizado.', 'exito');
        document.querySelector('#modalFondo .btn-icono')?.click();
        A.refrescarCabecera();
        A.router.mostrar('cuenta');
      }
    }, { texto: 'Cancelar', clase: 'btn--fantasma' }]
  });
};

/* Modal de cambio de contraseña. */
A.auth.modalCambiarClave = () => {
  A.modal({
    titulo: 'Cambiar mi contraseña',
    subtitulo: 'Tu nueva contraseña debe tener 8 o más caracteres, con letras y números.',
    contenido: (() => {
      const { formulario, datos } = A.admin.formulario([
        { clave: 'actual', etiqueta: 'Contraseña actual', requerido: true },
        { clave: 'nueva', etiqueta: 'Contraseña nueva', requerido: true }
      ], {});
      A.admin._claveDatos = datos;
      return formulario;
    })(),
    botones: [{
      texto: 'Guardar', clase: 'btn--primario', cerrar: false,
      accion: async () => {
        const v = A.admin._claveDatos();
        const r = await A.auth.cambiarClave(A.usuario.id, v.actual, v.nueva);
        if (r.ok) {
          A.toast('Contraseña actualizada.', 'exito');
          document.querySelector('#modalFondo .btn-icono')?.click();
        } else {
          A.toast(Object.values(r.errores || { general: 'No se pudo cambiar la contraseña.' })[0], 'error');
        }
      }
    }, { texto: 'Cancelar', clase: 'btn--fantasma' }]
  });
};
