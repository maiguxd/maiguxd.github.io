/* Datos compartidos por la comparación y las tres demos.
   Cambia los números AQUÍ y se actualizan en todas las páginas. */
window.TZ = (function () {
  // WhatsApp de Vitrina Barrio: botones «Cotizar este diseño».
  const VITRINA_WA = '573125660816';
  // WhatsApp de los botones «Lo quiero» de las demos. Va al de Vitrina Barrio porque la tienda es de ejemplo.
  const TIENDA_WA = '573125660816';

  const PRECIO = '$60.000'; // precio de ejemplo de los zapatos, no de la página web

  // Hasta 10 referencias. Para añadir una: foto 1200×675 en img/<id>.webp y, si hay, recorte en img/<id>-detalle.webp.
  // modelo: archivo de /zapateria/models/ (sin .glb.b64), o null si el par solo tiene foto.
  const REFS = [
    { id: 'runner-neon', nombre: 'Adidas Runner Neón', familia: 'runner', color: 'Neón', tono: '#CDEB2C', tallas: [36, 42], modelo: 'adidas-runner-neon', alt: 'Tenis Adidas amarillo neón con tres franjas negras, vista lateral' },
    { id: 'runner-azul', nombre: 'Adidas Runner Azul', familia: 'runner', color: 'Azul', tono: '#1D335C', tallas: [37, 43], modelo: 'adidas-runner-azul', alt: 'Tenis Adidas azul oscuro con franjas grises y suela blanca, vista lateral' },
    { id: 'air-negro', nombre: 'Nike Air Negro', familia: 'air', color: 'Negro', tono: '#1B1C1E', tallas: [36, 42], modelo: 'nike-air-negro', alt: 'Tenis Nike Air negro de caña baja, vista lateral' },
    { id: 'air-blanco', nombre: 'Nike Air Blanco', familia: 'air', color: 'Blanco', tono: '#F3F4F5', tallas: [35, 41], modelo: 'nike-air-blanco', alt: 'Tenis Nike Air blanco de caña baja, vista lateral' },
    { id: 'runner-blanco', nombre: 'Nike Runner Blanco Azul', familia: 'nike-runner', color: 'Blanco y azul', tono: '#F3F4F5', tallas: [37, 42], modelo: 'nike-runner-blanco-azul', alt: 'Tenis Nike blanco con detalles negros y azules, vista lateral' },
    // El modelo 3D del Pegasus no trae el logo ni las texturas del par real: se muestra solo con foto.
    { id: 'pegasus-negro', nombre: 'Nike Pegasus Negro', familia: 'pegasus', color: 'Negro', tono: '#1B1C1E', tallas: [38, 43], modelo: null, alt: 'Tenis Nike Pegasus negro con media suela blanca, vista lateral' }
  ].slice(0, 10);

  const wa = (n, t) => 'https://wa.me/' + n + '?text=' + encodeURIComponent(t);
  const tallas = r => Array.from({ length: r.tallas[1] - r.tallas[0] + 1 }, (_, i) => r.tallas[0] + i);
  const pedir = (r, talla) => wa(TIENDA_WA, 'Hola, me interesan los ' + r.nombre + ' de ' + PRECIO + (talla ? ' en talla ' + talla : '') + '. ¿Están disponibles?');

  document.querySelectorAll('[data-cotizar]').forEach(a => { a.href = wa(VITRINA_WA, 'Hola, quiero cotizar el diseño ' + a.dataset.cotizar); });

  /* ---------- 3D: se descarga solo cuando una página lo pide ---------- */
  let lib; const blobs = {};
  const hayWebGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };
  const cargarLib = () => lib = lib || new Promise((ok, mal) => {
    const s = document.createElement('script'); s.type = 'module'; s.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js';
    s.onerror = () => { lib = null; mal(new Error('librería')); }; s.onload = () => customElements.whenDefined('model-viewer').then(ok); document.head.append(s);
  });
  const cargarModelo = m => blobs[m] = blobs[m] || fetch('/zapateria/models/' + m + '.glb.b64').then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => {
    const b = atob(t.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return URL.createObjectURL(new Blob([u], { type: 'model/gltf-binary' }));
  }).catch(e => { delete blobs[m]; throw e; });

  /* Pone el modelo de `ref` dentro de `caja`. Resuelve cuando ya se ve; falla si no hay WebGL, red o tarda más de 25 s. */
  function visor(caja, ref, atributos) {
    if (!ref.modelo || !hayWebGL()) return Promise.reject(new Error('sin 3D'));
    const tope = new Promise((_, mal) => setTimeout(() => mal(new Error('tardó demasiado')), 25000));
    return Promise.race([tope, Promise.all([cargarLib(), cargarModelo(ref.modelo)]).then(([, url]) => new Promise((ok, mal) => {
      let mv = caja.querySelector('model-viewer');
      if (!mv) {
        mv = document.createElement('model-viewer');
        const base = { 'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none', 'shadow-intensity': '1', exposure: '1.05', 'environment-image': 'neutral', 'min-camera-orbit': 'auto 20deg auto', loading: 'eager' };
        Object.entries(Object.assign(base, atributos)).forEach(([k, v]) => mv.setAttribute(k, v));
        // La rueda del ratón mueve la página; con Ctrl (o el gesto del panel táctil) acerca el zapato.
        caja.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true });
      }
      mv.setAttribute('alt', 'Modelo 3D de ' + ref.nombre + '. Se puede girar y acercar.');
      const fin = f => e => { mv.removeEventListener('load', bien); mv.removeEventListener('error', malo); f(e); };
      const bien = fin(() => ok(mv)), malo = fin(() => mal(new Error('modelo')));
      if (mv.src === url && mv.loaded) return ok(mv);
      mv.addEventListener('load', bien); mv.addEventListener('error', malo);
      mv.src = url; if (!mv.isConnected) caja.append(mv);
    }))]);
  }

  return { REFS, PRECIO, tallas, pedir, visor, hayWebGL, quieto: matchMedia('(prefers-reduced-motion:reduce)').matches };
})();
