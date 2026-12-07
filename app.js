/* ==========================================================================
   ANATOMIC — app.js (núcleo)
   Utilidades, iconos, almacenamiento local, capa de datos (demo/producción),
   enrutador de vistas, tema claro/oscuro, avisos (toast), modales y buscador.
   ========================================================================== */
'use strict';

/* ---------- Espacio global de la aplicación ---------- */
const A = (window.ANATOMIC = {
  datos: {},          // datos semilla provenientes de data/*.json
  ediciones: {},      // ediciones del administrador guardadas en localStorage
  usuario: null,      // usuario con sesión activa
  vistaActual: 'inicio'
});

/* ==========================================================================
   UTILIDADES GENERALES
   ========================================================================== */
A.utils = {
  /* Crea un elemento con atributos e hijos (texto o nodos). */
  el(tag, attrs = {}, ...hijos) {
    const nodo = document.createElement(tag);
    for (const [clave, valor] of Object.entries(attrs)) {
      if (clave === 'clase') { nodo.className = valor; continue; }
      if (clave === 'datos') { Object.entries(valor).forEach(([k, v]) => nodo.dataset[k] = v); continue; }
      if (clave === 'texto') { nodo.textContent = valor; continue; }
      if (clave.startsWith('on') && typeof valor === 'function') {
        nodo.addEventListener(clave.slice(2), valor);
        continue;
      }
      nodo.setAttribute(clave, valor);
    }
    hijos.flat().forEach((hijo) => {
      if (hijo == null) return;
      /* Los iconos SVG en línea llegan como texto '<svg…>' y se insertan como HTML. */
      if (typeof hijo === 'string' && hijo.startsWith('<svg')) {
        const tpl = document.createElement('template');
        tpl.innerHTML = hijo.trim();
        tpl.content.childNodes.forEach((n) => nodo.append(n));
        return;
      }
      nodo.append(hijo instanceof Node ? hijo : document.createTextNode(hijo));
    });
    return nodo;
  },

  /* Escapa texto para insertarlo de forma segura en HTML. */
  escapar(texto) {
    return String(texto ?? '')
      .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  },

  /* Convierte texto en identificador URL seguro. */
  slug(texto) {
    return String(texto ?? '')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'x';
  },

  /* Identificador único simple para registros demo. */
  uid() {
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  },

  /* Formatea una fecha ISO a "dd de mes de aaaa". */
  fmtFecha(iso) {
    if (!iso) return '—';
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
    const d = new Date(iso);
    if (isNaN(d)) return String(iso);
    return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`;
  },

  /* Número con decimales es-PE (coma decimal). */
  fmtNumero(n, decimales = 0) {
    return Number(n ?? 0).toLocaleString('es-PE', {
      minimumFractionDigits: decimales, maximumFractionDigits: decimales
    });
  },

  /* Segundos a mm:ss. */
  fmtTiempo(seg) {
    const s = Math.max(0, Math.round(seg));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  },

  /* Elige un elemento al azar. */
  azar(lista) { return lista[Math.floor(Math.random() * lista.length)]; },

  /* Baraja una copia del arreglo (Fisher–Yates). */
  barajar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  },

  /* Retarda la ejecución de una función (para buscadores, etc.). */
  debounce(fn, ms = 250) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  },

  /* Copia texto al portapapeles con alternativa para http inseguro. */
  async copiar(texto) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(texto);
        return true;
      }
      const zona = document.createElement('textarea');
      zona.value = texto;
      zona.setAttribute('readonly', '');
      zona.style.position = 'fixed';
      zona.style.left = '-9999px';
      document.body.append(zona);
      zona.select();
      const ok = document.execCommand('copy');
      zona.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }
};

/* ==========================================================================
   ICONOS SVG (trazo 24×24, heredan el color del texto)
   ========================================================================== */
const ICONOS = {
  buscar: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5 21 21"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  luna: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6.5 8-6.5s8 2.5 8 6.5"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.2 3-5 6.5-5s6.5 1.8 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 15.2c2.8.4 5 2 5 4.8"/>',
  libro: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  video: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-3v10l-6-3"/>',
  reproducir: '<path fill="currentColor" stroke="none" d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10.4-6.4c.7-.4.7-1.4 0-1.8L9.6 4.7c-.7-.4-1.6.1-1.6.9z"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calculadora: '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h8"/>',
  grafico: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  capas: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="M2 12l10 5 10-5M2 17l10 5 10-5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  descargar: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  subir: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  editar: '<path d="M17 3l4 4L8 20H4v-4L17 3z"/>',
  basura: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  flecha: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  alerta: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 9v5M12 17h.01"/>',
  estrella: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3-6.2 3.3L7 14.2l-5-4.9 6.9-1z"/>',
  doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 13h6M9 17h6"/>',
  enlace: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  refrescar: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  ojo: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  casa: '<path d="m3 11 9-8 9 8"/><path d="M5 10v11h14V10"/>',
  paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-.9 2-2s-.5-2 1-2h3a3 3 0 0 0 3-3 9 9 0 0 0-9-11z"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/>',
  escudo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  whatsapp: '<path fill="currentColor" stroke="none" d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 .1 5.3.1 11.9c0 2.1.5 4.1 1.5 5.9L0 24l6.3-1.7a11.9 11.9 0 0 0 5.7 1.5c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.4-8.4zM12 21.8h-.1a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.9 9.9 0 0 1-1.5-5.2c0-5.4 4.4-9.9 9.9-9.9 2.6 0 5.1 1 7 2.9a9.8 9.8 0 0 1 2.9 7c0 5.5-4.5 9.8-9.9 9.8zm5.4-7.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5a9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.7-1-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.1 1.3 3.3c.2.2 2.2 3.4 5.4 4.7.8.3 1.4.5 1.8.7.8.2 1.5.2 2 .1.6-.1 1.8-.7 2-1.5.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.3z"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M9 3v10.5a3.5 3.5 0 1 0 3.5 3.5"/><path d="M9 3c.5 2.5 2.5 4.5 5 5l.5-2.5c1.8.6 3 2.3 3 4.2"/>',
  buho: '<circle cx="12" cy="12" r="10"/><circle cx="9" cy="10" r="1.6"/><circle cx="15" cy="10" r="1.6"/><path d="M7 9.5 9.5 11M17 9.5 14.5 11M12 13v4M10 17h4"/><path d="M8 7h8l-1.5 1.5h-5z"/>'
};

/* Devuelve un icono SVG en línea (accesible: decorativo). */
A.icono = (nombre, tam = 20) => {
  const cuerpo = ICONOS[nombre] || ICONOS.alerta;
  return `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${cuerpo}</svg>`;
};

/* ==========================================================================
   ALMACENAMIENTO LOCAL (modo demo)
   Nota: localStorage NO es seguro; en producción se usa Supabase + RLS.
   ========================================================================== */
A.al = {
  obtener(clave, defecto = null) {
    try {
      const bruto = localStorage.getItem(clave);
      return bruto === null ? defecto : JSON.parse(bruto);
    } catch (e) {
      return defecto;
    }
  },
  guardar(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (e) {
      A.toast('No se pudo guardar en el navegador (almacenamiento lleno o bloqueado).', 'error');
      return false;
    }
  },
  borrar(clave) {
    try { localStorage.removeItem(clave); } catch (e) { /* silencioso */ }
  }
};

/* Claves de almacenamiento de la plataforma */
A.claves = {
  usuarios: 'anatomic_usuarios',
  sesion: 'anatomic_sesion',
  ediciones: 'anatomic_ediciones',
  tema: 'anatomic_tema',
  actividad: 'anatomic_actividad',
  progreso: (idUsuario) => `anatomic_progreso_${idUsuario}`,
  favoritos: (idUsuario) => `anatomic_favoritos_${idUsuario}`,
  intentos: (idUsuario) => `anatomic_intentos_${idUsuario}`,
  sbToken: 'anatomic_sb_token'
};

/* ==========================================================================
   SUPABASE — capa REST ligera (modo PRODUCCIÓN)
   Se activa solo si en js/config.js se definieron SUPABASE_URL y ANON_KEY.
   Usa la API REST (PostgREST) + endpoints de autenticación de GoTrue.
   ========================================================================== */
A.sb = {
  activo() {
    return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
  },

  token() {
    return A.al.obtener(A.claves.sbToken, null);
  },

  base() {
    return CONFIG.SUPABASE_URL.replace(/\/$/, '');
  },

  cabeceras(conToken = true) {
    const cab = {
      'apikey': CONFIG.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    };
    cab['Authorization'] = `Bearer ${conToken && this.token() ? this.token() : CONFIG.SUPABASE_ANON_KEY}`;
    return cab;
  },

  /* SELECT: seleccionar('libros', 'select=*&orden=titulo') */
  async seleccionar(tabla, filtros = '') {
    const url = `${this.base()}/rest/v1/${tabla}${filtros ? '?' + filtros : ''}`;
    const r = await fetch(url, { headers: this.cabeceras() });
    if (!r.ok) throw new Error(`Supabase ${r.status} al leer ${tabla}`);
    return r.json();
  },

  /* INSERT */
  async insertar(tabla, filas) {
    const url = `${this.base()}/rest/v1/${tabla}`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { ...this.cabeceras(), 'Prefer': 'return=representation' },
      body: JSON.stringify(filas)
    });
    if (!r.ok) throw new Error(`Supabase ${r.status} al insertar en ${tabla}`);
    return r.json();
  },

  /* UPDATE por id (columna 'id') */
  async actualizar(tabla, id, campos) {
    const r = await fetch(`${this.base()}/rest/v1/${tabla}?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { ...this.cabeceras(), 'Prefer': 'return=representation' },
      body: JSON.stringify(campos)
    });
    if (!r.ok) throw new Error(`Supabase ${r.status} al actualizar ${tabla}`);
    return r.json();
  },

  /* DELETE por id */
  async eliminar(tabla, id) {
    const r = await fetch(`${this.base()}/rest/v1/${tabla}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.cabeceras()
    });
    if (!r.ok) throw new Error(`Supabase ${r.status} al eliminar en ${tabla}`);
  },

  /* Autenticación (GoTrue): registro con metadatos del perfil */
  async registrar(correo, clave, metadatos) {
    const r = await fetch(`${this.base()}/auth/v1/signup`, {
      method: 'POST',
      headers: this.cabeceras(false),
      body: JSON.stringify({ email: correo, password: clave, data: metadatos })
    });
    const datos = await r.json();
    if (!r.ok) throw new Error(datos.msg || datos.error_description || 'No se pudo registrar');
    return datos;
  },

  /* Autenticación: inicio de sesión (devuelve access_token) */
  async ingresar(correo, clave) {
    const r = await fetch(`${this.base()}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: this.cabeceras(false),
      body: JSON.stringify({ email: correo, password: clave })
    });
    const datos = await r.json();
    if (!r.ok) throw new Error(datos.msg || datos.error_description || 'Credenciales inválidas');
    A.al.guardar(A.claves.sbToken, {
      token: datos.access_token,
      expira: Date.now() + (datos.expires_in || 3600) * 1000,
      usuario: datos.user
    });
    return datos.user;
  },

  salir() {
    A.al.borrar(A.claves.sbToken);
  }
};

