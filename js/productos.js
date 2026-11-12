// Simulación de la base de datos. Cuando exista la BD, este arreglo
// se reemplaza por un fetch() a la API y el resto del código no cambia.
const PRODUCTOS = [
  {id:1, nombre:"Casaca impermeable Cumbre", categoria:"Casacas",    precio:289, etiqueta:"Nuevo"},
  {id:2, nombre:"Casaca softshell Ruta",     categoria:"Casacas",    precio:219, etiqueta:""},
  {id:3, nombre:"Pantalón de trekking Paso", categoria:"Pantalones", precio:169, etiqueta:""},
  {id:4, nombre:"Pantalón de escalada Roca", categoria:"Pantalones", precio:179, etiqueta:"Más vendido"},
  {id:5, nombre:"Polera térmica Base",       categoria:"Térmica",    precio:99,  etiqueta:""},
  {id:6, nombre:"Polo con filtro UV Sol",    categoria:"Térmica",    precio:69,  etiqueta:""},
  {id:7, nombre:"Gorro de lana Nevado",      categoria:"Accesorios", precio:45,  etiqueta:""},
  {id:8, nombre:"Guantes de agarre Grip",    categoria:"Accesorios", precio:59,  etiqueta:"Nuevo"}
];
