// Función de Vercel: lee el tipo de cambio oficial del Banco Central de Bolivia.
// Se guarda en caché 6 horas para no consultar al BCB en cada visita.
module.exports = async function handler(req, res) {
  try {
    const r = await fetch("https://www.bcb.gob.bo/bcb_tco_publico_ultima_cotizacion.php", {
      headers: { "User-Agent": "Mozilla/5.0 IkaePhones" },
    });
    const html = await r.text();
    // Busca algo como "Bs 12,58" o "12.58"
    const m = html.match(/Bs\.?\s*([0-9]{1,2}[.,][0-9]{1,4})/i);
    if (!m) throw new Error("No se encontró el valor");
    const valor = parseFloat(m[1].replace(",", "."));
    if (!(valor > 1 && valor < 100)) throw new Error("Valor fuera de rango");

    res.setHeader("Cache-Control", "s-maxage=21600, stale-while-revalidate=86400");
    res.status(200).json({ valor, fuente: "BCB", actualizado: new Date().toISOString() });
  } catch (e) {
    res.setHeader("Cache-Control", "s-maxage=600");
    res.status(200).json({ valor: null, error: String(e.message || e) });
  }
};