/* Modo actual de la plataforma: 'demo' (JSON + localStorage) o 'produccion' */
A.modo = A.sb.activo() ? 'produccion' : 'demo';

/* ==========================================================================
   CAPA DE DATOS: carga de los JSON y union con ediciones del administrador
   ========================================================================== */
A.ARCHIVOS_DATOS = ['procesos', 'temarios', 'matriz-unsa-2027', 'biblioteca', 'videoteca', 'pvp', 'examenes', 'preguntas'];

A.cargarDatos = async () => {
  try {
    const resultados = await Promise.all(
      A.ARCHIVOS_DATOS.map((nombre) =>
        fetch(`data/${nombre}.json`, { cache: 'no-cache' }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status} en data/${nombre}.json`);
          return r.json();
        })
      )
    );
    A.ARCHIVOS_DATOS.forEach((nombre, i) => { A.datos[nombre] = resultados[i]; });
  } catch (e) {
    A.errorCarga(e);
    return false;
  }

  /* Ediciones guardadas por el administrador en modo demo. */
  A.ediciones = A.al.obtener(A.claves.ediciones, {});
  return true;
};

/* Mensaje amigable si los JSON no pueden leerse (p. ej. abrir con file://). */
A.errorCarga = (error) => {
  const principal = document.querySelector('main');
  if (!principal) return;
  principal.innerHTML = '';
  principal.append(
    A.utils.el('section', { clase: 'seccion' },
      A.utils.el('div', { clase: 'contenedor' },
        A.utils.el('div', { clase: 'vacio' },
          A.utils.el('div', { clase: 'mascota mascota--mediana' },
            A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
          A.utils.el('h2', { texto: 'No pude leer los datos de la plataforma' }),
          A.utils.el('p', {
            texto: 'El navegador bloquea la lectura de archivos JSON cuando se abre la página directamente (file://). Publícala en GitHub Pages o sirve la carpeta con un servidor local, por ejemplo:  python3 -m http.server  →  http://localhost:8000'
          }),
          A.utils.el('p', { clase: 'texto-tenue', texto: 'Detalle técnico: ' + error.message })
        )
      )
    )
  );
};

/* Devuelve una colección considerando las ediciones del administrador. */
A.coleccion = (nombre) => {
  if (nombre in A.ediciones) return A.ediciones[nombre];
  return A.datos[nombre];
};

/* Guarda una edición de colección (modo demo) y avisa. */
A.guardarColeccion = (nombre, valor) => {
  A.ediciones[nombre] = valor;
  A.al.guardar(A.claves.ediciones, A.ediciones);
};

/* ==========================================================================
   VISTAS: registro de renderizadores de cada sección
   ========================================================================== */
A.vistas = {}; // cada módulo registra A.vistas.<nombre> = (contenedor) => {...}

/* Requisitos de acceso por vista (roles). */
A.requisitos = {
  mapa: { sesion: true },
  estadisticas: { sesion: true },
  cuenta: { sesion: true },
  admin: { roles: ['admin', 'editor'] }
};

/* ==========================================================================
   ENRUTADOR (hash: #/inicio, #/procesos, …)
   ========================================================================== */
A.ir = (vista) => {
  if (location.hash === '#/' + vista) {
    A.router.mostrar(vista); // recargar la misma vista
  } else {
    location.hash = '#/' + vista;
  }
};

A.router = {
  inicializar() {
    window.addEventListener('hashchange', () => this.mostrar(this.vistaDeHash()));
    this.mostrar(this.vistaDeHash());
  },

  vistaDeHash() {
    const nombre = location.hash.replace(/^#\/?/, '').split('?')[0];
    return document.getElementById('vista-' + nombre) ? nombre : 'inicio';
  },

  mostrar(vista) {
    const requisito = A.requisitos[vista];
    if (requisito) {
      if (requisito.sesion && !A.usuario) {
        this.mostrar('inicio');
        A.auth && A.auth.abrirModal('ingresar');
        A.toast('Inicia sesión para ingresar a esa sección.', 'error');
        return;
      }
      if (requisito.roles && (!A.usuario || !requisito.roles.includes(A.usuario.rol))) {
        this.mostrar('inicio');
        A.toast('Tu rol no tiene permiso para el panel de administración.', 'error');
        return;
      }
    }

    document.querySelectorAll('.vista').forEach((s) => { s.hidden = true; });
    const contenedor = document.getElementById('vista-' + vista);
    contenedor.hidden = false;
    A.vistaActual = vista;

    /* Marca de navegación activa */
    document.querySelectorAll('.nav-principal__lista a').forEach((enl) => {
      enl.setAttribute('aria-current', enl.getAttribute('href') === '#/' + vista ? 'page' : 'false');
    });

    /* Cierra el menú móvil si quedó abierto */
    document.getElementById('navPrincipal')?.classList.remove('abierto');
    document.getElementById('fondoMenu')?.classList.remove('visible');

    if (typeof A.vistas[vista] === 'function') {
      A.vistas[vista](contenedor);
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
};

/* ==========================================================================
   TEMA CLARO / OSCURO
   ========================================================================== */
A.tema = {
  inicial() {
    const guardado = A.al.obtener(A.claves.tema, 'oscuro');
    this.aplicar(guardado);
  },
  aplicar(nombre) {
    document.documentElement.setAttribute('data-tema', nombre === 'claro' ? 'claro' : 'oscuro');
    A.al.guardar(A.claves.tema, nombre === 'claro' ? 'claro' : 'oscuro');
    const btn = document.getElementById('btnTema');
    if (btn) {
      btn.innerHTML = nombre === 'claro' ? A.icono('luna') : A.icono('sol');
      btn.setAttribute('aria-label', nombre === 'claro' ? 'Activar tema oscuro' : 'Activar tema claro');
      btn.setAttribute('title', nombre === 'claro' ? 'Tema oscuro' : 'Tema claro');
    }
  },
  alternar() {
    const actual = document.documentElement.getAttribute('data-tema');
    this.aplicar(actual === 'claro' ? 'oscuro' : 'claro');
  }
};

/* ==========================================================================
   AVISOS (toast)
   ========================================================================== */
A.toast = (mensaje, tipo = 'ok') => {
  let zona = document.getElementById('toastZona');
  if (!zona) {
    zona = A.utils.el('div', { id: 'toastZona', clase: 'toast-zona', role: 'status', 'aria-live': 'polite' });
    document.body.append(zona);
  }
  const aviso = A.utils.el('div', {
    clase: 'toast' + (tipo === 'error' ? ' toast--error' : tipo === 'exito' ? ' toast--exito' : '')
  }, mensaje);
  zona.append(aviso);
  setTimeout(() => aviso.remove(), 4200);
};

/* ==========================================================================
   MODALES (con foco atrapado y cierre con Escape)
   ========================================================================== */
A.modal = ({ titulo, subtitulo = '', contenido, botones = [], grande = false }) => {
  const fondo = document.getElementById('modalFondo');
  const caja = document.getElementById('modalCaja');
  const previoFoco = document.activeElement;

  caja.className = 'modal' + (grande ? ' modal--grande' : '');
  caja.innerHTML = '';

  const encabezado = A.utils.el('div', { clase: 'fila-flex' },
    A.utils.el('div', {},
      A.utils.el('h3', { clase: 'modal__titulo', id: 'modalTitulo', texto: titulo }),
      subtitulo ? A.utils.el('p', { clase: 'modal__subtitulo', texto: subtitulo }) : null
    ),
    A.utils.el('button', {
      clase: 'btn-icono empuje', 'aria-label': 'Cerrar ventana',
      onclick: () => cerrar()
    }, A.icono('cerrar'))
  );

  const cuerpo = A.utils.el('div', {});
  if (typeof contenido === 'string') cuerpo.innerHTML = contenido;
  else if (contenido) cuerpo.append(contenido);

  const pie = A.utils.el('div', { clase: 'modal__pie' },
    botones.map((b) => A.utils.el('button', {
      clase: 'btn ' + (b.clase || 'btn--secundario'),
      onclick: () => { const r = b.accion ? b.accion() : undefined; if (r !== false && b.cerrar !== false) cerrar(); }
    }, b.texto))
  );

  caja.append(encabezado, cuerpo, botones.length ? pie : null);
  fondo.classList.add('visible');
  document.body.style.overflow = 'hidden';

  function cerrar() {
    fondo.classList.remove('visible');
    caja.innerHTML = '';
    document.body.style.overflow = '';
    document.removeEventListener('keydown', alTecla);
    if (previoFoco && previoFocusApto(previoFoco)) previoFoco.focus();
  }

  function previoFocusApto(n) { return n instanceof HTMLElement && document.contains(n); }

  function alTecla(e) {
    if (e.key === 'Escape') { cerrar(); return; }
    if (e.key === 'Tab') {
      const enfocables = caja.querySelectorAll('button, [href], input, select, textarea');
      if (!enfocables.length) return;
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      if (e.shiftKey && document.activeElement === primero) { ultimo.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { primero.focus(); e.preventDefault(); }
    }
  }

  document.addEventListener('keydown', alTecla);
  fondo.onmousedown = (e) => { if (e.target === fondo) cerrar(); };

  setTimeout(() => caja.querySelector('button, input, select, textarea')?.focus(), 30);
  return { cerrar, caja };
};

/* Confirmación reutilizable (devuelve promesa). */
A.confirmar = (mensaje, titulo = '¿Confirmar acción?') =>
  new Promise((resolver) => {
    let decidido = false;
    const m = A.modal({
      titulo,
      contenido: A.utils.el('p', { texto: mensaje }),
      botones: [
        { texto: 'Cancelar', clase: 'btn--fantasma', accion: () => { decidido = true; resolver(false); } },
        { texto: 'Sí, continuar', clase: 'btn--peligro', accion: () => { decidido = true; resolver(true); } }
      ]
    });
    const obs = new MutationObserver(() => {
      if (!document.getElementById('modalFondo').classList.contains('visible') && !decidido) {
        decidido = true; resolver(false);
      }
    });
    obs.observe(document.getElementById('modalFondo'), { attributes: true, attributeFilter: ['class'] });
  });

/* Estado vacío con la mascota (búho) para listas sin datos. */
A.vacioNodo = ({ titulo, mensaje, textoBoton, accion }) =>
  A.utils.el('div', { clase: 'vacio' },
    A.utils.el('div', { clase: 'mascota mascota--mediana' },
      A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
    A.utils.el('h3', { texto: titulo }),
    A.utils.el('p', { texto: mensaje }),
    textoBoton ? A.utils.el('button', { clase: 'btn btn--primario', onclick: accion }, textoBoton, ' ' + A.icono('flecha')) : null
  );

/* ==========================================================================
   BUSCADOR INTELIGENTE (universidad, proceso, carrera, curso o material)
   ========================================================================== */
A.buscador = {
  inicializar() {
    const entrada = document.getElementById('buscadorInput');
    const resultados = document.getElementById('buscadorResultados');
    if (!entrada || !resultados) return;

    const ejecutar = A.utils.debounce(() => this.buscar(entrada.value, resultados), 220);
    entrada.addEventListener('input', ejecutar);
    entrada.addEventListener('focus', () => { if (entrada.value.length >= 2) this.buscar(entrada.value, resultados); });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.buscador')) resultados.classList.remove('visible');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') resultados.classList.remove('visible');
    });
  },

  /* Construye el índice de búsqueda a partir de los datos cargados. */
  indice() {
    if (this._indice) return this._indice;
    const items = [];
    (A.coleccion('procesos').procesos || []).forEach((p) => {
      items.push({ grupo: 'Procesos', titulo: p.nombre, detalle: p.titulo || 'UNSA', vista: 'procesos' });
    });
    (A.coleccion('procesos').carreras || []).forEach((c) => {
      items.push({ grupo: 'Carreras', titulo: c.nombre, detalle: 'Área ' + (c.area || ''), vista: 'procesos' });
    });
    (A.coleccion('temarios').temarios || []).forEach((t) =>
      (t.ejes || []).forEach((eje) =>
        (eje.cursos || []).forEach((c) => {
          items.push({ grupo: 'Cursos del temario', titulo: c.nombre, detalle: eje.nombre, vista: 'temarios' });
        })
      )
    );
    (A.coleccion('biblioteca').biblioteca || []).forEach((l) => {
      items.push({ grupo: 'Biblioteca', titulo: l.titulo, detalle: `${l.curso} · ${l.tipo}`, vista: 'biblioteca' });
    });
    (A.coleccion('videoteca').videos || []).forEach((v) => {
      items.push({ grupo: 'Videoteca', titulo: v.titulo, detalle: `${v.curso} · ${v.docente}`, vista: 'videoteca' });
    });
    this._indice = items;
    return items;
  },

  buscar(consulta, contResultados) {
    const q = String(consulta || '').trim().toLowerCase();
    if (q.length < 2) {
      contResultados.classList.remove('visible');
      contResultados.innerHTML = '';
      return;
    }
    const hallados = this.indice()
      .map((it) => {
        const texto = (it.titulo + ' ' + it.detalle).toLowerCase();
        const pos = texto.indexOf(q);
        return pos >= 0 ? { it, pos } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.pos - b.pos)
      .slice(0, 9)
      .map((x) => x.it);

    contResultados.innerHTML = '';
    if (!hallados.length) {
      contResultados.append(
        A.utils.el('div', { clase: 'resultado-grupo' },
          A.utils.el('p', { clase: 'resultado-grupo__titulo', texto: 'Sin resultados' }),
          A.utils.el('p', { clase: 'texto-tenue', texto: 'Prueba con un proceso (CEPRUNSA), una carrera, un curso o un material.' })
        )
      );
    } else {
      const grupos = {};
      hallados.forEach((it) => { (grupos[it.grupo] = grupos[it.grupo] || []).push(it); });
      Object.entries(grupos).forEach(([grupo, items]) => {
        contResultados.append(A.utils.el('p', { clase: 'resultado-grupo__titulo', texto: grupo }));
        items.forEach((it) => {
          contResultados.append(
            A.utils.el('button', {
              clase: 'resultado-item',
              onclick: () => {
                contResultados.classList.remove('visible');
                A.filtroPrevio = { vista: it.vista, texto: String(consulta).trim() };
                A.ir(it.vista);
              }
            },
              A.icono('flecha', 16),
            A.utils.el('span', {},
                A.utils.el('strong', { texto: it.titulo }),
                A.utils.el('span', { clase: 'detalle', texto: it.detalle })
              ))
          );
        });
      });
    }
    contResultados.classList.add('visible');
  }
};

/* Filtro heredado del buscador (lo leen los módulos al renderizarse). */
A.filtroPrevio = null;

/* ==========================================================================
   CABECERA: sesión visible, menú móvil, botón de tema
   ========================================================================== */
A.refrescarCabecera = () => {
  const btnIngreso = document.getElementById('btnIngreso');
  const zonaUsuario = document.getElementById('zonaUsuario');
  if (!btnIngreso || !zonaUsuario) return;
  zonaUsuario.innerHTML = '';
  btnIngreso.classList.toggle('oculto', Boolean(A.usuario));

  if (A.usuario) {
    const rotulos = { admin: 'Administrador', editor: 'Docente / Editor', estudiante: 'Estudiante' };
    const chip = A.utils.el('a', { clase: 'chip-usuario', href: '#/cuenta' },
      A.utils.el('span', { clase: 'punto-estado' }),
      A.utils.el('span', { texto: A.usuario.nombre.split(' ')[0] + ' · ' + (rotulos[A.usuario.rol] || A.usuario.rol) })
    );
    zonaUsuario.append(chip);
    if (A.usuario.rol === 'admin' || A.usuario.rol === 'editor') {
      zonaUsuario.append(A.utils.el('a', { clase: 'chip chip--cian', href: '#/admin' }, A.icono('escudo', 14), 'Panel'));
    }
  } else {
    btnIngreso.classList.remove('oculto');
  }
};

/* Botones de la cabecera y el menú móvil. */
A.inicializarCabecera = () => {
  const btnTema = document.getElementById('btnTema');
  if (btnTema) btnTema.addEventListener('click', () => A.tema.alternar());

  const btnMenu = document.getElementById('btnMenu');
  const nav = document.getElementById('navPrincipal');
  const fondo = document.getElementById('fondoMenu');
  if (btnMenu && nav) {
    btnMenu.addEventListener('click', () => {
      const abierto = nav.classList.toggle('abierto');
      fondo?.classList.toggle('visible', abierto);
      btnMenu.setAttribute('aria-expanded', String(abierto));
    });
    fondo?.addEventListener('click', () => {
      nav.classList.remove('abierto');
      fondo.classList.remove('visible');
    });
  }
  const btnIngreso = document.getElementById('btnIngreso');
  if (btnIngreso) btnIngreso.addEventListener('click', () => A.auth.abrirModal('ingresar'));
};

/* Rellena enlaces externos (WhatsApp, redes, contacto) desde config.js. */
A.enlacesExternos = () => {
  const mapa = {
    grupo: CONFIG.grupoWhatsApp,
    canal: CONFIG.canalWhatsApp,
    whatsapp: `https://wa.me/${CONFIG.whatsappNumero}`,
    correo: `mailto:${CONFIG.correo}`,
    facebook: CONFIG.redes.facebook,
    instagram: CONFIG.redes.instagram,
    tiktok: CONFIG.redes.tiktok,
    youtube: CONFIG.redes.youtube
  };
  document.querySelectorAll('[data-enlace]').forEach((enl) => {
    const destino = mapa[enl.dataset.enlace];
    if (destino) enl.setAttribute('href', destino);
  });
  document.querySelectorAll('[data-telefono]').forEach((n) => { n.textContent = CONFIG.whatsappDisplay; });
  document.querySelectorAll('[data-correo]').forEach((n) => { n.textContent = CONFIG.correo; });
};

/* Registro de actividad administrativa (modo demo). */
A.registrarActividad = (accion, detalle = '') => {
  const registro = A.al.obtener(A.claves.actividad, []);
  registro.unshift({
    fecha: new Date().toISOString(),
    usuario: A.usuario ? A.usuario.correo : '—',
    accion,
    detalle
  });
  A.al.guardar(A.claves.actividad, registro.slice(0, 300));
};

/* ==========================================================================
   INICIO: secciones dinámicas de la portada
   ========================================================================== */
A.inicio = {
  procesos() {
    const destino = document.getElementById('inicioProcesos');
    if (!destino) return;
    destino.innerHTML = '';
    const procesos = A.coleccion('procesos').procesos || [];
    procesos.slice(0, 3).forEach((p) => {
      destino.append(
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover tarjeta--proceso' },
          A.utils.el('div', { clase: 'tarjeta__icono' }, A.icono('escudo')),
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: p.nombre }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: (p.descripcion || '').slice(0, 130) + '…' }),
          A.utils.el('button', {
            clase: 'btn btn--fantasma btn--compacto',
            onclick: () => A.ir('procesos')
          }, 'Ver detalles ', A.icono('flecha', 16))
        )
      );
    });
  },

  biblioteca() {
    const destino = document.getElementById('inicioBiblioteca');
    if (!destino) return;
    destino.innerHTML = '';
    (A.coleccion('biblioteca').biblioteca || []).slice(0, 3).forEach((libro) => {
      destino.append(
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover libro' },
          A.utils.el('div', { clase: 'libro__portada' },
            A.utils.el('img', { src: libro.portada || CONFIG.logoClaro, alt: 'Portada de ' + libro.titulo, loading: 'lazy' })),
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: libro.titulo }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: `${libro.curso} · ${libro.tipo}` })
        )
      );
    });
  },

  premium() {
    const destino = document.getElementById('inicioPremium');
    if (!destino) return;
    if (CONFIG.PREMIUM_ENABLED) {
      destino.innerHTML = '';
      destino.append(
        A.utils.el('h2', { texto: 'Unión Premium' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Accede a todos los beneficios de ANATOMIC Premium.' }),
        A.utils.el('a', { clase: 'btn btn--primario', href: '#/premium' }, 'Ver planes ', A.icono('flecha'))
      );
    } else {
      destino.innerHTML = '';
      destino.append(
        A.utils.el('h2', { texto: 'Unión Premium' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Próximamente: refuerzo personalizado, tutorías y más simulacros.' })
      );
    }
  },

  todo() {
    this.procesos();
    this.biblioteca();
    this.premium();
  }
};

/* ==========================================================================
   ARRANQUE
   ========================================================================== */
document.addEventListener('DOMContentLoaded', async () => {
  A.tema.inicial();
  A.inicializarCabecera();

  /* Aviso del modo demostración (ocultable). */
  const aviso = document.getElementById('avisoDemo');
  const btnAviso = document.getElementById('btnCerrarAviso');
  if (btnAviso && aviso && !A.al.obtener('anatomic_aviso_cerrado', false)) {
    aviso.hidden = false;
    btnAviso.addEventListener('click', () => {
      aviso.hidden = true;
      A.al.guardar('anatomic_aviso_cerrado', true);
    });
  }

  const ok = await A.cargarDatos();
  if (!ok) return;

  A.enlacesExternos();
  A.buscador.inicializar();

  if (typeof A.auth !== 'undefined' && A.auth.inicializar) A.auth.inicializar();
  A.inicio.todo();
  A.router.inicializar();
  A.refrescarCabecera();
});


/* ==========================================================================
   VISTA: PROCESOS DE ADMISIÓN
   ========================================================================== */
A.vistas.procesos = (cont) => {
  const datos = A.coleccion('procesos');
  cont.innerHTML = '';
  cont.append(A.utils.el('div', { clase: 'contenedor' },
    A.utils.el('header', { clase: 'cabecera-seccion' },
      A.utils.el('h2', { texto: 'Procesos de admisión — UNSA' }),
      A.utils.el('p', { clase: 'subtitulo', texto: 'Universidad Nacional de San Agustín de Arequipa. Información por proceso, requisitos, cronogramas y enlaces oficiales.' })
    ),
    (datos.procesos || []).map((p) => {
      const uni = (datos.universidades || []).find((u) => u.id === p.universidad) || {};
      return A.utils.el('article', { clase: 'tarjeta', style: 'margin-bottom:18px' },
        A.utils.el('div', { clase: 'fila-flex' },
          A.utils.el('div', { clase: 'tarjeta__icono' }, A.icono('escudo')),
          A.utils.el('div', {},
            A.utils.el('h3', { texto: p.nombre }),
            A.utils.el('p', { clase: 'tarjeta__texto', texto: p.titulo + ' · ' + (uni.nombre || '') })
          )
        ),
        A.utils.el('p', { clase: 'tarjeta__texto', texto: p.descripcion || '' }),
        A.utils.el('div', { clase: 'rejilla-2' },
          A.utils.el('div', {},
            A.utils.el('h4', { texto: 'Requisitos' }),
            A.utils.el('ul', { clase: 'lista-check' }, (p.requisitos || []).map((r) => A.utils.el('li', { texto: r })))
          ),
          A.utils.el('div', {},
            A.utils.el('h4', { texto: 'Cronograma' }),
            A.utils.el('div', { clase: 'tabla-envoltura' },
              A.utils.el('table', { clase: 'tabla' },
                A.utils.el('tbody', {},
                  (p.cronograma || []).map((c) => A.utils.el('tr', {},
                    A.utils.el('td', { texto: c.etapa }),
                    A.utils.el('td', { texto: c.fecha }))))
              ))
          )
        ),
        A.utils.el('div', { clase: 'fila-flex' },
          (p.modalidades || []).map((m) => A.utils.el('span', { clase: 'chip chip--cian', texto: m })),
          A.utils.el('span', { clase: 'empuje' })
        ),
        A.utils.el('div', { clase: 'fila-flex', style: 'margin-top:10px' },
          (p.enlaces || []).map((enl) =>
            A.utils.el('a', { clase: 'btn btn--secundario btn--compacto', href: enl.url, target: '_blank', rel: 'noopener' },
              A.icono('enlace', 15), enl.texto))
        )
      );
    }),
    A.utils.el('section', {},
      A.utils.el('h3', { texto: 'Carreras por área' }),
      A.utils.el('div', { clase: 'rejilla-2' },
        (datos.areas || []).map((area) => {
          const carreras = (datos.carreras || []).filter((c) => c.area === area.id);
          return A.utils.el('div', { clase: 'tarjeta' },
            A.utils.el('h4', { texto: area.nombre + ' (' + carreras.length + ')' }),
            A.utils.el('ul', { clase: 'lista-check' },
              carreras.slice(0, 12).map((c) => A.utils.el('li', { texto: c.nombre }))),
            carreras.length > 12 ? A.utils.el('p', { clase: 'texto-tenue', texto: '+ ' + (carreras.length - 12) + ' carreras más (ver portal oficial)' }) : null
          );
        })
      ),
      A.utils.el('p', { clase: 'campo__ayuda', texto: 'Cronogramas, vacantes y montos cambian cada año: verifica el portal oficial y actualiza la información desde el panel de administración.' })
    )
  ));
};

/* ==========================================================================
   VISTA: TEMARIOS Y MATRICES
   ========================================================================== */
A.vistas.temarios = (cont) => {
  const temario = (A.coleccion('temarios').temarios || [])[0] || {};
  const matriz = A.coleccion('matriz-unsa-2027');
  cont.innerHTML = '';

  /* Tabla de ponderaciones por eje y área (desde la matriz). */
  const filasPeso = (matriz.areas || []).map((area) => {
    const pesos = {};
    (area.ejes || []).forEach((eje) => { pesos[eje.nombre] = eje.peso; });
    return { area: area.nombre, pesos };
  });
  const ejes = ((matriz.areas || [])[0] && matriz.areas[0].ejes) || [];
  const cabeceraPeso = A.utils.el('tr', {},
    A.utils.el('th', { texto: 'Eje temático' }),
    filasPeso.map((f) => A.utils.el('th', { texto: f.area })));

  cont.append(
    A.utils.el('div', { clase: 'contenedor' },
      A.utils.el('header', { clase: 'cabecera-seccion' },
        A.utils.el('h2', { texto: 'Temarios y matrices' }),
        A.utils.el('p', { clase: 'subtitulo', texto: (temario.nombre || 'Temario') + ' · ' + (temario.fuente || '') })
      ),
      A.utils.el('div', { clase: 'fila-flex' },
        A.utils.el('span', { clase: 'chip chip--cian', texto: (temario.ejes || []).length + ' ejes temáticos' }),
        A.utils.el('span', { clase: 'chip', texto: (temario.ejes || []).reduce((s, e) => s + (e.cursos || []).length, 0) + ' cursos' }),
        A.utils.el('a', { clase: 'chip chip--piel', href: '#/calculadora' }, A.icono('calculadora', 14), 'Ver matriz en la calculadora'),
        A.usuario ? A.utils.el('a', { clase: 'chip chip--exito', href: '#/mapa' }, A.icono('mapa', 14), 'Ir a mi mapa de avance') : null
      ),
      A.utils.el('section', { clase: 'seccion', style: 'padding:26px 0' },
        A.utils.el('h3', { texto: 'Distribución de preguntas y ponderaciones' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Puntaje total del examen: 100 puntos · 80 preguntas por área (fuente: R.C.U. N.° 0028-2026). ' + (matriz.estado || '') }),
        A.utils.el('div', { clase: 'tabla-envoltura' },
          A.utils.el('table', { clase: 'tabla' },
            A.utils.el('thead', {}, cabeceraPeso),
            A.utils.el('tbody', {},
              ejes.map((eje) => A.utils.el('tr', {},
                A.utils.el('td', { texto: eje.nombre + ' (' + eje.totalPreguntas + ' preg.)' }),
                filasPeso.map((f) => A.utils.el('td', { texto: f.pesos[eje.nombre] || '—' })))
              )
            )
          )
        )
      ),
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Temario por eje, curso y unidades' }),
        (temario.ejes || []).map((eje) =>
          A.utils.el('details', { clase: 'tarjeta', style: 'margin-bottom:12px' },
            A.utils.el('summary', { style: 'cursor:pointer;font-weight:800' },
              eje.nombre + ' — ' + (eje.cursos || []).length + ' cursos'),
            A.utils.el('ul', { clase: 'lista-check' },
              (eje.cursos || []).map((curso) => {
                const unidades = curso.unidades || [];
                return A.utils.el('li', {},
                  A.utils.el('strong', { texto: curso.nombre + ' (' + unidades.length + ' unidades)' }),
                  A.utils.el('div', { clase: 'texto-secundario', style: 'font-size:.85rem' },
                    unidades.map((u) => u.titulo).join(' · '))
                );
              })
            )
          )
        ),
        A.utils.el('p', { clase: 'campo__ayuda', texto: 'Temario completo en data/temarios.json (editable desde el panel). Los temas finos se ven y marcan en el mapa de avance.' })
      )
    )
  );
};

/* ==========================================================================
   VISTA: IMAGEN INSTITUCIONAL
   ========================================================================== */
A.vistas.imagen = (cont) => {
  cont.innerHTML = '';
  const paleta = [
    ['--cian-electrico', '#00E1FD', 'Cian eléctrico'],
    ['--cian-medio', '#0AC7EB', 'Cian medio'],
    ['--azul-profundo', '#065386', 'Azul profundo'],
    ['--azul-petroleo', '#165A78', 'Azul petróleo'],
    ['--azul-marino', '#0B1233', 'Azul marino'],
    ['--azul-noche', '#041227', 'Azul noche'],
    ['--negro', '#000103', 'Negro'],
    ['--blanco', '#F3F6F7', 'Blanco'],
    ['--azul-corbata', '#04256C', 'Azul corbata'],
    ['--piel', '#C5B4B3', 'Piel']
  ];
  cont.append(
    A.utils.el('div', { clase: 'contenedor' },
      A.utils.el('header', { clase: 'cabecera-seccion' },
        A.utils.el('h2', { texto: 'Imagen institucional' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Identidad visual de ACADEMIA ANATOMIC: logotipo, paleta, tipografías y reglas de uso.' })
      ),
      /* Logotipo y variantes */
      A.utils.el('section', { clase: 'seccion', style: 'padding:26px 0' },
        A.utils.el('h3', { texto: 'Logotipo y variantes' }),
        A.utils.el('div', { clase: 'rejilla-2' },
          A.utils.el('div', { clase: 'tarjeta texto-centrado', style: 'background:#F3F6F7;border:1px solid #ccc' },
            A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Logotipo ANATOMIC original', style: 'margin:0 auto;width:190px' }),
            A.utils.el('p', { clase: 'tarjeta__texto', style: 'color:#0B1233', texto: 'anatomic-logo.png — uso sobre fondos claros' })
          ),
          A.utils.el('div', { clase: 'tarjeta texto-centrado' },
            A.utils.el('img', { src: CONFIG.logoOscuro, alt: 'Logotipo ANATOMIC sobre placa clara', style: 'margin:0 auto;width:190px' }),
            A.utils.el('p', { clase: 'tarjeta__texto', texto: 'anatomic-logo-oscuro.png — placa #F3F6F7 para fondos oscuros' })
          )
        ),
        A.utils.el('p', { clase: 'campo__ayuda', texto: 'El logotipo oficial no se redibuja ni deforma. El búho con lentes, sudadera y libro es la mascota guía de la plataforma.' })
      ),
      /* Paleta */
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Paleta oficial' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Pulsa una tarjeta para copiar el código HEX. 60 % fondos oscuros · 30 % azules de apoyo · 10 % acentos.' }),
        A.utils.el('div', { clase: 'paleta' },
          paleta.map(([nombreVar, hex, nombre]) =>
            A.utils.el('button', {
              clase: 'muestra', style: 'cursor:pointer;text-align:left',
              onclick: async () => {
                const ok = await A.utils.copiar(hex);
                A.toast(ok ? 'Copiado: ' + hex : 'No se pudo copiar (' + hex + ')');
              },
              title: 'Copiar ' + hex
            },
              A.utils.el('div', { clase: 'muestra__color', style: 'background:' + hex }),
              A.utils.el('div', { clase: 'muestra__cuerpo' },
                A.utils.el('span', { clase: 'muestra__nombre', texto: nombre }),
                A.utils.el('span', { clase: 'muestra__hex', texto: hex + ' · ' + nombreVar })
              ))
          )
        )
      ),
      /* Tipografías */
      A.utils.el('section', { clase: 'seccion', style: 'padding:26px 0' },
        A.utils.el('h3', { texto: 'Tipografías' }),
        A.utils.el('div', { clase: 'rejilla-2' },
          A.utils.el('div', { clase: 'tarjeta' },
            A.utils.el('p', { style: "font-family:var(--fuente-titulos);font-size:1.6rem;font-weight:800", texto: 'Montserrat — títulos' }),
            A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Peso 700–800 para encabezados y botones. Alternativa del sistema: Segoe UI / Arial.' })
          ),
          A.utils.el('div', { clase: 'tarjeta' },
            A.utils.el('p', { style: 'font-size:1.05rem', texto: 'Open Sans — texto de lectura' }),
            A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Peso 400 cuerpo y 600–700 negritas. Alternativa del sistema: Calibri / Arial. La palabra ANATOMIC del logotipo es itálica gruesa propia del arte original.' })
          )
        )
      ),
      /* Reglas de uso */
      A.utils.el('section', {},
        A.utils.el('h3', { texto: 'Reglas de uso del logotipo' }),
        A.utils.el('div', { clase: 'rejilla-2' },
          A.utils.el('div', {},
            A.utils.el('h4', { texto: 'Correcto' }),
            A.utils.el('div', { clase: 'uso uso-correcto' }, A.icono('check', 16), 'Mantener la zona de respeto: espacio libre alrededor equivalente a la altura del búho.'),
            A.utils.el('div', { clase: 'uso uso-correcto' }, A.icono('check', 16), 'Tamaño mínimo digital: 32 px de ancho; en impresión: 15 mm.'),
            A.utils.el('div', { clase: 'uso uso-correcto' }, A.icono('check', 16), 'Sobre fondos oscuros, usar la variante con placa clara #F3F6F7.'),
            A.utils.el('div', { clase: 'uso uso-correcto' }, A.icono('check', 16), 'Usar el archivo original sin recolorear.')
          ),
          A.utils.el('div', {},
            A.utils.el('h4', { texto: 'Incorrecto' }),
            A.utils.el('div', { clase: 'uso uso-incorrecto' }, A.icono('cerrar', 16), 'Deformar, rotar o estirar el logotipo.'),
            A.utils.el('div', { clase: 'uso uso-incorrecto' }, A.icono('cerrar', 16), 'Cambiar los colores o aplicar sombras/rellenos.'),
            A.utils.el('div', { clase: 'uso uso-incorrecto' }, A.icono('cerrar', 16), 'Colocarlo sobre fondos ruidosos o fotografías sin placa.'),
            A.utils.el('div', { clase: 'uso uso-incorrecto' }, A.icono('cerrar', 16), 'Reconstruir el búho o la tipografía con otras fuentes.')
          )
        )
      ),
      /* Recursos */
      A.utils.el('section', { clase: 'seccion', style: 'padding:26px 0' },
        A.utils.el('h3', { texto: 'Recursos descargables' }),
        A.utils.el('div', { clase: 'fila-flex' },
          [['Logo PNG', CONFIG.logoClaro], ['Logo placa (oscuro)', CONFIG.logoOscuro], ['Logo SVG', CONFIG.logoSvg], ['Favicon', CONFIG.favicon], ['Banner', CONFIG.bannerHero]].map(([texto, ruta]) =>
            A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: ruta, download: '' }, A.icono('descargar', 16), texto)
          )
        ),
        A.utils.el('p', { clase: 'campo__ayuda', texto: 'El repositorio debe contener solo documentos propios, autorizados o de distribución permitida.' })
      )
    )
  );
};

/* ==========================================================================
   VISTA: COMUNIDAD
   ========================================================================== */
A.vistas.comunidad = (cont) => {
  cont.innerHTML = '';
  cont.append(
    A.utils.el('div', { clase: 'contenedor' },
      A.utils.el('header', { clase: 'cabecera-seccion' },
        A.utils.el('h2', { texto: 'Comunidad ANATOMIC' }),
        A.utils.el('p', { clase: 'subtitulo', texto: 'Únete al grupo y al canal de WhatsApp: avisos de procesos, materiales y simulacros.' })
      ),
      A.utils.el('div', { clase: 'rejilla-2' },
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover tarjeta-whatsapp' },
          A.utils.el('div', { clase: 'tarjeta__icono', style: 'background:rgba(62,213,152,.14);color:var(--verde-exito)' }, A.icono('whatsapp', 24)),
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: 'GRUPO de WhatsApp' }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Conversación, resolución de dudas y acompañamiento entre postulantes de la academia.' }),
          A.utils.el('a', { clase: 'btn btn--primario', href: '#', 'data-enlace': 'grupo', target: '_blank', rel: 'noopener' }, A.icono('whatsapp', 18), 'Unirme al grupo')
        ),
        A.utils.el('article', { clase: 'tarjeta tarjeta--hover tarjeta-whatsapp' },
          A.utils.el('div', { clase: 'tarjeta__icono', style: 'background:rgba(62,213,152,.14);color:var(--verde-exito)' }, A.icono('whatsapp', 24)),
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: 'CANAL de WhatsApp' }),
          A.utils.el('p', { clase: 'tarjeta__texto', texto: 'Avisos oficiales de la academia: cronogramas, material nuevo y fechas de simulacros.' }),
          A.utils.el('a', { clase: 'btn btn--primario', href: '#', 'data-enlace': 'canal', target: '_blank', rel: 'noopener' }, A.icono('whatsapp', 18), 'Seguir el canal')
        )
      ),
      A.utils.el('section', { clase: 'seccion', style: 'padding:26px 0' },
        A.utils.el('div', { clase: 'premium-zona' },
          A.utils.el('div', { clase: 'mascota mascota--mediana', style: 'margin:0 auto 12px' },
            A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
          CONFIG.PREMIUM_ENABLED
            ? A.utils.el('a', { clase: 'btn btn--primario', href: '#/premium' }, 'Conocer Unión Premium ', A.icono('flecha'))
            : A.utils.el('span', { clase: 'proximamente', texto: 'Unión Premium — Próximamente' }),
          A.utils.el('p', { texto: 'Zona premium con refuerzos personalizados, tutorías y simulacros ilimitados.' })
        )
      ),
      A.utils.el('div', { clase: 'rejilla-2' },
        A.utils.el('article', { clase: 'tarjeta' },
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: 'Redes sociales' }),
          A.utils.el('div', { clase: 'fila-flex' },
            A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: '#', 'data-enlace': 'facebook', target: '_blank', rel: 'noopener' }, A.icono('facebook', 16), 'Facebook'),
            A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: '#', 'data-enlace': 'instagram', target: '_blank', rel: 'noopener' }, A.icono('instagram', 16), 'Instagram'),
            A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: '#', 'data-enlace': 'tiktok', target: '_blank', rel: 'noopener' }, A.icono('tiktok', 16), 'TikTok'),
            A.utils.el('a', { clase: 'btn btn--fantasma btn--compacto', href: '#', 'data-enlace': 'youtube', target: '_blank', rel: 'noopener' }, A.icono('youtube', 16), 'YouTube')
          ),
          A.utils.el('p', { clase: 'campo__ayuda', texto: 'Configura los enlaces reales en js/config.js (sección redes).' })
        ),
        A.utils.el('article', { clase: 'tarjeta' },
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: 'Contacto institucional' }),
          A.utils.el('ul', { clase: 'lista-check' },
            A.utils.el('li', {}, 'WhatsApp: ', A.utils.el('a', { href: '#', 'data-enlace': 'whatsapp', target: '_blank', rel: 'noopener' }, A.utils.el('span', { 'data-telefono': '' }))),
            A.utils.el('li', {}, 'Correo: ', A.utils.el('a', { href: '#', 'data-enlace': 'correo' }, A.utils.el('span', { 'data-correo': '' }))),
            A.utils.el('li', { texto: CONFIG.ciudad })
          )
        )
      )
    )
  );
  A.enlacesExternos();
};

