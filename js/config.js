// Supabase: Project Settings > API
// La "publishable key" es pública por diseño (va en el navegador). La "secret key" NUNCA va aquí.
const SUPABASE_URL = "https://inzjdbohxzebgnzikdqv.supabase.co";
const SUPABASE_KEY = "sb_publishable_R4U2hGju46NmUowVfL18Tw_hRfn9ee6";

if (typeof supabase === "undefined") window.ERROR_BD = "no se cargó la librería de Supabase";
const HAY_BD = !SUPABASE_URL.includes("TU-PROYECTO") && typeof supabase !== "undefined";
const db = HAY_BD ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
