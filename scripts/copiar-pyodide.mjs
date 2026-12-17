// Copia los archivos de Pyodide desde node_modules a public/pyodide/
// para que el sitio los sirva él mismo (sin depender de un CDN).
// Se ejecuta solo antes de `npm run dev` y `npm run build`.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const origen = join('node_modules', 'pyodide');
const destino = join('public', 'pyodide');

// Solo lo necesario para correr Python con la biblioteca estándar.
const archivos = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
];

const version = JSON.parse(readFileSync(join(origen, 'package.json'), 'utf8')).version;
const marca = join(destino, 'VERSION');

// Si ya está copiada la misma versión, no hace nada.
if (existsSync(marca) && readFileSync(marca, 'utf8') === version) {
  console.log(`Pyodide ${version} ya está en public/pyodide/`);
} else {
  mkdirSync(destino, { recursive: true });
  for (const archivo of archivos) {
    cpSync(join(origen, archivo), join(destino, archivo));
  }
  writeFileSync(marca, version);
  console.log(`Pyodide ${version} copiado a public/pyodide/`);
}
