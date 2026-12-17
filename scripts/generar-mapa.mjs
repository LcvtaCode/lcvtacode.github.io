// Genera src/generated/mapa.json con scripts/generar_mapa.py (D-013, D-016).
// Se ejecuta solo antes de `npm run dev` y `npm run build`.
// Busca Python con los nombres de cada sistema: `python` (Windows y CI),
// `python3` (Mac y Linux) o `py` (lanzador de Windows).
import { spawnSync } from 'node:child_process';

const candidatos = ['python', 'python3', 'py'];

// El primero que responde a `--version` con un Python 3.
const python = candidatos.find((nombre) => {
  const prueba = spawnSync(nombre, ['--version'], { encoding: 'utf8' });
  return prueba.status === 0 && /Python 3\./.test(prueba.stdout + prueba.stderr);
});

if (!python) {
  console.error(
    'No encontré Python 3. El mapa se genera con Python: instalá Python 3.10+ ' +
      'y después `python -m pip install -r requirements.txt` (ver CONTRIBUIR.md).',
  );
  process.exit(1);
}

// La salida del script (errores del contenido incluidos) se ve tal cual.
const resultado = spawnSync(python, ['scripts/generar_mapa.py'], { stdio: 'inherit' });
if (resultado.status !== 0) {
  console.error(
    'No se pudo generar el mapa: corregí los errores de arriba y volvé a probar. ' +
      `Si dice "No module named 'yaml'", corré \`${python} -m pip install -r requirements.txt\`.`,
  );
  process.exit(resultado.status ?? 1);
}
