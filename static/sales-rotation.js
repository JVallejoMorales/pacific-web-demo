'use strict';

window.pacificSalesRotation = (() => {
  const format = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const dates = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const collator = new Intl.Collator('es-CO', {numeric: true, sensitivity: 'base'});
  const date = iso => dates.format(new Date(iso));
  const text = value => value === '' ? '(En blanco)' : value;
  const quantity = value => value == null ? '—' : format.format(value);
  const fields = [['year', 'Año'], ['family', 'Familia'], ['center', 'Centro de operación'],
    ['unit', 'Unidad de negocio'], ['warehouse', 'Almacén'], ['product', 'Producto']];
  const financeFields = [['product', 'Producto'], ['family', 'Familia'], ['client', 'Cliente'],
    ['center', 'Centro de operación'], ['unit', 'Unidad de negocio'],
    ['warehouse', 'Almacén de venta'], ['stock_warehouse', 'Bodega de inventario']];
  const managementFields = [['year', 'Año'], ['product', 'Producto'], ['family', 'Familia'], ['client', 'Cliente'],
    ['center', 'Centro de operación'], ['unit', 'Unidad de negocio'], ['warehouse', 'Almacén']];
  const measures = [['year', 'Ventas últimos 12 meses'], ['semester', 'Ventas últimos 6 meses'],
    ['average', 'Promedio mensual'], ['available', 'Disponible'], ['minimum', 'Stock mín. (75 %)'],
    ['maximum', 'Stock máx. (2 meses)'], ['coverage', 'Cobertura (meses)']];
  const levels = ['Bajo el mínimo', 'Entre mínimo y máximo', 'Sobre el máximo'];
  const pageSize = 24;

  function create(source, variant = 'ventas') {
    const {node, button, group, choices, accounts, panel, tableSetup, heading, item} =
      window.pacificSalesClientStatus.components;
    const finance = variant === 'finance';
    const budget = variant === 'budget';
    const management = variant === 'management' || budget;
    const openUnits = finance || management;
    const named = name => (variant === 'ventas' ? '' : variant + '-') + 'rotation-' + name;
    const root = node('section', null, 'sales-rotation');
    root.dataset.rotation = variant;
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    form.setAttribute('aria-label', 'Filtros de Rotación de inventario');
    const meta = node('p', null, 'general-context');
    const notice = node('p', null, 'rotation-notice');
    notice.setAttribute('role', 'status');
    const selected = node('div', null, 'client-state-focus');
    const grid = node('div', null, 'rotation-panels');
    grid.hidden = true;
    const stockCard = panel('Stock por producto y bodega', named('stock'));
    const rotationCard = panel('Rotación y cobertura por producto', named('coverage'));
    const chartCard = panel('Cantidad por cliente', named('chart'));
    const stock = tableSetup('Existencias por unidad y bodega');
    const rotation = tableSetup('Tabla de rotación y cobertura');
    const bars = node('div', null, 'rotation-bars');
    bars.setAttribute('role', 'region');
    bars.setAttribute('aria-label', 'Gráfico de cantidad por cliente');
    bars.tabIndex = 0;
    const legend = node('ul', null, 'rotation-legend');
    for (const [level, label] of levels.entries()) {
      const entry = node('li', label);
      entry.dataset.level = String(level);
      legend.append(entry);
    }
    grid.append(stockCard, rotationCard, chartCard);
    root.append(form, meta, notice, selected, grid);

    let data, request, directory, calendar, refreshCalendar;
    const defaults = () => new URLSearchParams(finance ? {date: '2026'} : budget ? {year: '2026'} : '');
    let params = defaults(), focus = null;
    const defaultOrder = finance ? 1 : -1;
    let orderedBy = 'coverage', order = defaultOrder;
    const expanded = new Set();
    const rotationHeads = [];

    function pager(entity, redraw) {
      let page = 0;
      const nav = node('div', null, 'client-state-pagination');
      const prev = button('Anterior', 'btn ghost');
      const next = button('Siguiente', 'btn ghost');
      const count = node('span');
      count.setAttribute('aria-live', 'polite');
      nav.append(prev, count, next);
      prev.onclick = () => { page -= 1; redraw(); };
      next.onclick = () => { page += 1; redraw(); };
      return {nav, reset() { page = 0; }, rows(values) {
        page = Math.min(page, Math.max(0, Math.ceil(values.length / pageSize) - 1));
        const offset = page * pageSize;
        const slice = values.slice(offset, offset + pageSize);
        prev.disabled = page === 0;
        next.disabled = offset + slice.length >= values.length;
        count.textContent = slice.length ? `${offset + 1}–${offset + slice.length} de ${values.length} ${entity}` : '0 ' + entity;
        return slice;
      }};
    }

    const stockPages = pager('productos', drawStock);
    const rotationPages = pager('productos', drawRotation);
    const chartPages = pager('clientes', drawChart);
    stockCard.append(stock.scroll, stockPages.nav);
    rotationCard.append(legend, rotation.scroll, rotationPages.nav);
    chartCard.append(bars, chartPages.nav);

    function filterRange() {
      const range = group('Períodos');
      for (const [key, label, value] of [['start', 'Mes desde', '1'], ['end', 'Mes hasta', '12']]) {
        const wrapper = node('label', label, 'rotation-month');
        const input = node('input');
        input.type = 'number';
        input.name = key;
        input.min = '1';
        input.max = '12';
        input.defaultValue = value;
        input.required = true;
        wrapper.append(input);
        range.append(wrapper);
      }
      return range;
    }

    function calendarFilter() {
      calendar = window.pacificFinanceQuantity.calendarPicker(node, group, data.calendar);
      const label = 'Año, mes y día';
      const wrap = node('div', null, 'finance-filter');
      const menu = node('details', null, 'finance-filter-menu');
      const summary = node('summary');
      const popup = node('div', null, 'finance-filter-popup');
      calendar.field.querySelector('legend').classList.add('finance-visually-hidden');
      const done = button('Listo', 'btn ghost');
      done.onclick = () => { menu.open = false; summary.focus(); };
      popup.append(calendar.field, done);
      menu.append(summary, popup);
      wrap.append(node('span', label), menu);
      refreshCalendar = () => {
        summary.textContent = calendar.summary();
        summary.setAttribute('aria-label', label + ': ' + summary.textContent);
      };
      popup.addEventListener('change', refreshCalendar);
      refreshCalendar();
      return wrap;
    }

    function showControls() {
      const filters = node('div', null, 'rotation-filters');
      if (finance) filters.append(calendarFilter());
      else if (!management) directory = accounts(data.directory, 'Tipo y cliente');
      const activeFields = finance ? financeFields : management ? managementFields : fields;
      for (const [key, label] of activeFields) {
        const field = choices(key, label, data.options[key]);
        if (budget && key === 'year') {
          for (const input of field.querySelectorAll('input[type="checkbox"]')) {
            input.defaultChecked = params.getAll(key).includes(input.value);
          }
        }
        if (management && key === 'client') {
          const list = field.querySelector('.client-state-options');
          const search = node('input');
          search.type = 'search';
          search.placeholder = 'Buscar cliente';
          search.setAttribute('aria-label', search.placeholder);
          search.oninput = () => {
            const term = search.value.trim().toLocaleLowerCase('es-CO');
            for (const entry of list.children) entry.hidden = !entry.textContent.toLocaleLowerCase('es-CO').includes(term);
          };
          field.insertBefore(search, list);
        }
        filters.append(field);
        if (key === (management ? 'product' : 'year')) filters.append(filterRange());
        if (directory && key === 'family') filters.append(directory.field);
      }
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        form.querySelectorAll('input[type=search]').forEach(input => input.oninput());
        if (finance) {
          calendar.reset();
          refreshCalendar();
        } else directory?.reset();
        load(defaults(), null);
      };
      actions.append(apply, clear);
      form.append(filters, actions);
      form.hidden = false;
    }

    function pressed(pick) {
      return focus && pick.every((value, i) => value === focus[i]);
    }

    function choose(label, pick, description) {
      const control = button(label, 'text-btn');
      if (description) control.setAttribute('aria-label', description);
      control.setAttribute('aria-pressed', String(Boolean(pressed(pick))));
      control.onclick = () => load(params, pressed(pick) ? null : pick);
      return control;
    }

    function drawStock() {
      const {warehouses, products, totals, total} = data.matrix;
      stock.head.replaceChildren();
      stock.body.replaceChildren();
      stock.foot.replaceChildren();
      ['Producto', 'UM', ...warehouses, 'Total'].forEach(label => heading(stock.head, label));
      const stockCells = (name, uom, amounts) => warehouses.map(warehouse =>
        amounts[warehouse] == null ? '—' : choose(quantity(amounts[warehouse]), ['matrix', name, uom, warehouse],
          `${name} · Bodega ${warehouse} · ${quantity(amounts[warehouse])}`));
      for (const product of stockPages.rows(products)) {
        const singleUnit = product.units.length === 1 ? product.units[0].unit : null;
        const label = node('span', null, 'rotation-product');
        const showUnits = openUnits ? !expanded.has(product.name) : expanded.has(product.name);
        if (singleUnit === null) {
          const open = showUnits;
          const toggle = button(open ? '−' : '+', 'text-btn rotation-expand');
          toggle.setAttribute('aria-label', 'Unidades de ' + product.name);
          toggle.setAttribute('aria-expanded', String(open));
          toggle.onclick = () => {
            if (expanded.has(product.name)) expanded.delete(product.name);
            else expanded.add(product.name);
            drawStock();
          };
          label.append(toggle);
        }
        label.append(choose(text(product.name), ['matrix', product.name, null, null]));
        if (openUnits && singleUnit === null && showUnits) {
          for (const [index, row] of product.units.entries()) {
            item(stock.body, index ? '' : label, [row.unit, ...stockCells(product.name, row.unit, row.warehouses),
              quantity(row.total)], index ? 'rotation-child' : '');
          }
          continue;
        }
        item(stock.body, label, [singleUnit ?? '—', ...stockCells(product.name, singleUnit, product.warehouses),
          quantity(product.total)], '');
        if (!openUnits && showUnits) {
          for (const row of product.units) {
            item(stock.body, choose(row.unit, ['matrix', product.name, row.unit, null], product.name + ' · ' + row.unit),
              [row.unit, ...stockCells(product.name, row.unit, row.warehouses), quantity(row.total)], 'rotation-child');
          }
        }
      }
      item(stock.foot, 'Total', ['', ...warehouses.map(key => quantity(totals[key])), quantity(total)], 'general-total');
      empty(stock, products.length, 'Sin existencias para esta selección.');
    }

    function sortHeader(key, label) {
      const th = heading(rotation.head, null);
      const action = button(label, 'text-btn');
      action.onclick = () => {
        order = orderedBy === key ? -order : key === 'name' ? 1 : -1;
        orderedBy = key;
        rotationPages.reset();
        drawRotation();
      };
      th.append(action);
      rotationHeads.push([key, th]);
    }
    sortHeader('name', 'Producto');
    measures.forEach(([key, label]) => sortHeader(key, label));

    function compareRows(a, b) {
      if (orderedBy === 'name') return order * collator.compare(a.name, b.name);
      const empty = finance && orderedBy === 'coverage' ? 0 : -Infinity;
      const value = row => row[orderedBy] === 'Sin ventas' ? Infinity : Number(row[orderedBy] ?? empty);
      return order * (value(a) - value(b)) || collator.compare(a.name, b.name);
    }

    function drawRotation() {
      const rows = [...data.table];
      if (orderedBy !== 'coverage' || order !== defaultOrder) rows.sort(compareRows);
      rotation.body.replaceChildren();
      rotation.foot.replaceChildren();
      for (const [key, th] of rotationHeads) {
        if (key === orderedBy) th.setAttribute('aria-sort', order === -1 ? 'descending' : 'ascending');
        else th.removeAttribute('aria-sort');
        if (key === 'year' || key === 'semester') th.title = data[key + '_window'].map(date).join(' al ');
      }
      function cells(row) {
        return measures.map(([key]) => row[key] === 'Sin ventas' ? row[key] : quantity(row[key]));
      }
      for (const row of rotationPages.rows(rows)) {
        const pick = ['table', row.name, null, null];
        const record = item(rotation.body, choose(text(row.name), pick), cells(row), pressed(pick) ? 'is-current' : '');
        if (finance || row.available !== null) {
          record.cells[4].dataset.level = String(row.level);
          record.cells[4].title = levels[row.level];
          if (finance) {
            record.cells[7].dataset.level = String(row.level);
            record.cells[7].title = levels[row.level];
          }
        }
        if (row.coverage === 'Sin ventas') record.cells[7].classList.add('rotation-no-sales');
      }
      item(rotation.foot, 'Total', cells(data.totals), 'general-total');
      empty(rotation, rows.length, 'Sin datos de rotación para esta selección.');
    }

    function empty(table, count, label) {
      if (count) return;
      const cell = table.body.insertRow().insertCell();
      cell.colSpan = table.head.cells.length;
      cell.textContent = label;
    }

    function drawChart() {
      bars.replaceChildren();
      const values = data.chart.map(row => Number(row.quantity));
      const min = Math.min(0, ...values), max = Math.max(0, ...values);
      const span = max - min || 1;
      const position = value => 100 * (value - min) / span;
      function fill(value, css) {
        const mark = node('span', null, css);
        mark.style.left = Math.min(position(0), position(value)) + '%';
        mark.style.width = 100 * Math.abs(value) / span + '%';
        return mark;
      }
      for (const row of chartPages.rows(data.chart)) {
        const name = text(row.name);
        const value = Number(row.quantity);
        const pick = ['chart', row.name, null, null];
        const action = choose('', pick, name + ' · ' + quantity(row.quantity));
        action.className = 'rotation-bar' + (focus ? ' has-selection' : '');
        if (openUnits) action.title = name;
        const track = node('span', null, 'rotation-track');
        track.style.setProperty('--zero', position(0) + '%');
        track.append(fill(value, 'rotation-bar-base'));
        if (focus && row.highlight !== null) {
          track.append(fill(Number(row.highlight), 'rotation-bar-highlight'));
          action.setAttribute('aria-label', name + ' · ' + quantity(row.quantity) + ' · Selección ' + quantity(row.highlight));
        }
        action.append(node('span', name, 'rotation-client'), track, node('span', quantity(row.quantity), 'rotation-value'));
        bars.append(action);
      }
      if (!data.chart.length) bars.append(node('p', 'Sin cantidades por cliente.', 'muted'));
      bars.scrollTop = 0;
    }

    form.onsubmit = event => {
      event.preventDefault();
      const next = new URLSearchParams(new FormData(form));
      if (finance) {
        const dates = calendar.tokens();
        for (const value of dates.length ? dates : ['all']) next.append('date', value);
        form.querySelectorAll('details[open]').forEach(menu => { menu.open = false; });
      } else if (directory) {
        next.delete('party-group');
        next.delete('party-name');
        for (const value of directory.values()) next.append('party', value);
      }
      load(next, null);
    };

    async function load(selection, pick) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      const query = new URLSearchParams(selection);
      if (pick) query.set('focus', JSON.stringify(pick));
      notice.textContent = 'Consultando Rotación de inventario…';
      try {
        const path = (variant === 'ventas' ? '' : variant + '-') + 'inventory-rotation';
        const response = await fetch('/api/v1/sales/' + path + '?' + query, {signal});
        const result = await response.json();
        if (signal.aborted) return;
        if (!response.ok || result.instance_id !== source.comparatives_instance_id) {
          throw new Error(result.error?.message ?? 'Recarga para verificar el corte.');
        }
        if (params !== selection) {
          stockPages.reset();
          rotationPages.reset();
          chartPages.reset();
        }
        data = result;
        params = selection;
        focus = pick;
        if (form.hidden) showControls();
        const period = data.first ? ' · Movimientos del ' + date(data.first) + ' al ' + date(data.last) : ' · Sin movimientos en el período';
        meta.textContent = (openUnits ? 'Stock de demostración · ' : 'Corte de demostración · ') +
          date(data.cutoff) + ' · Referencia ' + date(data.reference) + ' UTC' + period;
        selected.replaceChildren();
        if (focus) {
          const clear = button('Quitar selección', 'text-btn');
          clear.onclick = () => load(params, null);
          selected.append(node('strong', focus.slice(1).filter(value => value !== null).map(text).join(' · ')), clear);
        }
        drawStock();
        drawRotation();
        drawChart();
        grid.hidden = false;
        notice.textContent = '';
      } catch (issue) {
        if (!signal.aborted) notice.textContent = issue.message;
      }
    }

    return {root, show(active) { root.hidden = !active; if (active && !data) load(params, null); }};
  }

  return {create};
})();