/* ==========================================================================
   VISTA: UNIÓN PREMIUM
   ========================================================================== */
A.vistas.premium = (cont) => {
  cont.innerHTML = '';
  const contenedor = A.utils.el('div', { clase: 'contenedor' },
    A.utils.el('header', { clase: 'cabecera-seccion' },
      A.utils.el('h2', { texto: 'Unión Premium' }),
      A.utils.el('p', { clase: 'subtitulo', texto: 'El plan de refuerzo de ACADEMIA ANATOMIC.' })
    )
  );

  if (!CONFIG.PREMIUM_ENABLED) {
    contenedor.append(
      A.utils.el('div', { clase: 'premium-zona' },
        A.utils.el('div', { clase: 'mascota mascota--mediana', style: 'margin:0 auto 14px' },
          A.utils.el('img', { src: CONFIG.logoClaro, alt: 'Búho mascota de ANATOMIC', width: 120, height: 120 })),
        A.utils.el('span', { clase: 'proximamente', texto: 'Próximamente' }),
        A.utils.el('p', { texto: 'Estamos preparando la Unión Premium: refuerzos personalizados, tutorías y simulacros ilimitados. Sigue los avisos por el canal de WhatsApp.' }),
        A.utils.el('a', { clase: 'btn btn--primario', href: '#', 'data-enlace': 'canal', target: '_blank', rel: 'noopener' }, A.icono('whatsapp', 18), 'Recibir aviso cuando abra')
      )
    );
  } else {
    const planes = [
      { nombre: 'Plan Básico', precio: 'S/ 0', esencial: true, items: ['Acceso a la plataforma completa', 'Mapa de avance y simulacros', 'Comunidad de WhatsApp'] },
      { nombre: 'Plan Anatómico', precio: 'S/ 49', items: ['Todo el Plan Básico', 'Refuerzos personalizados', 'Tutorías semanales', 'Simulacros ilimitados'] },
      { nombre: 'Plan Intensivo', precio: 'S/ 89', items: ['Todo el Plan Anatómico', 'Clases grabadas premium', 'Asesoría vocacional 1 a 1', 'Materiales impresos'] }
    ];
    contenedor.append(
      A.utils.el('div', { clase: 'aviso-provisional' },
        A.icono('alerta', 18),
        A.utils.el('span', {}, A.utils.el('strong', { texto: 'Datos de ejemplo: ' }), 'precios y beneficios ilustrativos; configúralos editando la vista premium en js/app.js y activa PREMIUM_ENABLED en js/config.js.')
      ),
      A.utils.el('div', { clase: 'malla' },
        planes.map((plan) => A.utils.el('article', { clase: 'tarjeta plan' + (plan.esencial ? '' : ' plan--destacado') },
          A.utils.el('h3', { clase: 'tarjeta__titulo', texto: plan.nombre }),
          A.utils.el('p', { clase: 'precio', texto: plan.precio + ' ' }),
          A.utils.el('ul', {}, plan.items.map((i) => A.utils.el('li', { texto: i }))),
          A.utils.el('a', { clase: 'btn ' + (plan.esencial ? 'btn--fantasma' : 'btn--primario'), href: '#', 'data-enlace': 'whatsapp', target: '_blank', rel: 'noopener' }, 'Suscribirme')
        ))
      )
    );
  }
  cont.append(contenedor);
  A.enlacesExternos();
};


