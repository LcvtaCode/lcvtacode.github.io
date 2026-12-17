// Convierte los argumentos de console.log en texto, parecido a como lo hace
// Node (D-021): así la salida en el navegador coincide con la `salida` que
// el verificador comprueba con `node`. Sin interfaz; lo usa js-worker.js.

// Un valor dentro de un arreglo u objeto: los textos van entre comillas simples.
function formatearAnidado(valor, vistos) {
  if (typeof valor === 'string') return `'${valor}'`;
  return formatearValor(valor, vistos);
}

function formatearValor(valor, vistos = new Set()) {
  if (valor === null) return 'null';
  if (valor === undefined) return 'undefined';
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'number') return Object.is(valor, -0) ? '-0' : String(valor);
  if (typeof valor === 'bigint') return `${valor}n`;
  if (typeof valor === 'function') return `[Function: ${valor.name || '(anónima)'}]`;
  if (typeof valor !== 'object') return String(valor);
  if (valor instanceof Error) return `${valor.name}: ${valor.message}`;

  // Referencias circulares (un objeto que se contiene a sí mismo).
  if (vistos.has(valor)) return '[Circular]';
  vistos.add(valor);
  try {
    if (Array.isArray(valor)) {
      if (valor.length === 0) return '[]';
      return `[ ${valor.map((v) => formatearAnidado(v, vistos)).join(', ')} ]`;
    }
    const claves = Object.keys(valor);
    if (claves.length === 0) return '{}';
    const partes = claves.map((clave) => {
      const nombre = /^[A-Za-z_$][\w$]*$/.test(clave) ? clave : `'${clave}'`;
      return `${nombre}: ${formatearAnidado(valor[clave], vistos)}`;
    });
    return `{ ${partes.join(', ')} }`;
  } finally {
    vistos.delete(valor);
  }
}

// Línea completa de un console.log(a, b, ...): los argumentos separados por espacios.
export function formatearArgumentos(argumentos) {
  return argumentos.map((valor) => formatearValor(valor)).join(' ');
}
