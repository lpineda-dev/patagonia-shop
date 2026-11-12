// ---------- Carrito (contador simple guardado en el navegador) ----------
let carrito = JSON.parse(localStorage.getItem("carrito") || "[]");

function actualizarContador(){
  const c = document.getElementById("cartCount");
  if (c) c.textContent = carrito.length;
}
function agregarAlCarrito(id){
  carrito.push(id);
  localStorage.setItem("carrito", JSON.stringify(carrito));
  actualizarContador();
}

// ---------- Dibuja tarjetas de producto dentro de un contenedor ----------
function renderProductos(lista, idContenedor){
  const cont = document.getElementById(idContenedor);
  if (!cont) return;
  if (lista.length === 0){
    cont.innerHTML = '<p class="text-center">No encontramos prendas con ese filtro. Prueba otra categoría.</p>';
    return;
  }
  cont.innerHTML = lista.map(p => `
    <div class="col-6 col-lg-3">
      <article class="prod">
        <div class="img-ph ph-prod">Foto: ${p.nombre}</div>
        <div class="cuerpo">
          ${p.etiqueta ? `<span class="badge-etq align-self-start mb-2">${p.etiqueta}</span>` : ""}
          <span class="cat etiqueta">${p.categoria}</span>
          <h3>${p.nombre}</h3>
          <p class="precio mt-auto mb-2">S/ ${p.precio.toFixed(2)}</p>
          <button class="btn btn-terracota btn-sm" onclick="agregarAlCarrito(${p.id})">Agregar al carrito</button>
        </div>
      </article>
    </div>`).join("");
}

// ---------- Filtros del catálogo (categoría + búsqueda) ----------
let categoriaActual = "Todos";
function filtrarCatalogo(){
  const texto = (document.getElementById("buscar")?.value || "").toLowerCase();
  const lista = PRODUCTOS.filter(p =>
    (categoriaActual === "Todos" || p.categoria === categoriaActual) &&
    p.nombre.toLowerCase().includes(texto));
  renderProductos(lista, "catalogo");
}

document.addEventListener("DOMContentLoaded", () => {
  actualizarContador();
  renderProductos(PRODUCTOS.slice(0,4), "destacados"); // landing: 4 productos
  if (document.getElementById("catalogo")){            // página de catálogo
    filtrarCatalogo();
    document.querySelectorAll(".filtro").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll(".filtro").forEach(x => x.classList.remove("active"));
      b.classList.add("active");
      categoriaActual = b.dataset.cat;
      filtrarCatalogo();
    }));
    document.getElementById("buscar").addEventListener("input", filtrarCatalogo);
  }
  // Formulario de boletín: solo muestra confirmación (sin backend aún)
  const f = document.getElementById("formBoletin");
  if (f) f.addEventListener("submit", e => {
    e.preventDefault();
    document.getElementById("msgBoletin").textContent = "Listo, te avisaremos de las novedades.";
    f.reset();
  });
});
