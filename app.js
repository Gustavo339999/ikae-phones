// ============ IkaePhones · Página pública ============
(function () {
  const C = window.IKAE_CONFIG;
  const supa = window.supabase && C.SUPABASE_URL.indexOf("TU-PROYECTO") === -1
    ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY)
    : null;

  let tipoCambio = C.TIPO_CAMBIO_RESPALDO;
  let productos = [];
  let filtro = "todos";

  // Del más nuevo al más antiguo
  const MODELOS = [];
  for (let n = 18; n >= 13; n--) MODELOS.push(`iPhone ${n} Pro Max`, `iPhone ${n} Pro`, `iPhone ${n}`);
  MODELOS.splice(MODELOS.indexOf("iPhone 18"), 1); // el iPhone 18 normal no existe

  // Saca la generación del nombre: "iPhone 16 Pro" → "16"
  const serie = (nombre) => ((String(nombre).match(/iphone\s*(\d{2})/i) || [])[1] || "");

  // Fotos incluidas en la carpeta img/ (iPhone 13 al 18 Pro Max)
  const FOTOS = new Set();
  for (let n = 13; n <= 17; n++) ["", "-pro", "-pro-max"].forEach((s) => FOTOS.add(`iphone-${n}${s}`));
  FOTOS.add("iphone-18-pro").add("iphone-18-pro-max");
  const fotoLocal = (nombre) => {
    const slug = String(nombre).toLowerCase().trim().replace(/\s+/g, "-");
    return FOTOS.has(slug) ? `img/${slug}.png` : "";
  };

  // Dibujo de iPhone cuando no hay foto
  const silueta = (p) => {
    const pro = /pro/i.test(p.nombre);
    const max = /max/i.test(p.nombre);
    const w = max ? 74 : 66, h = max ? 150 : 136, x = (120 - w) / 2, y = (170 - h) / 2;
    const lentes = pro
      ? `<circle cx="${x + 15}" cy="${y + 15}" r="5"/><circle cx="${x + 15}" cy="${y + 29}" r="5"/><circle cx="${x + 28}" cy="${y + 22}" r="5"/>`
      : `<circle cx="${x + 15}" cy="${y + 15}" r="5"/><circle cx="${x + 15}" cy="${y + 29}" r="5"/>`;
    return `<svg class="silueta" viewBox="0 0 120 170" aria-hidden="true">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" class="s-cuerpo"/>
      <rect x="${x + 6}" y="${y + 6}" width="${pro ? 30 : 24}" height="${pro ? 32 : 30}" rx="8" class="s-modulo"/>
      <g class="s-lente">${lentes}</g>
      <text x="60" y="${y + h - 22}" text-anchor="middle" class="s-num">${esc(serie(p.nombre))}</text>
    </svg>`;
  };

  // ---------- Enlaces y datos fijos ----------
  const wa = (texto) =>
    "https://wa.me/" + C.WHATSAPP + (texto ? "?text=" + encodeURIComponent(texto) : "");

  document.querySelectorAll("[data-wa]").forEach((a) => {
    a.href = wa("Hola IkaePhones, quiero hacer una consulta.");
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-ig]").forEach((a) => (a.href = C.INSTAGRAM));
  document.querySelectorAll("[data-tt]").forEach((a) => (a.href = C.TIKTOK));
  const q = encodeURIComponent(C.MAPA_BUSQUEDA);
  const mapa = document.getElementById("mapa");
  if (mapa) mapa.src = "https://maps.google.com/maps?q=" + q + "&z=16&output=embed";
  const linkMapa = C.MAPA_LINK || "https://www.google.com/maps/search/?api=1&query=" + q;
  document.querySelectorAll("[data-maps]").forEach((a) => (a.href = linkMapa));
  document.getElementById("anio").textContent = new Date().getFullYear();

  // ---------- Menú en celular ----------
  const nav = document.getElementById("nav");
  document.getElementById("navToggle").addEventListener("click", () => nav.classList.toggle("abierto"));
  document.querySelectorAll("#navLinks a").forEach((a) =>
    a.addEventListener("click", () => nav.classList.remove("abierto"))
  );

  // ---------- Animación al hacer scroll ----------
  const obs = new IntersectionObserver(
    (entradas) => entradas.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), obs.unobserve(e.target))),
    { threshold: 0.12 }
  );
  const observar = () => document.querySelectorAll(".reveal:not(.visible)").forEach((el) => obs.observe(el));
  observar();

  // ---------- Personita de bienvenida ----------
  const saludo = document.getElementById("saludo");
  const ocultarSaludo = () => {
    saludo.classList.add("oculto");
    try { sessionStorage.setItem("ikae-saludo", "1"); } catch {}
  };
  let yaSaludo = false;
  try { yaSaludo = sessionStorage.getItem("ikae-saludo") === "1"; } catch {}
  if (yaSaludo || C.MOSTRAR_SALUDO === false) saludo.remove();
  else {
    document.getElementById("saludoCerrar").addEventListener("click", ocultarSaludo);
    setTimeout(ocultarSaludo, 12000);
  }

  // ---------- Formato ----------
  const fmt = (n, dec = 0) =>
    Number(n).toLocaleString("es-BO", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Tipo de cambio ----------
  // 1) Si en el panel elegiste "manual", usa ese valor.
  // 2) Si no, intenta leer el oficial del BCB (función /api/tipo-cambio).
  // 3) Si nada responde, usa el último guardado o el de respaldo.
  async function cargarTipoCambio() {
    let ajustes = null;
    if (supa) {
      try {
        const { data } = await conTiempo(supa.from("ajustes").select("*").eq("id", 1).maybeSingle(), 4000);
        ajustes = data;
      } catch {}
    }
    let fuente = "";
    if (ajustes && ajustes.modo === "manual" && ajustes.tipo_cambio > 0) {
      tipoCambio = Number(ajustes.tipo_cambio);
      fuente = "";
    } else {
      try {
        const r = await fetch("/api/tipo-cambio");
        const j = await r.json();
        if (j.valor > 0) {
          tipoCambio = j.valor;
          fuente = "· BCB oficial";
        } else throw 0;
      } catch {
        if (ajustes && ajustes.tipo_cambio > 0) tipoCambio = Number(ajustes.tipo_cambio);
      }
    }
    const tcValor = document.getElementById("tc-valor");
    const tcFuente = document.getElementById("tc-fuente");
    if (tcValor) tcValor.textContent = fmt(tipoCambio, 2);
    if (tcFuente) tcFuente.textContent = fuente;
  }

  // ---------- Productos ----------
  // Si Supabase tarda o falla, se muestra la lista fija para que el catálogo nunca quede vacío
  const conTiempo = (promesa, ms) =>
    Promise.race([promesa, new Promise((_, no) => setTimeout(() => no(new Error("tiempo")), ms))]);
  const listaFija = () => MODELOS.map((nombre, i) => ({ id: i + 1, nombre, orden: i + 1 }));

  async function cargarProductos() {
    productos = listaFija();
    if (supa) {
      try {
        const { data, error } = await conTiempo(
          supa.from("productos").select("*").eq("visible", true)
            .order("orden", { ascending: true }).order("creado", { ascending: false }),
          6000
        );
        if (!error && data && data.length) productos = data;
      } catch (e) {
        console.warn("Catálogo: usando la lista fija", e);
      }
    }
    pintar();
  }

  function pintar() {
    const cont = document.getElementById("productos");
    const lista = productos.filter((p) => filtro === "todos" || serie(p.nombre) === filtro);
    document.getElementById("vacio").hidden = lista.length > 0;

    cont.innerHTML = lista
      .map((p) => {
        const conStock = p.stock !== undefined && p.stock !== null;
        const agotado = conStock && Number(p.stock) <= 0;
        const msg = `Hola IkaePhones, me interesa el ${p.nombre}${p.detalle ? " (" + p.detalle + ")" : ""}. ¿Qué precio tiene?`;
        return `
        <article class="card reveal ${agotado ? "agotado-card" : ""}">
          <div class="card-img">
            ${(() => {
              const foto = p.imagen_url || fotoLocal(p.nombre);
              return foto ? `<img src="${esc(foto)}" alt="${esc(p.nombre)}" loading="lazy">` : silueta(p);
            })()}
            ${p.estado ? `<span class="badge ${p.estado === "nuevo" ? "nuevo" : ""}">${p.estado === "nuevo" ? "Nuevo" : "Seminuevo"}</span>` : ""}
            ${agotado ? `<span class="badge badge-stock agotado">Agotado</span>` : ""}
          </div>
          <div class="card-body">
            <h3>${esc(p.nombre)}</h3>
            ${p.detalle ? `<p class="card-detalle">${esc(p.detalle)}</p>` : ""}
            <a class="btn btn-gold" target="_blank" rel="noopener" href="${wa(msg)}">${agotado ? "Agotado" : "Consultar precio"}</a>
          </div>
        </article>`;
      })
      .join("");
    observar();
  }

  const filtrosEl = document.getElementById("filtros");
  if (filtrosEl) filtrosEl.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    document.querySelectorAll(".chip").forEach((c) => c.classList.remove("activo"));
    b.classList.add("activo");
    filtro = b.dataset.filtro;
    pintar();
  });

  // Primero el tipo de cambio, luego productos
  // Sin catálogo en esta versión
  if (document.getElementById("productos")) cargarTipoCambio().finally(cargarProductos);
})();
