// ---------- Panel de administración (Supabase Auth + Storage) ----------
const $ = id => document.getElementById(id);
let editandoId = null, imagenActual = null;
const aviso = (t, tipo = "danger") => { $("msgAdmin").className = "alert alert-" + tipo; $("msgAdmin").textContent = t; };

// ⚠ SOLO PARA EL PROYECTO ACADÉMICO: usuario y clave visibles en el código (no es seguro en producción)
const ADMIN_USER = "admin", ADMIN_PASS = "patagonia2026";

async function entrar(){
  $("login").classList.add("d-none"); $("panel").classList.remove("d-none");
  try {
    const nCat = await cargarCategorias();
    await listarProductos(); await listarCategorias(); await listarPedidos();
    const nProd = (window.LISTA || []).length;
    if (!nCat) aviso("Conectado a Supabase, pero no hay categorías. Ejecuta sql/schema.sql (o sql/arreglo_permisos.sql si ya tienes datos).", "warning");
    else aviso("Conectado a Supabase: " + nCat + " categorías y " + nProd + " productos.", "success");
  } catch (e){ aviso("Error con Supabase: " + e.message + ". Prueba sql/arreglo_permisos.sql.", "danger"); }
}
function login(e){
  e.preventDefault();
  if ($("lUser").value.trim() === ADMIN_USER && $("lPass").value === ADMIN_PASS){
    sessionStorage.setItem("adminOk", "1"); entrar();
  } else $("msgLogin").textContent = "Usuario o contraseña incorrectos.";
}
function salir(){ sessionStorage.removeItem("adminOk"); location.reload(); }

async function cargarCategorias(){
  const { data, error } = await db.from("categorias").select("*").order("id");
  if (error) throw error;
  $("categoria").innerHTML = data.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("");
  return data.length;
}
async function listarCategorias(){
  const { data, error } = await db.from("categorias").select("id,nombre,productos(id)").order("id");
  if (error) throw error;
  $("tablaCategorias").innerHTML = data.map(c =>
    `<tr><td>${c.id}</td><td>${esc(c.nombre)}</td><td>${c.productos.length}</td></tr>`).join("");
}

async function listarProductos(){
  const { data, error } = await db.from("productos").select("*, categorias(nombre)").order("id");
  if (error) throw error;
  window.LISTA = data;
  $("tablaProductos").innerHTML = data.map(p => `<tr>
    <td>${p.imagen_url ? `<img src="${esc(p.imagen_url)}" width="48" height="48" class="rounded" style="object-fit:cover" alt="">` : "—"}</td>
    <td>${esc(p.nombre)}</td><td>${esc(p.categorias?.nombre)}</td><td>${soles(p.precio)}</td><td>${p.stock}</td>
    <td>${p.activo ? "Visible" : "Oculto"}</td>
    <td class="text-nowrap">
      <button class="btn btn-sm btn-outline-primary" onclick="editar(${p.id})">Editar</button>
      <button class="btn btn-sm btn-outline-secondary" onclick="alternar(${p.id},${!p.activo})">${p.activo ? "Ocultar" : "Mostrar"}</button>
      <button class="btn btn-sm btn-outline-danger" onclick="eliminar(${p.id})">Eliminar</button>
    </td></tr>`).join("");
}

async function guardarProducto(e){
  e.preventDefault();
  const f = e.target;
  if (!validarFormulario(f)) return;
  let imagen_url = imagenActual;
  const file = $("imagen").files[0];
  if (file){
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return aviso("La imagen debe ser JPG, PNG o WEBP.");
    if (file.size > 2 * 1024 * 1024) return aviso("La imagen no debe superar 2 MB.");
    const ext = file.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g, "");
    const ruta = `${Date.now()}.${ext}`;
    const up = await db.storage.from("productos").upload(ruta, file, { contentType: file.type });
    if (up.error) return aviso(up.error.message);
    imagen_url = db.storage.from("productos").getPublicUrl(ruta).data.publicUrl;
  }
  const fila = { nombre: $("nombre").value.trim(), categoria_id: +$("categoria").value,
    descripcion: $("descripcion").value.trim() || null, precio: +$("precio").value, stock: +$("stock").value,
    etiqueta: $("etiqueta").value || null, imagen_url };
  const { error } = editandoId
    ? await db.from("productos").update(fila).eq("id", editandoId)
    : await db.from("productos").insert(fila);
  if (error) return aviso(error.message);
  aviso(editandoId ? "Producto actualizado." : "Producto creado.", "success");
  limpiar(); listarProductos();
}
function editar(id){
  const p = window.LISTA.find(x => x.id === id); editandoId = id; imagenActual = p.imagen_url;
  $("nombre").value = p.nombre; $("categoria").value = p.categoria_id; $("descripcion").value = p.descripcion || "";
  $("precio").value = p.precio; $("stock").value = p.stock; $("etiqueta").value = p.etiqueta || "";
  $("tituloForm").textContent = "Editar producto"; window.scrollTo({ top: 0, behavior: "smooth" });
}
function limpiar(){
  $("formProducto").reset(); editandoId = null; imagenActual = null; $("tituloForm").textContent = "Nuevo producto";
  $("formProducto").querySelectorAll(".is-valid,.is-invalid").forEach(x => x.classList.remove("is-valid", "is-invalid"));
}
async function alternar(id, activo){ await db.from("productos").update({ activo }).eq("id", id); listarProductos(); }
async function eliminar(id){
  if (!confirm("¿Eliminar este producto?")) return;
  const { error } = await db.from("productos").delete().eq("id", id);
  error ? aviso("No se puede eliminar un producto que ya tiene ventas. Ocúltalo en su lugar.") : listarProductos();
}

async function listarPedidos(){
  const { data, error } = await db.from("pedidos")
    .select("id,numero_pedido,total,estado,creado_en,clientes(nombre,apellidos,email),metodo_pago,referencia_pago").order("id", { ascending: false });
  if (error) throw error;
  const estados = ["pendiente", "pagado", "enviado", "entregado", "cancelado"];
  $("tablaPedidos").innerHTML = data.map(p => `<tr>
    <td>${esc(p.numero_pedido)}</td><td>${new Date(p.creado_en).toLocaleDateString("es-PE")}</td>
    <td>${esc(p.clientes?.nombre)} ${esc(p.clientes?.apellidos)}<br><small>${esc(p.clientes?.email)}</small></td>
    <td>${soles(p.total)}</td><td>${esc(p.metodo_pago || "—")}${p.referencia_pago ? "<br><small>" + esc(p.referencia_pago) + "</small>" : ""}</td>
    <td><select class="form-select form-select-sm" onchange="cambiarEstado(${p.id}, this.value)">
      ${estados.map(s => `<option ${s === p.estado ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("");
}
async function cambiarEstado(id, estado){
  const { error } = await db.from("pedidos").update({ estado }).eq("id", id);
  error ? aviso(error.message) : aviso("Estado actualizado.", "success");
}

document.addEventListener("DOMContentLoaded", () => {
  if (!HAY_BD){ $("avisoBD").textContent = window.ERROR_BD ? "Error: " + window.ERROR_BD : "Configura js/config.js con los datos de Supabase."; return $("avisoBD").classList.remove("d-none"); }
  activarValidacion($("formProducto"));
  $("formLogin").addEventListener("submit", login);
  $("formProducto").addEventListener("submit", guardarProducto);
  sessionStorage.getItem("adminOk") ? entrar() : $("login").classList.remove("d-none");
});