/* ==========================================================================
   AVISO: POLÍTICA DE PRIVACIDAD Y TRATAMIENTO DE DATOS
   ========================================================================== */
A.avisoPrivacidad = () => {
  A.modal({
    titulo: 'Política de privacidad y tratamiento de datos',
    subtitulo: 'ACADEMIA ANATOMIC — Arequipa, Perú',
    grande: true,
    contenido: `
      <div class="tarjeta" style="font-size:.9rem">
        <p><strong>1. Responsable.</strong> ACADEMIA ANATOMIC (Arequipa, Perú), contacto: <span data-correo></span> · WhatsApp <span data-telefono></span>.</p>
        <p><strong>2. Datos que recopilamos.</strong> Al registrarte solicitamos nombre, correo electrónico y, opcionalmente, proceso, área y carrera de interés. Guardamos tu avance de estudio, favoritos e historial de evaluaciones.</p>
        <p><strong>3. Finalidad.</strong> Los datos se usan únicamente para administrar tu cuenta, mostrar tu avance y mejorar la preparación académica. No vendemos ni cedemos datos a terceros.</p>
        <p><strong>4. Modo demostración.</strong> En modo demo la información se guarda solo en tu navegador (localStorage) y la seguridad es demostrativa. En modo producción (Supabase) los datos se almacenan cifrados en tránsito y protegidos con políticas RLS.</p>
        <p><strong>5. Derechos.</strong> Puedes solicitar acceso, rectificación o eliminación de tus datos escribiendo al correo de contacto. Eliminar tu cuenta también borra tu avance e historial.</p>
        <p><strong>6. Cookies y almacenamiento local.</strong> Usamos localStorage para sesión, tema visual y preferencias; no usamos cookies de publicidad ni seguimiento de terceros.</p>
        <p><strong>7. Contenido.</strong> La plataforma aloja solo documentos propios, autorizados o de distribución permitida.</p>
      </div>`,
    botones: [{ texto: 'Entendido', clase: 'btn--primario' }]
  });
  A.enlacesExternos();
};
