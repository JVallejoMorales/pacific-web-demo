(() => {
  'use strict';

  const site = new URL('../', document.currentScript.src);
  const request = window.fetch.bind(window);
  const providers = new Map();

  function url(path) {
    return new URL(path.replace(/^\/+/, ''), site);
  }

  function error(status, code, message) {
    return Response.json({error: {code, message}}, {status});
  }

  window.pacificDemo = Object.freeze({
    url,
    register(module, read) {
      if (providers.has(module)) throw new Error('Proveedor duplicado: ' + module);
      providers.set(module, read);
    }
  });

  window.fetch = async (input, init) => {
    const href = new URL(input instanceof Request ? input.url : input, location.href);
    if (href.origin !== site.origin) {
      throw new TypeError('La demostración usa los archivos de este sitio.');
    }

    const path = href.pathname.startsWith(site.pathname)
      ? '/' + href.pathname.slice(site.pathname.length)
      : href.pathname;
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    if (path.startsWith('/api/')) {
      if (method !== 'GET') return error(405, 'SOLO_LECTURA', 'La demostración es de solo lectura.');
      const signal = init?.signal || (input instanceof Request ? input.signal : undefined);
      signal?.throwIfAborted();
      for (const read of providers.values()) {
        const payload = await read(path, href.searchParams);
        signal?.throwIfAborted();
        if (payload !== undefined) return payload instanceof Response ? payload : Response.json(payload);
      }
      return error(404, 'SIN_EJEMPLO', 'Esta consulta aún no tiene datos de demostración.');
    }
    if (path === '/_local/ventas' || path === '/_local/ventas/') {
      return request(url('/_local/ventas/'), init);
    }
    if (path.startsWith('/_local/')) {
      return error(404, 'RUTA_NO_DISPONIBLE', 'Esta ruta pertenece al portal interno.');
    }
    return request(href.pathname.startsWith(site.pathname) ? input : url(path + href.search + href.hash), init);
  };
})();

