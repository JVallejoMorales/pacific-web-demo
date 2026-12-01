'use strict';

window.pacificSalesMap = (() => {
  const fields = [['seller', 'Vendedor'], ['city', 'Ciudad'], ['center', 'Centro de operación'],
    ['unit', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const exact = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 4});
  const dates = new Intl.DateTimeFormat('es-CO', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  const months = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const colors = ['#1c3459', '#497994', '#327472', '#b45c48', '#7777a0', '#628a58', '#a57343', '#758ea3'];
  const labels = [['Colombia', -73.3, 1.2], ['Venezuela', -66.5, 7.2], ['Panamá', -80, 8.75],
    ['Ecuador', -78.8, -1.5], ['Brasil', -67.6, -5.0], ['Mar Caribe', -74, 14.2],
    ['España', -2, 38.8], ['Portugal', -8.3, 39.4], ['Océano Atlántico', -42.5, 27.5]];
  const display = text => text || '(En blanco)';
  const value = amount => amount == null ? '—' : exact.format(Number(amount));
  const date = text => dates.format(new Date(text + 'T00:00:00Z'));
  const key = parts => JSON.stringify(parts);
  const fresh = () => new URLSearchParams({year: '2026', start: '1', end: '1', indicator: 'Ventas'});

  function color(customer) {
    let index = 0;
    for (const letter of customer) index = (31 * index + letter.codePointAt(0)) >>> 0;
    return colors[index % colors.length];
  }

  function sectors(customers) {
    const positive = customers.filter(client => Number(client.value) > 0)
      .sort((a, b) => Number(b.value) - Number(a.value));
    if (!positive.length) return '';
    const total = positive.reduce((sum, client) => sum + Number(client.value), 0);
    const shares = positive.slice(0, 7).map(client => [color(client.customer), Number(client.value)]);
    const leftover = positive.slice(7).reduce((sum, client) => sum + Number(client.value), 0);
    if (leftover) shares.push(['#aebfcb', leftover]);
    let start = 0;
    const stops = shares.map(([paint, amount]) => {
      const end = Math.min(100, start + 100 * amount / total);
      const sector = paint + ' ' + start + '% ' + end + '%';
      start = end;
      return sector;
    });
    return 'conic-gradient(' + stops.join(', ') + ')';
  }

  function create(source) {
    const {node, button, choices, accounts, panel, tableSetup, heading, item} = window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-city-map');
    const form = node('form', null, 'panel sales-inline-filters');
    form.setAttribute('aria-label', 'Filtros de Ventas Mapa');
    form.hidden = root.hidden = true;
    const context = node('p', null, 'general-context');
    const status = node('p', null, 'city-map-status');
    status.setAttribute('role', 'status');
    const crossing = node('div', null, 'client-state-focus city-map-selection');
    crossing.hidden = true;
    const panels = node('div', null, 'city-map-panels');
    panels.hidden = true;
    const matrixCard = panel('Ejecutado por ubicación', 'city-map-matrix-title');
    const matrix = tableSetup('Matriz de ventas por país, departamento y ciudad');
    const pathHeader = heading(matrix.head, 'País / departamento / ciudad');
    pathHeader.setAttribute('aria-sort', 'ascending');
    const measureHeader = heading(matrix.head, 'Ejecutado');
    const mapCard = panel('Ejecutado por ciudad y cliente', 'city-map-card-title');
    const toolbar = node('div', null, 'city-map-toolbar');
    const region = node('select');
    const legend = node('select');
    const regionLabel = node('label', 'Encuadre');
    const legendLabel = node('label', 'Cliente del mapa');
    regionLabel.append(region); legendLabel.append(legend);
    toolbar.append(regionLabel, legendLabel);
    const area = node('div', null, 'city-map-area');
    area.tabIndex = 0;
    area.setAttribute('role', 'region');
    area.setAttribute('aria-label', 'Mapa geográfico interactivo');
    const canvas = node('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const points = node('div', null, 'city-map-points');
    const mapError = node('p', null, 'city-map-chart-message');
    mapError.hidden = true;
    const zoom = node('div', null, 'city-map-zoom');
    const zoomIn = button('+', 'btn ghost'), zoomOut = button('−', 'btn ghost');
    const resetZoom = button('⟲', 'btn ghost');
    zoomIn.setAttribute('aria-label', 'Acercar mapa');
    zoomOut.setAttribute('aria-label', 'Alejar mapa');
    resetZoom.setAttribute('aria-label', 'Restablecer encuadre');
    zoom.append(zoomIn, zoomOut, resetZoom);
    area.append(canvas, points, mapError, zoom);
    const mapCaption = node('p', 'Cartografía de Natural Earth · Ubicaciones municipales de DANE y el Ayuntamiento de Madrid', 'city-map-credit');
    const detail = node('div', null, 'city-map-detail');
    detail.setAttribute('aria-label', 'Detalle del mapa');
    const geocode = node('p', null, 'city-map-note');
    matrixCard.append(matrix.scroll);
    mapCard.append(toolbar, area, mapCaption, geocode, detail);
    panels.append(matrixCard, mapCard);
    root.append(form, context, status, crossing, panels);

    let data, directory, request, background, backgroundRequest, focus = null, params = fresh();
    let activePlace, activeRegion, scale = 1, panX = 0, panY = 0, drag = null, picks = [];
    const collapsed = new Set();
    const menuSummaries = [];

    function selectOption(select, id, text) {
      const option = node('option', text);
      option.value = id;
      select.append(option);
      return option;
    }

    function filterMenu(title, content, checked) {
      const field = node('div', null, 'city-map-field');
      const caption = node('span', title);
      const menu = node('details', null, 'city-map-filter-menu');
      const summary = node('summary');
      const popup = node('div', null, 'city-map-filter-popup');
      const done = button('Listo', 'btn ghost city-map-filter-done');
      done.onclick = () => {
        menu.open = false;
        summary.focus();
      };
      popup.append(content, done);
      menu.append(summary, popup);
      field.append(caption, menu);
      const update = () => {
        const labels = checked();
        summary.textContent = labels.length ? (labels.length === 1 ? labels[0] : labels.length + ' seleccionados') : 'Todos';
        summary.setAttribute('aria-label', title + ': ' + summary.textContent);
      };
      menu.addEventListener('toggle', () => {
        if (menu.open) for (const other of form.querySelectorAll('.city-map-filter-menu[open]')) {
          if (other !== menu) other.open = false;
        }
        update();
      });
      content.addEventListener('change', update);
      menuSummaries.push(update);
      update();
      return field;
    }

    function addPicker(grid, name, title, entries, init) {
      const field = choices(name, title, entries);
      field.querySelector('legend').classList.add('sr-only');
      if (init) field.querySelector('input[value="' + init + '"]').defaultChecked = true;
      grid.append(filterMenu(title, field,
        () => [...field.querySelectorAll('input:checked')].map(input => display(input.value))));
    }

    function selectField(grid, name, label) {
      const wrapper = node('label', label, 'city-map-field');
      const select = node('select');
      select.name = name;
      wrapper.append(select);
      grid.append(wrapper);
      return select;
    }

    function prepareFilters() {
      const grid = node('div', null, 'city-map-fields');
      addPicker(grid, 'year', 'Año', data.options.year, '2026');
      for (const [name, label] of [['start', 'Período desde'], ['end', 'Período hasta']]) {
        const select = selectField(grid, name, label);
        for (let month = 0; month < 12; month++) {
          selectOption(select, String(month + 1), months.format(new Date(Date.UTC(2000, month, 1))));
        }
      }
      const mode = selectField(grid, 'indicator', 'Indicador');
      for (const indicator of ['Ventas', 'Cantidad']) selectOption(mode, indicator, indicator);
      for (const [name, title] of fields) {
        addPicker(grid, name, title, data.options[name]);
        if (name === 'city') {
          directory = accounts(data.directory);
          directory.field.querySelector('legend').classList.add('sr-only');
          grid.append(filterMenu('Tipo y cliente', directory.field,
            () => directory.values().map(parts => {
              const [type, client] = JSON.parse(parts);
              return display(client === null ? type : client);
            })));
        }
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        directory.reset();
        for (const search of form.querySelectorAll('input[type=search]')) search.oninput();
        for (const update of menuSummaries) update();
        closeMenus();
        load(fresh(), null);
      };
      actions.append(apply, clear);
      form.append(grid, actions);
      form.hidden = false;
    }

    function closeMenus() {
      for (const menu of form.querySelectorAll('.city-map-filter-menu[open]')) menu.open = false;
    }

    function labelFor(place) { return place.path.slice().reverse().map(display).join(' · '); }

    function choose(target, control) {
      const next = key(target) === key(focus) ? null : target;
      load(params, next, control?.dataset.mapAction);
    }

    function pathControl(label, path) {
      const action = button(display(label), 'text-btn city-map-row-name');
      const target = ['matrix', path];
      action.dataset.mapAction = key(target);
      action.setAttribute('aria-pressed', String(key(focus) === key(target)));
      action.onclick = () => choose(target, action);
      return action;
    }

    function drawMatrix() {
      matrix.body.replaceChildren();
      measureHeader.textContent = data.indicator === 'Ventas' ? 'Ejecutado · COP' : 'Cantidad neta';
      function walk(branch, depth) {
        const path = key(branch.path);
        const label = branch.path[depth];
        const holder = node('div', null, 'city-map-tree-label');
        if (branch.children.length) {
          const open = !collapsed.has(path);
          const toggle = button(open ? '−' : '+', 'city-map-expand');
          toggle.setAttribute('aria-expanded', String(open));
          toggle.setAttribute('aria-label', (open ? 'Contraer ' : 'Desplegar ') + display(label));
          toggle.dataset.mapAction = path;
          toggle.onclick = () => {
            if (open) collapsed.add(path);
            else collapsed.delete(path);
            drawMatrix();
            restoreFocus(path);
          };
          holder.append(toggle);
        }
        holder.append(pathControl(label, branch.path));
        const row = item(matrix.body, holder, [value(branch.value)], 'city-map-row');
        row.style.setProperty('--city-depth', depth);
        if (!collapsed.has(path)) for (const child of branch.children) walk(child, depth + 1);
      }
      for (const child of data.matrix.children) walk(child, 0);
      matrix.foot.replaceChildren();
      item(matrix.foot, 'Total', [value(data.matrix.value)], 'city-map-total');
    }

    function selectRegion() {
      const old = activeRegion;
      const countries = [...new Set(data.map.places.filter(place => place.coordinates).map(place => place.path[0]))];
      region.replaceChildren();
      selectOption(region, 'all', 'Todas las ubicaciones');
      for (const country of countries) selectOption(region, country, country);
      if (old === 'all' || countries.includes(old)) activeRegion = old;
      else activeRegion = countries[0] || 'all';
      if (activeRegion !== old) resetView();
      region.value = activeRegion;
      region.disabled = countries.length <= 1;
    }

    function shownPlaces() {
      return data.map.places.filter(place => place.coordinates && (activeRegion === 'all' || place.path[0] === activeRegion));
    }

    function outline(width, height) {
      const places = shownPlaces();
      const lons = places.map(place => place.coordinates[0]);
      const lats = places.map(place => place.coordinates[1]);
      if (activeRegion === 'Colombia' && places.length > 1) {
        lons.push(-82.5, -66.7); lats.push(-4.6, 14.5);
      }
      if (activeRegion === 'España') {
        lons.push(-9.4, 4.3); lats.push(35.7, 44.1);
      }
      const lowX = Math.min(...lons), highX = Math.max(...lons);
      const lowY = Math.min(...lats), highY = Math.max(...lats);
      const centerX = (lowX + highX) / 2, centerY = (lowY + highY) / 2;
      const cosine = Math.cos(centerY * Math.PI / 180);
      const unit = scale * Math.min((width - 72) / (Math.max(1.4, highX - lowX) * cosine),
        (height - 68) / Math.max(1.4, highY - lowY));
      return (lon, lat) => [width / 2 + panX + (lon - centerX) * unit * cosine,
        height / 2 + panY - (lat - centerY) * unit];
    }

    function renderCanvas() {
      if (!data || root.hidden) return;
      const width = area.clientWidth, height = area.clientHeight;
      if (width < 90 || height < 90) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * ratio; canvas.height = height * ratio;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(ratio, ratio);
      ctx.fillStyle = '#e7f1f5';
      ctx.fillRect(0, 0, width, height);
      if (!picks.length) return;
      const project = outline(width, height);
      if (background) {
        for (const [country, bounds, rings] of background.paths) {
          const [left, bottom] = project(bounds[0], bounds[1]);
          const [right, top] = project(bounds[2], bounds[3]);
          if (right < 0 || bottom < 0 || left > width || top > height) continue;
          ctx.beginPath();
          for (const ring of rings) {
            const [x, y] = project(...ring[0]);
            ctx.moveTo(x, y);
            for (let i = 1; i < ring.length; i++) ctx.lineTo(...project(...ring[i]));
            ctx.closePath();
          }
          ctx.fillStyle = ['COL', 'ESP'].includes(country) ? '#f8f8ed' : '#edf0e7';
          ctx.strokeStyle = '#b9c9ca';
          ctx.lineWidth = .85;
          ctx.fill('evenodd');
          ctx.stroke();
        }
        ctx.font = '11px Roboto, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#476473';
        for (const [name, lon, lat] of labels) ctx.fillText(name, ...project(lon, lat));
      }
      for (const [place, point] of picks) {
        const [x, y] = project(...place.coordinates);
        point.style.left = x + 'px';
        point.style.top = y + 'px';
        point.hidden = x < 0 || y < 0 || x > width || y > height;
      }
    }

    function resetView() { scale = 1; panX = panY = 0; }

    function changeZoom(by) {
      const next = Math.max(.7, Math.min(16, scale * by));
      panX *= next / scale;
      panY *= next / scale;
      scale = next;
      renderCanvas();
    }

    function choosePlace(place, control) {
      activePlace = place.id;
      choose(['map', place.id], control);
    }

    function drawPoints() {
      points.replaceChildren();
      const visible = shownPlaces();
      const max = Math.max(...visible.map(place => Math.abs(Number(place.value))), 1);
      picks = visible.slice().sort((a, b) => Math.abs(Number(b.value)) - Math.abs(Number(a.value))).map(place => {
        const mark = button('', 'city-map-point');
        mark.dataset.mapAction = key(['map', place.id]);
        const label = labelFor(place) + ': ' + value(place.value) + (data.indicator === 'Ventas' ? ' COP' : '');
        mark.title = label;
        mark.setAttribute('aria-label', label);
        mark.setAttribute('aria-pressed', String(key(focus) === key(['map', place.id])));
        mark.style.setProperty('--point-size', (16 + 32 * Math.sqrt(Math.abs(Number(place.value)) / max)) + 'px');
        mark.style.backgroundImage = sectors(place.customers);
        if (Number(place.value) < 0) mark.classList.add('city-map-reversal');
        if (focus?.[0] === 'legend' && !place.customers.some(client => client.customer === focus[1])) {
          mark.classList.add('city-map-muted');
        }
        mark.onclick = () => choosePlace(place, mark);
        mark.onfocus = () => showPlace(place);
        mark.onmouseenter = () => showPlace(place);
        points.append(mark);
        return [place, mark];
      });
      const message = visible.length ? '' : 'No hay ubicaciones cartográficas en esta selección.';
      mapError.hidden = !message && Boolean(background);
      mapError.textContent = message || 'No se pudo cargar la cartografía. Consulta los importes en la matriz.';
      zoom.hidden = !visible.length;
      if (!data.map.places.some(place => place.id === activePlace)) activePlace = null;
      const preferred = visible.find(place => place.id === activePlace) ||
        visible.slice().sort((a, b) => Math.abs(Number(b.value)) - Math.abs(Number(a.value)))[0];
      showPlace(preferred);
      renderCanvas();
    }

    function showPlace(place) {
      detail.replaceChildren();
      if (!place) { detail.hidden = true; return; }
      detail.hidden = false;
      const placeTitle = node('div', null, 'city-map-detail-title');
      const label = node('div', null, 'city-map-detail-location');
      label.append(node('strong', display(place.path[2])),
        node('span', [display(place.path[1]), display(place.path[0])].join(' · ')));
      const metric = node('strong', value(place.value) + (data.indicator === 'Ventas' ? ' COP' : ''));
      placeTitle.append(label, metric);
      const list = node('div', null, 'city-map-client-list');
      list.tabIndex = 0;
      list.setAttribute('role', 'region');
      list.setAttribute('aria-label', 'Ejecutado por cliente para ' + display(place.path[2]));
      const ordered = place.customers.slice().sort((a, b) => Number(b.value) - Number(a.value));
      for (const client of ordered) {
        const pick = ['legend', client.customer];
        const entry = button('', 'city-map-client');
        entry.dataset.mapAction = key(pick);
        entry.setAttribute('aria-pressed', String(key(focus) === key(pick)));
        const dot = node('span', null, 'city-map-client-dot');
        dot.style.backgroundColor = color(client.customer);
        dot.setAttribute('aria-hidden', 'true');
        entry.append(dot, node('span', display(client.customer)), node('strong', value(client.value)));
        entry.onclick = () => {
          activePlace = place.id;
          choose(pick, entry);
        };
        list.append(entry);
      }
      detail.append(placeTitle, list);
    }

    function drawChart() {
      selectRegion();
      legend.replaceChildren();
      selectOption(legend, '', 'Todos');
      for (const client of data.map.legend) selectOption(legend, key(client.customer), display(client.customer));
      legend.value = focus?.[0] === 'legend' ? key(focus[1]) : '';
      legend.disabled = !data.map.legend.length;
      geocode.replaceChildren();
      for (const place of data.map.places.filter(place => !place.coordinates)) {
        const summary = button('Sin ubicación · ' + value(place.value) + (data.indicator === 'Ventas' ? ' COP' : ''), 'text-btn');
        summary.dataset.mapAction = key(['map', place.id]);
        summary.onclick = () => choosePlace(place, summary);
        geocode.append(summary);
      }
      drawPoints();
      const unmapped = data.map.places.find(place => !place.coordinates && place.id === activePlace);
      if (unmapped) showPlace(unmapped);
    }

    function renderReport() {
      const selection = data.first ? date(data.first) + ' al ' + date(data.last) : 'Sin movimientos para los filtros aplicados';
      context.textContent = (data.indicator === 'Ventas' ? 'Importes en COP · ' : 'Cantidad neta (suma de unidades del informe) · ') +
        selection + (data.contains_retained_november ? ' · Noviembre hasta el 14/11/2026' : '');
      panels.hidden = false;
      crossing.hidden = !focus;
      crossing.replaceChildren();
      if (focus) {
        const [origin, pick] = focus;
        const label = origin === 'matrix' ? pick.map(display).join(' · ') : origin === 'map'
          ? labelFor(data.map.places.find(place => place.id === pick)) : display(pick);
        crossing.append(node('span', label));
        const clear = button('Quitar selección', 'text-btn');
        clear.onclick = () => load(params, null);
        crossing.append(clear);
      }
      drawMatrix();
      drawChart();
    }

    function restoreFocus(action) {
      if (!action) return;
      const element = [...root.querySelectorAll('[data-map-action]')].find(control => control.dataset.mapAction === action);
      element?.focus({preventScroll: true});
    }

    async function load(selection, nextFocus, restore) {
      request?.abort();
      const current = new AbortController();
      request = current;
      const url = new URLSearchParams(selection);
      if (nextFocus) url.set('focus', key(nextFocus));
      status.textContent = 'Cargando ventas por ubicación…';
      root.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch('/api/v1/sales/city-map?' + url, {signal: current.signal});
        if (!response.ok) throw new Error('Respuesta del mapa');
        const result = await response.json();
        if (result.instance_id !== source.comparatives_instance_id) throw new Error('Origen del mapa');
        if (current.signal.aborted) return;
        if (focus?.[0] === 'matrix' || nextFocus?.[0] === 'matrix') resetView();
        data = result;
        params = selection;
        focus = nextFocus;
        if (!nextFocus) activePlace = null;
        if (!directory) prepareFilters();
        renderReport();
        restoreFocus(restore);
        status.textContent = '';
      } catch (failure) {
        if (current.signal.aborted) return;
        context.textContent = '';
        crossing.hidden = panels.hidden = true;
        status.textContent = 'No se pudieron cargar las ventas por ubicación. Vuelve a aplicar los filtros.';
      } finally {
        if (request === current) {
          request = null;
          root.removeAttribute('aria-busy');
        }
      }
    }

    form.onsubmit = event => {
      event.preventDefault();
      const submitted = new FormData(form);
      const selection = new URLSearchParams();
      for (const [name, entry] of submitted) {
        if (name !== 'party-group' && name !== 'party-name') selection.append(name, entry);
      }
      if (Number(selection.get('start')) > Number(selection.get('end'))) {
        status.textContent = 'El período inicial debe ser anterior o igual al final.';
        form.elements.start.focus();
        return;
      }
      if (!selection.has('year')) selection.set('year', 'all');
      for (const party of directory.values()) selection.append('party', party);
      closeMenus();
      load(selection, null);
    };
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && event.target.closest('.city-map-filter-menu[open]')) {
        const menu = event.target.closest('.city-map-filter-menu');
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    form.addEventListener('focusout', event => {
      const parent = event.target.closest('.city-map-filter-menu[open]');
      if (parent && event.relatedTarget && !parent.contains(event.relatedTarget)) parent.open = false;
    });
    document.addEventListener('pointerdown', event => {
      if (!root.hidden && !event.target.closest('.city-map-filter-menu')) closeMenus();
    });
    region.onchange = () => { activeRegion = region.value; resetView(); drawPoints(); };
    legend.onchange = () => load(params, legend.value ? ['legend', JSON.parse(legend.value)] : null);
    zoomIn.onclick = () => changeZoom(1.55);
    zoomOut.onclick = () => changeZoom(1 / 1.55);
    resetZoom.onclick = () => { resetView(); renderCanvas(); };
    area.onkeydown = event => {
      const movement = {ArrowLeft: [48, 0], ArrowRight: [-48, 0], ArrowUp: [0, 48], ArrowDown: [0, -48]}[event.key];
      if (!movement || event.target !== area) return;
      event.preventDefault();
      panX += movement[0]; panY += movement[1];
      renderCanvas();
    };
    area.onpointerdown = event => {
      if (event.button !== 0 || event.target.closest('button') || event.pointerType === 'touch') return;
      drag = {x: event.clientX - panX, y: event.clientY - panY};
      area.setPointerCapture(event.pointerId);
    };
    area.onpointermove = event => {
      if (!drag) return;
      panX = event.clientX - drag.x; panY = event.clientY - drag.y;
      renderCanvas();
    };
    area.onpointerup = area.onlostpointercapture = () => { drag = null; };
    new ResizeObserver(renderCanvas).observe(area);

    return {root, show(on) {
      root.hidden = !on;
      if (!on) return;
      if (!backgroundRequest) {
        backgroundRequest = fetch('/pacific-web-demo/static/sales-map-basemap.json').then(response => {
          if (!response.ok) throw new Error('Cartografía');
          return response.json();
        }).then(result => {
          background = result;
        }).catch(() => {
          backgroundRequest = null;
        }).finally(() => { if (data) drawPoints(); });
      }
      if (!data && !request) load(params, null);
      else renderCanvas();
    }};
  }

  return {create};
})();
