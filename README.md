# ANATOMIC — Plataforma web de la Academia Preuniversitaria

Plataforma educativa interactiva de **ACADEMIA ANATOMIC** (Arequipa, Perú) para la preparación del examen de admisión de la **UNSA** y sus procesos: **CEPRUNSA, Examen Ordinario y CEPREQUINTOS**.

Construida con **HTML5, CSS3 y JavaScript puro** (sin frameworks ni compilación), lista para publicarse en **GitHub Pages** y con integración preparada para **Supabase** (autenticación, PostgreSQL, almacenamiento de archivos y políticas RLS).

---

## Índice

1. [Características](#características)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Instalación local](#instalación-local)
4. [Subir a GitHub y activar GitHub Pages](#subir-a-github-y-activar-github-pages)
5. [Personalización](#personalización)
6. [Modo demo vs. modo producción](#modo-demo-vs-modo-producción)
7. [Configurar Supabase (esquema SQL y políticas RLS)](#configurar-supabase)
8. [Cuentas de demostración](#cuentas-de-demostración)
9. [Carga masiva por CSV](#carga-masiva-por-csv)
10. [La matriz UNSA 2027](#la-matriz-unsa-2027)
11. [Seguridad y respaldos](#seguridad-y-respaldos)
12. [Solución de problemas](#solución-de-problemas)

---

## Novedades de esta versión (v2, diciembre 2026)

- **Simulacro completo UNSA 2027 · Ingenierías 01**: 80 preguntas de los 7 ejes en el orden del examen, 180 minutos, puntaje **ponderado sobre 100** con el valor de cada pregunta según la matriz, y revisión con la explicación de cada clave. Las preguntas también alimentan los simulacros aleatorios.
- Simulacros con `"ordenFijo": true` (no se barajan) y `"ponderado": true` (suman el campo `valor` de cada pregunta). Filtro `"filtro": { "simulacro": "<id>" }` para usar solo las preguntas marcadas con ese `simulacro`.
- Cabecera de escritorio en dos filas (marca y cuenta arriba, menú completo abajo) para que no se parta entre 1024 y 1440 px; se añadieron **Simulacros** y **Estadísticas** al menú.
- El búho del logo ya no muestra un recuadro blanco sobre la placa clara.
- Corregido: el filtro por eje que se elige en el panel (Simulacros) ahora sí se aplica.

## Características

| Módulo | Descripción |
| --- | --- |
| **Procesos de admisión** | CEPRUNSA, Ordinario y CEPREQUINTOS: requisitos, cronogramas, carreras por área y enlaces oficiales. |
| **Temarios y matrices** | Temario oficial UNSA 2027 (R.C.U. N.° 0028-2026) completo y matriz de evaluación con ponderaciones por área. |
| **Registro gratuito + Mapa de avance** | Registro e inicio de sesión gratuitos; mapa interactivo con estados *pendiente / en proceso / dominado*, porcentajes por curso y total, guardado por usuario. |
| **Biblioteca virtual editable** | Libros, compendios y separatas con buscador, filtros, favoritos y recientes; gestión completa desde el panel. |
| **Videoteca editable** | Clases por curso y docente con YouTube/Vimeo incrustado y permisos (público / estudiantes). |
| **Zona PVP** | Prácticas con filtros por curso, tema y dificultad; 5 alternativas, corrección automática y retroalimentación. |
| **Simulacros + repositorio de exámenes** | Simulacros con temporizador, navegación, calificación automática y revisión con explicación; repositorio de exámenes anteriores con solucionarios. |
| **Calculadora de puntaje** | Puntaje según la matriz UNSA 2027 por área (Ingenierías / Biomédicas / Sociales). Valores PROVISIONALES. |
| **Estadísticas** | Historial, % de aciertos, cursos con mayor y menor rendimiento, gráficos en canvas y ranking local opcional. |
| **Unión Premium** | Zona con leyenda «PRÓXIMAMENTE», controlada por `PREMIUM_ENABLED` en `js/config.js`. |
| **Mi cuenta** | Perfil, avance, favoritos, historial y cierre de sesión. |
| **Panel de administración** | Dashboard, CRUD de todos los contenidos, usuarios y roles, CSV, edición de la matriz, respaldos JSON y registro de actividades. |
| **Imagen institucional** | Logotipo y variantes, paleta con botón «copiar», tipografías, reglas de uso del logo, mascota y recursos descargables. |

## Estructura del proyecto

```
anatomic/
├── index.html                  # Página única (SPA con rutas hash)
├── css/
│   ├── variables.css           # Paleta oficial y tokens (tema claro/oscuro)
│   ├── base.css                # Reset, tipografía, cabecera, pie, responsive
│   └── componentes.css         # Tarjetas, formularios, evaluaciones, admin…
├── js/
│   ├── config.js               # ★ TODO lo editable: nombre, WhatsApp, redes, Supabase, PREMIUM
│   ├── app.js                  # Núcleo: datos, router, buscador, tema, vistas públicas
│   ├── auth.js                 # Registro/login, roles, sesión, Mi cuenta
│   ├── mapa.js                 # Mapa de avance interactivo
│   ├── biblioteca.js            # Biblioteca virtual
│   ├── videoteca.js            # Videoteca
│   ├── pvp.js                  # Prácticas de velocidad y precisión
│   ├── simulacros.js           # Simulacros + repositorio de exámenes
│   ├── calculadora.js          # Calculadora de puntaje (matriz 2027)
│   ├── estadisticas.js         # Estadísticas y gráficos
│   └── admin.js                # Panel de administración
├── data/                       # Datos de ejemplo (editables desde el panel)
│   ├── procesos.json           # UNSA, procesos, áreas y carreras
│   ├── temarios.json           # Temario UNSA 2027 (7 ejes, 20 cursos, 675 temas)
│   ├── matriz-unsa-2027.json   # Matriz de evaluación (PROVISIONAL)
│   ├── biblioteca.json         # 5 materiales de ejemplo
│   ├── videoteca.json          # 5 videos de ejemplo
│   ├── pvp.json                # 4 prácticas con 10 preguntas
│   ├── examenes.json           # Simulacros + repositorio de exámenes
│   └── preguntas.json          # Banco de preguntas (32 de muestra + 80 del Simulacro Ingenierías 01)
├── assets/
│   ├── logo/                   # anatomic-logo.png, anatomic-logo.svg,
│   │                           # anatomic-logo-oscuro.png, favicon.png
│   ├── img/                    # Portadas, banners
│   └── docs/                   # Plantillas CSV y material (PDF) que publiques
└── README.md
```

## Instalación local

No hay nada que instalar; solo sirve la carpeta con un servidor local (el navegador bloquea `fetch` de JSON al abrir `index.html` directamente con `file://`):

```bash
# Opción A: Python (casi todo sistema lo trae)
cd anatomic
python3 -m http.server 8000
# abre http://localhost:8000

# Opción B: Node
npx serve .

# Opción C: extensión "Live Server" de VS Code (clic derecho en index.html → Open with Live Server)
```

## Subir a GitHub y activar GitHub Pages

1. Crea un repositorio en GitHub (p. ej. `anatomic`).
2. Sube el proyecto:

```bash
cd anatomic
git init
git add .
git commit -m "Plataforma ANATOMIC"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/anatomic.git
git push -u origin main
```

3. Activa GitHub Pages:
   - Entra a **Settings → Pages**.
   - En «Build and deployment», elige **Deploy from a branch**.
   - Rama: **main** · Carpeta: **/(root)** → **Save**.
4. Tu web quedará en `https://TU-USUARIO.github.io/anatomic/` (tarda 1–2 minutos).

> Las rutas son relativas, así que la web funciona igual si el repositorio se llama `TU-USUARIO.github.io` (raíz) o cualquier otro nombre (subcarpeta).

## Personalización

Todo lo editable vive en **`js/config.js`**:

| Clave | Para qué sirve |
| --- | --- |
| `nombreAcademia`, `eslogan`, `ciudad` | Textos institucionales. |
| `grupoWhatsApp`, `canalWhatsApp` | Enlaces al **GRUPO** y al **CANAL**. |
| `whatsappNumero`, `correo` | Contacto (formato `wa.me/51987915899`). |
| `redes` | Enlaces de Facebook, Instagram, TikTok, YouTube. |
| `PREMIUM_ENABLED` | `false` = zona con «PRÓXIMAMENTE»; `true` = planes y suscripción. |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Activa el modo producción (solo la clave **pública** anon). |
| `logoClaro`, `logoOscuro`, `favicon` | Rutas del logotipo. |

**Cambiar colores:** edita los valores HEX en `css/variables.css` (la paleta oficial está comentada). Los temas claro/oscuro heredan los cambios.

**Cambiar el logo:** reemplaza los archivos en `assets/logo/` manteniendo los nombres. Sobre fondos oscuros usa `anatomic-logo-oscuro.png` (placa blanca `#F3F6F7`). Reglas de uso en la sección «Imagen institucional» de la web.

**Enlaces de WhatsApp y matriz:** también pueden actualizarse sin tocar código desde el panel de administración (ver secciones siguientes).

## Modo demo vs. modo producción

| | **Modo demo** (predeterminado) | **Modo producción** |
| --- | --- | --- |
| Datos | `data/*.json` + ediciones en `localStorage` | PostgreSQL (Supabase) |
| Usuarios | `localStorage` (hash de contraseña local) | GoTrue de Supabase |
| Seguridad | **Solo demostrativa** (localStorage no es seguro) | RLS + claves por rol |
| Activación | (por defecto) | Completar `SUPABASE_URL` y `SUPABASE_ANON_KEY` en `js/config.js` |

> ⚠️ En modo demo cualquiera con acceso al navegador puede ver los datos locales. La seguridad real exige activar el modo producción. Nunca coloques la clave `service_role` en el código: solo la clave pública `anon`.

## Configurar Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com) (región cercana, p. ej. N. Virginia o São Paulo).
2. **Authentication → Providers → Email**: actívalo. Opcional: desactiva «Confirm email» mientras pruebas.
3. **SQL Editor**: ejecuta el esquema y las políticas de abajo.
4. Copia **Project URL** y la clave **anon** (Settings → API) en `js/config.js`. Al recargar, la plataforma leerá perfiles y sesión desde Supabase (los contenidos seguirán mostrando los JSON locales hasta que los puebles en las tablas).

### Esquema SQL (modelo completo)

```sql
-- ==========================================================
-- ANATOMIC — Esquema de producción (Supabase / PostgreSQL)
-- ==========================================================

create type rol_usuario as enum ('admin', 'editor', 'estudiante');

create table universidades (
  id uuid primary key default gen_random_uuid(),
  siglas text not null,
  nombre text not null,
  ciudad text,
  web text
);

create table areas (
  id text primary key,              -- 'ingenierias' | 'biomedicas' | 'sociales'
  nombre text not null
);

create table admission_processes (  -- procesos de admisión
  id uuid primary key default gen_random_uuid(),
  universidad_id uuid references universidades(id),
  anio int not null,
  nombre text not null,             -- 'CEPRUNSA', 'Ordinario', 'CEPREQUINTOS'
  modalidad text,
  area_id text references areas(id),
  descripcion text,
  requisitos jsonb default '[]',
  cronograma jsonb default '[]',
  enlaces jsonb default '[]',
  creado_en timestamptz default now(),
  unique (universidad_id, anio, nombre, modalidad)
);

create table careers (
  id uuid primary key default gen_random_uuid(),
  universidad_id uuid references universidades(id),
  area_id text references areas(id),
  nombre text not null
);

create table subjects (             -- cursos/asignaturas
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique
);

create table syllabuses (           -- temarios por proceso/año
  id uuid primary key default gen_random_uuid(),
  proceso_id uuid references admission_processes(id),
  anio int not null,
  eje text not null,                -- 'Aptitud Académica', 'Matemática', …
  curso_id uuid references subjects(id),
  unique (proceso_id, eje, curso_id)
);

create table syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  syllabus_id uuid references syllabuses(id) on delete cascade,
  unidad text not null,
  tema text not null
);

create table matrices (             -- matriz de evaluación por año
  id uuid primary key default gen_random_uuid(),
  anio int not null,
  area_id text references areas(id),
  data jsonb not null,              -- mismo formato que data/matriz-unsa-2027.json
  actualizado_en timestamptz default now(),
  unique (anio, area_id)
);

create table publishers (
  id uuid primary key default gen_random_uuid(),
  nombre text not null
);

create table books (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  editorial text,
  curso text,
  tipo text,
  anio int,
  descripcion text,
  portada text,                     -- URL o ruta de Storage
  enlace text,
  creado_por uuid,
  creado_en timestamptz default now()
);

create table past_exams (           -- exámenes anteriores
  id uuid primary key default gen_random_uuid(),
  universidad text,
  anio int not null,
  proceso text,
  area text,
  titulo text not null,
  enlace text,
  solucionario text,
  clave text
);

create table practices (            -- prácticas PVP
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  curso text,
  tema text,
  dificultad text
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  banco text not null default 'simulacro',   -- 'pvp' | 'simulacro'
  practica_id uuid references practices(id) on delete cascade,
  curso text,
  tema text,
  dificultad text,
  enunciado text not null
);

create table alternatives (
  id uuid primary key default gen_random_uuid(),
  pregunta_id uuid references questions(id) on delete cascade,
  texto text not null,
  es_correcta boolean default false,
  orden int not null
);

create table simulations (          -- definiciones de simulacro
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  duracion_min int not null,
  cantidad_preguntas int not null,
  filtro jsonb default '{}'
);

create table videos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  curso text,
  tema text,
  docente text,
  proveedor text,
  id_video text,
  permiso text default 'estudiante',  -- 'publico' | 'estudiante'
  material text
);

create table perfiles (             -- espejo de usuarios de autenticación
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  correo text not null,
  rol rol_usuario not null default 'estudiante',
  estado text not null default 'activo',  -- 'activo' | 'bloqueado'
  proceso text default 'ordinario',
  area text default 'sociales',
  carrera text,
  creado_en timestamptz default now()
);

create table enrollments (          -- matrícula en procesos/ciclos
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references perfiles(id) on delete cascade,
  proceso_id uuid references admission_processes(id),
  fecha date default current_date
);

create table user_progress (        -- mapa de avance
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references perfiles(id) on delete cascade,
  tema text not null,               -- 'curso|unidad|tema'
  estado text not null default 'pendiente',  -- 'pendiente'|'proceso'|'dominado'
  fecha timestamptz default now(),
  unique (usuario_id, tema)
);

create table simulation_attempts (  -- intentos de simulacros y PVP
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references perfiles(id) on delete cascade,
  simulacro_id uuid references simulations(id),
  nombre_evaluacion text,
  aciertos int not null,
  total int not null,
  duracion_seg int,
  detalle jsonb default '[]',
  fecha timestamptz default now()
);

create table favoritos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references perfiles(id) on delete cascade,
  libro_id uuid references books(id) on delete cascade,
  unique (usuario_id, libro_id)
);

create table actividad_admin (     -- registro de actividades administrativas
  id bigint generated always as identity primary key,
  usuario text,
  accion text not null,
  detalle text,
  fecha timestamptz default now()
);
```

### Políticas RLS (Row Level Security)

```sql
-- Activa RLS en todas las tablas
alter table perfiles            enable row level security;
alter table books               enable row level security;
alter table videos              enable row level security;
alter table practices           enable row level security;
alter table questions           enable row level security;
alter table alternatives        enable row level security;
alter table simulations         enable row level security;
alter table simulation_attempts enable row level security;
alter table user_progress       enable row level security;
alter table favoritos           enable row level security;
alter table past_exams          enable row level security;
alter table matrices            enable row level security;
alter table actividad_admin     enable row level security;
alter table universidades       enable row level security;
alter table areas               enable row level security;
alter table admission_processes enable row level security;
alter table careers             enable row level security;
alter table syllabuses          enable row level security;
alter table syllabus_topics     enable row level security;
alter table publishers          enable row level security;
alter table enrollments         enable row level security;

-- Funciones de rol (seguras, SECURITY DEFINER para evitar recursión)
create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles p where p.id = auth.uid() and p.rol = 'admin');
$$;

create or replace function es_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select es_admin() or exists (select 1 from perfiles p where p.id = auth.uid() and p.rol = 'editor');
$$;

-- PERFILES: cada usuario ve/edita el suyo; el admin ve todos
create policy "perfil propio lectura"  on perfiles for select using (auth.uid() = id or es_admin());
create policy "perfil propio edicion"  on perfiles for update using (auth.uid() = id or es_admin());
create policy "perfil insercion"       on perfiles for insert with check (auth.uid() = id or es_admin());

-- CONTENIDO PÚBLICO DE LECTURA: procesos, temarios, matrices, carreras, exámenes
create policy "lectura publica procesos"     on admission_processes for select using (true);
create policy "lectura publica temarios"     on syllabuses        for select using (true);
create policy "lectura publica temas"        on syllabus_topics   for select using (true);
create policy "lectura publica matrices"     on matrices          for select using (true);
create policy "lectura publica carreras"     on careers           for select using (true);
create policy "lectura publica areas"        on areas             for select using (true);
create policy "lectura publica universidad" on universidades     for select using (true);
create policy "lectura publica examenes"    on past_exams        for select using (true);

-- BIBLIOTECA y VIDEOTECA: lectura para autenticados; escritura solo admin/editor
create policy "lectura libros"     on books        for select using (true);
create policy "escritura libros"    on books        for all using (es_editor());
create policy "lectura videos"     on videos       for select using (true);
create policy "escritura videos"    on videos       for all using (es_editor());
create policy "lectura practicas"  on practices    for select using (true);
create policy "escritura practicas" on practices   for all using (es_editor());
create policy "lectura preguntas"  on questions    for select using (true);
create policy "escritura preguntas" on questions   for all using (es_editor());
create policy "lectura alternat"   on alternatives for select using (true);
create policy "escritura alternat" on alternatives for all using (es_editor());
create policy "lectura simulacros" on simulations  for select using (true);
create policy "escritura simulacros" on simulations for all using (es_editor());
create policy "lectura editores"   on publishers   for select using (true);
create policy "escritura editores" on publishers   for all using (es_editor());

-- DATOS PROPIOS DEL ESTUDIANTE: progreso, intentos, favoritos y matrículas
create policy "progreso propio"     on user_progress       for all using (auth.uid() = usuario_id);
create policy "intentos propio"      on simulation_attempts for all using (auth.uid() = usuario_id);
create policy "favorito propio"      on favoritos           for all using (auth.uid() = usuario_id);
create policy "matricula propia"     on enrollments         for all using (auth.uid() = usuario_id);

-- ACTIVIDAD ADMINISTRATIVA: insertar/editar solo admin; lectura solo admin
create policy "actividad solo admin" on actividad_admin for all using (es_admin());
```

> **Archivos privados (PDF de la biblioteca):** sube los PDF a **Storage** (bucket `materiales`, privado) y guarda en `books.enlace` la ruta; crea una política de Storage para que solo estudiantes autenticados generen URLs firmadas temporales, o entrega enlaces firmados de corta duración desde una función `edge`.

## Cuentas de demostración

| Cuenta | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@anatomic.com` | `Anatomic2027` |
| Estudiante (Ana) | `ana@demo.com` | `Estudiante2027` |
| Estudiante (Luis) | `luis@demo.com` | `Estudiante2027` |

Los dos estudiantes traen intentos de simulacro de ejemplo para ver estadísticas y ranking.

## Carga masiva por CSV

En el panel de administración → **Carga CSV** (plantillas en `assets/docs/`):

- `plantilla-biblioteca.csv`: `titulo,editorial,curso,tipo,anio,enlace,portada,descripcion,etiquetas`
- `plantilla-videoteca.csv`: `titulo,curso,tema,docente,proveedor,idVideo,permiso,material,descripcion`
- `plantilla-preguntas.csv`: `id,eje,curso,tema,dificultad,enunciado,alt1,alt2,alt3,alt4,alt5,correcta,explicacion`
- `plantilla-usuarios.csv`: `nombre,correo,clave,rol,proceso,area,carrera`

Acepta separador `,` o `;` y campos con comillas dobles. `correcta` usa 0–4 (A–E).

## La matriz UNSA 2027

Vive en `data/matriz-unsa-2027.json` (fuente: Resolución **R.C.U. N.° 0028-2026**, documento adjunto) y es editable desde **Panel → Matriz UNSA 2027** (valida JSON, recalcula totales y descarga copias).

> ⚠️ **PROVISIONAL – verificar con la resolución oficial.** Cambia preguntas o puntajes por asignatura si la resolución oficial los ajusta. La penalización por respuesta incorrecta/en blanco está en 0 y debe confirmarse.

## Seguridad y respaldos

- **Roles**: visitante (contenido público), estudiante, docente/editor (contenidos) y administrador (todo).
- **Demo**: hash de contraseñas local y localStorage — solo demostrativo.
- **Producción**: Supabase Auth + RLS (políticas de arriba) + archivos con enlaces temporales.
- **Respaldos**: Panel → Respaldos → *Exportar todo* (JSON con fecha) / *Importar respaldo*. En producción, activa además los respaldos automáticos de Supabase.
- **Actividad**: el panel registra acciones administrativas (quién, qué y cuándo) y permite exportarlas.
- **Contenido**: el repositorio debe contener **solo documentos propios, autorizados o de distribución permitida**.
- **Privacidad**: la política de tratamiento de datos está disponible en el pie de página.

## Solución de problemas

| Síntoma | Causa/solución |
| --- | --- |
| «No pude leer los datos de la plataforma» | Abriste `index.html` con `file://`. Sirve la carpeta con un servidor local o GitHub Pages. |
| Cambios del admin «desaparecen» | En modo demo viven en el navegador donde se hicieron; usa *Exportar todo* para migrarlos. |
| Videos no cargan | El administrador debe registrar el ID/URL de YouTube; los de ejemplo vienen sin ID. |
| Favicon o logo distintos | Reemplaza los archivos en `assets/logo/` manteniendo los mismos nombres. |

---

**ACADEMIA ANATOMIC** — Arequipa, Perú · WhatsApp: +51 987 915 899 · mr.anatomic@gmail.com
