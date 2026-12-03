// ---------- Validaciones de formularios ----------
const LETRAS = "A-Za-zÁÉÍÓÚÜÑáéíóúüñ";

function luhn(n){            // algoritmo que valida números de tarjeta
  let s = 0, alt = false;
  for (let i = n.length - 1; i >= 0; i--){
    let d = +n[i]; if (alt){ d *= 2; if (d > 9) d -= 9; }
    s += d; alt = !alt;
  }
  return s % 10 === 0;
}
function venceOk(v){         // MM/AA y que no esté vencida
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(v); if (!m) return false;
  return new Date(2000 + +m[2], +m[1], 0, 23, 59) >= new Date();
}

// Cada regla se activa con data-val="nombreDeRegla" en el <input>
const REGLAS = {
  nombre:    {re:new RegExp(`^[${LETRAS}]{2,}(?:[ '-][${LETRAS}]+)*$`), max:40, msg:"Solo letras y espacios (mínimo 2)"},
  dni:       {re:/^\d{8}$/, msg:"Debe tener exactamente 8 dígitos"},
  telefono:  {re:/^9\d{8}$/, msg:"9 dígitos y empieza con 9"},
  email:     {re:/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, msg:"Correo no válido"},
  direccion: {re:new RegExp(`^[${LETRAS}0-9 .,#°/-]{5,80}$`), msg:"5 a 80 caracteres: letras, números y . , # -"},
  titulo:    {re:new RegExp(`^[${LETRAS}0-9 .,()/-]{3,80}$`), msg:"3 a 80 caracteres, sin símbolos especiales"},
  precio:    {re:/^\d{1,5}(\.\d{1,2})?$/, extra:v => parseFloat(v) > 0, msg:"Número mayor a 0, máximo 2 decimales"},
  stock:     {re:/^\d{1,5}$/, msg:"Número entero, 0 o más"},
  cvv:       {re:/^\d{3,4}$/, msg:"3 o 4 dígitos"},
  tarjeta:   {fn:v => { const n = v.replace(/\s/g, ""); return /^\d{13,19}$/.test(n) && luhn(n); }, msg:"Número de tarjeta no válido"},
  vence:     {fn:venceOk, msg:"Usa MM/AA con una fecha vigente"}
};

// Bloquea caracteres no permitidos mientras se escribe (data-solo="letras" o "numeros")
function filtrarEntrada(el){
  if (el.dataset.solo === "letras")  el.value = el.value.replace(new RegExp(`[^${LETRAS} '-]`, "g"), "");
  if (el.dataset.solo === "numeros") el.value = el.value.replace(/\D/g, "");
  if (el.dataset.solo === "tarjeta") el.value = el.value.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  if (el.dataset.solo === "vence"){ const d = el.value.replace(/\D/g, "").slice(0, 4); el.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; }
}

function validarCampo(el){
  const r = REGLAS[el.dataset.val]; if (!r) return true;
  const v = el.value.trim();
  const ok = v === "" ? !el.required
    : r.fn ? r.fn(v) : r.re.test(v) && (!r.max || v.length <= r.max) && (!r.extra || r.extra(v));
  el.classList.toggle("is-invalid", !ok);
  el.classList.toggle("is-valid", ok && v !== "");
  let fb = el.parentElement.querySelector(".invalid-feedback");
  if (!fb){ fb = document.createElement("div"); fb.className = "invalid-feedback"; el.insertAdjacentElement("afterend", fb); }
  fb.textContent = v === "" ? "Este campo es obligatorio" : r.msg;
  return ok;
}
function validarFormulario(form){
  let todo = true;
  form.querySelectorAll("[data-val]").forEach(el => { if (!validarCampo(el)) todo = false; });
  return todo;
}
function activarValidacion(form){
  form.setAttribute("novalidate", "");
  form.querySelectorAll("[data-val]").forEach(el => {
    el.addEventListener("input", () => {
      filtrarEntrada(el);
      if (el.classList.contains("is-invalid") || el.classList.contains("is-valid")) validarCampo(el);
    });
    el.addEventListener("blur", () => validarCampo(el));
  });
}
