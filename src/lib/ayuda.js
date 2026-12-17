// Pide las pistas y la solución de un tema (/temas/<id>/ayuda.json, D-023).
// Una sola petición por tema, aunque la página tenga varios ejercicios.

const pedidos = new Map(); // url → promesa del JSON

export function pedirAyuda(url) {
  if (!pedidos.has(url)) {
    const pedido = fetch(url).then((respuesta) => {
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      return respuesta.json();
    });
    // Si falla (por ejemplo, sin conexión), se puede reintentar más tarde.
    pedido.catch(() => pedidos.delete(url));
    pedidos.set(url, pedido);
  }
  return pedidos.get(url);
}
