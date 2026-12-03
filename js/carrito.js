// ---------- Compra en 4 pasos: carrito → datos → pago (simulado) → pedido listo ----------
const $ = id => document.getElementById(id);
const itemsCarrito = () => getCarrito()
  .map(i => ({ ...i, p: TODOS.find(p => p.id === i.id) }))
  .filter(i => i.p && (i.p.stock === undefined || i.p.stock > 0));      // solo productos con stock
const totalCarrito = items => items.reduce((s, i) => s + i.p.precio * i.cant, 0);
const ok = async consulta => { const { data, error } = await consulta; if (error) throw error; return data; };

let metodo = null, referenciaPago = null;
const NOMBRE_METODO = { tarjeta: "Tarjeta", yape: "Yape", plin: "Plin", contraentrega: "Pago contraentrega" };

// ---------- Navegación entre pasos ----------
function irAPaso(n){
  for (let i = 1; i <= 4; i++){
    if (i < 4) $("paso" + i).classList.toggle("d-none", i !== n);
    document.querySelector(`#pasos li[data-p="${i}"]`).className = i === n ? "activo" : i < n ? "hecho" : "";
  }
  $("filaPrincipal").classList.toggle("d-none", n === 4);
  $("paso4").classList.toggle("d-none", n !== 4);
  mostrarMsg(null); window.scrollTo({ top: 0, behavior: "smooth" });
}
function mostrarMsg(tipo, texto){
  const m = $("msgFlujo");
  m.className = tipo ? "alert alert-" + tipo : ""; m.textContent = texto || "";
}

// ---------- Paso 1: carrito ----------
function pintarCarrito(){
  const items = itemsCarrito();
  $("flujo").classList.toggle("d-none", !items.length);
  $("carritoVacio").classList.toggle("d-none", items.length > 0);
  $("listaCarrito").innerHTML = items.map(i => `
    <li class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div><strong class="d-block">${esc(i.p.nombre)}</strong><small>${soles(i.p.precio)} c/u</small></div>
      <div class="d-flex align-items-center gap-2">
        <button type="button" class="btn btn-sm btn-outline-secondary" onclick="cambiarCant(${i.id},-1)" aria-label="Quitar uno">−</button>
        <span>${i.cant}</span>
        <button type="button" class="btn btn-sm btn-outline-secondary" onclick="cambiarCant(${i.id},1)" aria-label="Agregar uno">+</button>
      </div></li>`).join("");
  $("resumenItems").innerHTML = items.map(i =>
    `<li class="d-flex justify-content-between py-1"><span>${i.cant} × ${esc(i.p.nombre)}</span><span>${soles(i.p.precio * i.cant)}</span></li>`).join("");
  $("total").textContent = soles(totalCarrito(items));
}
function cambiarCant(id, d){
  const c = getCarrito(), it = c.find(x => x.id === id), p = TODOS.find(x => x.id === id);
  if (!it) return;
  it.cant += d;
  if (p && p.stock !== undefined && it.cant > p.stock) it.cant = p.stock;   // no más que el stock
  setCarrito(c.filter(x => x.cant > 0)); pintarCarrito();
}

// ---------- Paso 3: métodos de pago ----------
function mostrarPanel(){
  ["tarjeta", "qr", "contra"].forEach(p => $("panel-" + p).classList.add("d-none"));
  document.querySelectorAll(".metodo").forEach(m => m.classList.toggle("activo", m.dataset.m === metodo));
  referenciaPago = null;
  if (metodo === "tarjeta") $("panel-tarjeta").classList.remove("d-none");
  if (metodo === "contraentrega") $("panel-contra").classList.remove("d-none");
  if (metodo === "yape" || metodo === "plin"){ generarQR(); $("panel-qr").classList.remove("d-none"); }
}
// QR aleatorio: cada vez que se elige Yape o Plin se crea un código de operación nuevo
function generarQR(){
  const total = totalCarrito(itemsCarrito());
  const codigo = metodo.toUpperCase() + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
  referenciaPago = codigo;
  $("qrTexto").textContent = "Escanea con " + NOMBRE_METODO[metodo] + " y paga " + soles(total);
  $("qrCodigo").textContent = codigo;
  const cont = $("qrImg"); cont.innerHTML = "";
  if (typeof QRCode !== "undefined")
    new QRCode(cont, { text: "PATAGONIA|" + codigo + "|" + total.toFixed(2), width: 180, height: 180, colorDark: "#082D50", colorLight: "#ffffff" });
  else cont.textContent = "(No se pudo cargar el QR)";
}
const marcaTarjeta = n => /^4/.test(n) ? "Visa" : /^(5[1-5]|2[2-7])/.test(n) ? "Mastercard" : /^3[47]/.test(n) ? "American Express" : "Tarjeta";

