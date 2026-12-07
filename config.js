/* ==========================================================================
   ANATOMIC — config.js
   Configuración centralizada: aquí se editan nombre, enlaces de WhatsApp,
   redes, contacto, modo producción (Supabase) y rutas del logo.
   No coloques claves secretas: solo la clave pública ANON de Supabase.
   ========================================================================== */

const CONFIG = {
  /* --- Identidad de la academia --- */
  nombreAcademia: 'ACADEMIA ANATOMIC',
  nombreCorto: 'ANATOMIC',
  eslogan: 'Tu preparación universitaria comienza aquí',
  ciudad: 'Arequipa, Perú',
  universidadObjetivo: 'UNSA — Universidad Nacional de San Agustín de Arequipa',

  /* --- Enlaces de WhatsApp (comunidad) --- */
  grupoWhatsApp: 'https://chat.whatsapp.com/LQaA1N66hghFoq7GNnT4aa',      // GRUPO
  canalWhatsApp: 'https://whatsapp.com/channel/0029VanhjNMCRs1t69Lgzy2B', // CANAL

  /* --- Contacto institucional --- */
  whatsappNumero: '51987915899',     // +51 987 915 899 (formato wa.me)
  whatsappDisplay: '+51 987 915 899',
  correo: 'mr.anatomic@gmail.com',
  telefonoFijo: '',                  // opcional: teléfono fijo de la academia

  /* --- Redes sociales (reemplaza '#' con tus enlaces) --- */
  redes: {
    facebook: '#',
    instagram: '#',
    tiktok: '#',
    youtube: '#'
  },

  /* --- Unión Premium --- */
  PREMIUM_ENABLED: false,            // true = muestra planes y suscripción

  /* --- Modo de funcionamiento ---
     DEMO (por defecto): todo funciona con los JSON + localStorage.
     PRODUCCIÓN: completa con las credenciales PÚBLICAS de tu proyecto
     Supabase; la autenticación y los datos se leen/escriben allí. */
  SUPABASE_URL: '',                  // p. ej. https://xxxx.supabase.co
  SUPABASE_ANON_KEY: '',             // clave pública ANON (nunca la service_role)

  /* --- Rutas del logotipo --- */
  logoClaro: 'assets/logo/anatomic-logo.png',        // sobre fondos claros
  logoOscuro: 'assets/logo/anatomic-logo-oscuro.png', // placa clara p/ fondos oscuros
  logoSvg: 'assets/logo/anatomic-logo.svg',
  favicon: 'assets/logo/favicon.png',
  bannerHero: 'assets/img/banner-principal.png',

  /* --- Estado demo (mostrado en el aviso del modo demo) --- */
  modoAviso: 'Modo demostración: los datos se guardan en este navegador (localStorage). Configura Supabase en js/config.js para producción.'
};

/* Congelar la configuración para evitar cambios accidentales en runtime */
Object.freeze(CONFIG);
