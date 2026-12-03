// ---------- Utilidades ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const soles = n => "S/ " + Number(n).toFixed(2);

// ---------- Datos: Supabase si está configurado, si no productos de ejemplo ----------
async function cargarProductos(){
  if (!HAY_BD) return PRODUCTOS;
  const { data, error } = await db.from("productos")
    .select("id,nombre,descripcion,precio,stock,etiqueta,imagen_url,categorias(nombre)")
    .eq("activo", true).order("id");
  if (error){ console.error(error); window.ERROR_BD = error.message; return PRODUCTOS; }
  return data.map(p => ({ ...p, categoria: p.categorias?.nombre || "" }));
}

// ---------- Carrito: [{id, cant}] guardado en el navegador ----------
const getCarrito = () => JSON.parse(localStorage.getItem("carrito") || "[]").filter(x => x && typeof x === "object");
function setCarrito(c){ localStorage.setItem("carrito", JSON.stringify(c)); actualizarContador(); }
function actualizarContador(){
  const el = document.getElementById("cartCount");
  if (el) el.textContent = getCarrito().reduce((s, x) => s + x.cant, 0);
}
function agregarAlCarrito(id){
  const c = getCarrito(), it = c.find(x => x.id === id), p = TODOS.find(x => x.id === id);
  if (p && p.stock !== undefined && (it ? it.cant : 0) >= p.stock) return alert("No hay más unidades disponibles");
  it ? it.cant++ : c.push({ id, cant: 1 });
  setCarrito(c);
}

// ---------- Tarjetas de producto ----------
function renderProductos(lista, idContenedor){
  const cont = document.getElementById(idContenedor);
  if (!cont) return;
  if (!lista.length){ cont.innerHTML = '<p class="text-center">No encontramos prendas con ese filtro.</p>'; return; }
  cont.innerHTML = lista.map(p => {
    const agotado = p.stock !== undefined && p.stock <= 0;
    const foto = p.imagen_url
      ? `<img src="${esc(p.imagen_url)}" alt="${esc(p.nombre)}" class="ph-prod" loading="lazy">`
      : `<div class="img-ph ph-prod">Foto: ${esc(p.nombre)}</div>`;
    return `<div class="col-6 col-lg-3"><article class="prod${agotado ? ' sin-stock' : ''}">${foto}
      <div class="cuerpo">
        ${agotado ? '<span class="badge-etq align-self-start mb-2" style="background:var(--carbon)">Sin stock</span>'
          : p.etiqueta ? `<span class="badge-etq align-self-start mb-2">${esc(p.etiqueta)}</span>` : ""}
        <span class="cat etiqueta">${esc(p.categoria)}</span>
        <h3>${esc(p.nombre)}</h3>
        <p class="precio mt-auto mb-2">${soles(p.precio)}</p>
        <button class="btn btn-terracota btn-sm" ${agotado ? "disabled" : ""} onclick="agregarAlCarrito(${p.id})">${agotado ? "Sin stock" : "Agregar al carrito"}</button>
      </div></article></div>`;
  }).join("");
}

// Si no se puede leer la base de datos, se avisa arriba y se usan productos de ejemplo
function avisoErrorBD(){
  if (!window.ERROR_BD) return;
  const d = document.createElement("div");
  d.className = "alert alert-warning m-0 rounded-0 text-center small";
  d.textContent = "No se pudo leer la base de datos (" + window.ERROR_BD + "). Se muestran productos de ejemplo.";
  document.body.prepend(d);
}

// ---------- Landing: categorías con la foto de sus productos ----------
function renderCategorias(lista){
  const cont = document.getElementById("listaCategorias");
  if (!cont) return;
  const nombres = [...new Set(lista.map(p => p.categoria).filter(Boolean))];
  cont.innerHTML = nombres.map(n => {
    const prods = lista.filter(p => p.categoria === n), conFoto = prods.find(p => p.imagen_url);
    const foto = conFoto ? `<img src="${esc(conFoto.imagen_url)}" alt="${esc(n)}" class="ph-cat" loading="lazy">`
                         : `<div class="img-ph ph-cat">[Foto: ${esc(n)}]</div>`;
    return `<div class="col-6 col-md-3"><a class="cat-link" href="catalogo.html?cat=${encodeURIComponent(n)}">${foto}
      <h3>${esc(n)}</h3><span class="etiqueta">${prods.length} producto${prods.length > 1 ? "s" : ""}</span></a></div>`;
  }).join("");
}

// Imágenes fijas de la landing (img/hero.jpg, img/nosotros.jpg): si el archivo no existe, se muestra el recuadro
function sinImagen(img){
  const d = document.createElement("div");
  d.className = "img-ph " + (img.dataset.ph || "");
  d.textContent = "[Imagen: " + img.alt + "]";
  img.replaceWith(d);
}

// ---------- Catálogo: filtros ----------
let TODOS = [], categoriaActual = "Todos";
function filtrarCatalogo(){
  const texto = (document.getElementById("buscar")?.value || "").toLowerCase();
  renderProductos(TODOS.filter(p => (categoriaActual === "Todos" || p.categoria === categoriaActual)
    && p.nombre.toLowerCase().includes(texto)), "catalogo");
}

document.addEventListener("DOMContentLoaded", async () => {
  actualizarContador();
  if (document.getElementById("destacados") || document.getElementById("catalogo") || document.getElementById("listaCategorias")) TODOS = await cargarProductos();
  avisoErrorBD();
  renderProductos(TODOS.slice(0, 4), "destacados");
  renderCategorias(TODOS);
  if (document.getElementById("catalogo")){
    const cat = new URLSearchParams(location.search).get("cat");   // viene de la landing: catalogo.html?cat=Casacas
    if (cat){ categoriaActual = cat; document.querySelectorAll(".filtro").forEach(b => b.classList.toggle("active", b.dataset.cat === cat)); }
    filtrarCatalogo();
    document.querySelectorAll(".filtro").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll(".filtro").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); categoriaActual = b.dataset.cat; filtrarCatalogo();
    }));
    document.getElementById("buscar").addEventListener("input", filtrarCatalogo);
  }
  const f = document.getElementById("formBoletin");
  if (f){
    activarValidacion(f);
    f.addEventListener("submit", e => {
      e.preventDefault();
      if (!validarFormulario(f)) return;
      document.getElementById("msgBoletin").textContent = "Listo, te avisaremos de las novedades.";
      f.reset(); f.querySelectorAll(".is-valid").forEach(x => x.classList.remove("is-valid"));
    });
  }
});