// ---------- Paso 4: crear el pedido y descontar el stock ----------
function datosCliente(){
  const v = id => $(id).value.trim();
  return { nombre: v("nombre"), apellidos: v("apellidos"), dni: v("dni"), email: v("email"),
           telefono: v("telefono"), direccion: v("direccion"), ciudad: v("ciudad") };
}
async function confirmarPedido(){
  const items = itemsCarrito(), total = totalCarrito(items), cliente = datosCliente(), btn = $("sig3");
  const estado = metodo === "contraentrega" ? "pendiente" : "pagado";
  if (metodo === "tarjeta"){
    const n = $("tNumero").value.replace(/\s/g, "");
    referenciaPago = marcaTarjeta(n) + " " + $("tTipo").value + " ****" + n.slice(-4);   // nunca se guarda el número completo
  }
  btn.disabled = true; mostrarMsg("info", "Procesando tu pedido…");
  try {
    let numero = "DEMO" + String(Date.now()).slice(-6);
    if (HAY_BD){
      // 1. Revisar el stock actual (por si alguien compró mientras tanto)
      const actuales = await ok(db.from("productos").select("id,nombre,stock").in("id", items.map(i => i.id)));
      for (const i of items){
        const a = actuales.find(x => x.id === i.id);
        if (!a || a.stock < i.cant) throw new Error("Stock insuficiente de " + (a ? a.nombre : "un producto") + ". Disponible: " + (a ? a.stock : 0));
      }
      // 2. Cliente (si el DNI ya existe, se actualiza)
      const cli = await ok(db.from("clientes").upsert(cliente, { onConflict: "dni" }).select().single());
      // 3. Pedido (la base le asigna el número PAT000001...)
      const ped = await ok(db.from("pedidos").insert({ cliente_id: cli.id, total, estado,
        metodo_pago: metodo, referencia_pago: referenciaPago }).select("id,numero_pedido").single());
      numero = ped.numero_pedido;
      // 4. Detalle: una fila por producto
      await ok(db.from("detalle_pedido").insert(items.map(i => ({
        pedido_id: ped.id, producto_id: i.id, cantidad: i.cant, precio_unit: i.p.precio }))));
      // 5. Descontar el stock
      for (const i of items){
        const a = actuales.find(x => x.id === i.id);
        await ok(db.from("productos").update({ stock: a.stock - i.cant }).eq("id", i.id));
      }
    }
    pedidoListo(numero, total, estado, items, cliente);
    setCarrito([]);
  } catch (e){
    mostrarMsg("danger", e.message);
  } finally { btn.disabled = false; }
}
function pedidoListo(numero, total, estado, items, c){
  $("paso4").innerHTML = `<div class="text-center py-4" style="max-width:560px;margin:0 auto">
    <i class="bi bi-check-circle fs-1" style="color:var(--musgo)"></i>
    <h2 class="mt-2">¡Pedido listo!</h2>
    <p class="mb-1">Tu número de pedido es <strong>${esc(numero)}</strong></p>
    <p>${estado === "pagado" ? "Pago recibido (simulado) con " + esc(NOMBRE_METODO[metodo]) + "."
        : "Pagarás " + soles(total) + " en efectivo al recibir tu pedido."}</p>
    <ul class="list-unstyled text-start border rounded p-3 bg-white">
      ${items.map(i => `<li class="d-flex justify-content-between"><span>${i.cant} × ${esc(i.p.nombre)}</span><span>${soles(i.p.precio * i.cant)}</span></li>`).join("")}
      <li class="d-flex justify-content-between border-top mt-2 pt-2"><strong>Total</strong><strong>${soles(total)}</strong></li>
    </ul>
    <p class="small">Enviaremos tu pedido a: ${esc(c.direccion)}, ${esc(c.ciudad)}.</p>
    <a class="btn btn-terracota" href="catalogo.html">Seguir comprando</a></div>`;
  irAPaso(4);
}

// ---------- Botones ----------
document.addEventListener("DOMContentLoaded", async () => {
  TODOS = await cargarProductos();
  pintarCarrito(); irAPaso(1);
  activarValidacion($("formDatos")); activarValidacion($("formTarjeta"));
  $("formDatos").addEventListener("submit", e => e.preventDefault());

  $("sig1").onclick = () => itemsCarrito().length ? irAPaso(2) : mostrarMsg("warning", "Tu carrito está vacío.");
  $("atras2").onclick = () => irAPaso(1);
  $("sig2").onclick = () => { if (validarFormulario($("formDatos"))) irAPaso(3); else $("formDatos").querySelector(".is-invalid")?.focus(); };
  $("atras3").onclick = () => irAPaso(2);
  $("sig3").onclick = () => {
    if (!metodo) return mostrarMsg("warning", "Elige un método de pago.");
    if (metodo === "tarjeta" && !validarFormulario($("formTarjeta"))) return;
    confirmarPedido();
  };
  document.querySelectorAll('input[name="metodo"]').forEach(r => r.addEventListener("change", () => { metodo = r.value; mostrarPanel(); }));
});
