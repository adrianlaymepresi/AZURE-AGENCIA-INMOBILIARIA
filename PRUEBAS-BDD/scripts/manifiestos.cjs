'use strict';
const fs = require('node:fs');

function guardarAtomico(ruta, datos) {
  const temporal = `${ruta}.${process.pid}.tmp`;
  fs.writeFileSync(temporal, JSON.stringify(datos, null, 2), { flush: true });
  for (const demora of [20, 50, 100, 200, 0]) {
    try {
      fs.renameSync(temporal, ruta);
      return;
    } catch (error) {
      // Windows puede retener brevemente el archivo. El manifiesto anterior sigue disponible.
      if (!demora || process.platform !== 'win32' || !['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, demora);
    }
  }
}

module.exports = { guardarAtomico };
