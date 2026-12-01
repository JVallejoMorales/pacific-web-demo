'use strict';

window.pacificSalesParticipation = (() => {
  const fields = ['seller', 'city', 'customer_type', 'customer', 'operating_center', 'business_unit'];
  const series = [['participation', 'Participación'], ['margin', 'Rentabilidad']];
  const pct = new Intl.NumberFormat('es-CO', {style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2});
  const tick = new Intl.NumberFormat('es-CO', {style: 'percent', maximumFractionDigits: 1});
  const amount = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const quantity = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 4});
  const months = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const label = value => value || '(En blanco)';
  const percent = value => value === null ? '—' : pct.format(Number(value));
  const monthLabel = period => months.format(new Date(period + '-01T00:00:00Z'));

  function node(tag, value, css) {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (css) el.className = css;
    return el;
  }

  function legend() {
    const list = node('ul', undefined, 'general-chart-legend');
    for (const [key, title] of series) {
      const entry = node('li', title);
      const marker = node('span', undefined, 'general-chart-swatch');
      marker.dataset.series = key;
      marker.setAttribute('aria-hidden', 'true');
      entry.prepend(marker);
      list.append(entry);
    }
    return list;
  }

  function chart(id, title, rows, interaction = {}) {
    const card = node('section', undefined, 'panel quantity-card general-chart-card');
    const heading = node('h3', title);
    heading.id = id;
    card.setAttribute('aria-labelledby', id);
    card.append(heading);
    if (!rows.length) {
      card.append(node('p', 'Sin resultados para los filtros aplicados.', 'muted quantity-empty'));
      return card;
    }
    card.append(legend());
    const values = rows.flatMap(row => series.flatMap(([key]) =>
      [Number(row[key]), Number(row.highlight?.[key] ?? 0)]));
    const minimum = Math.min(0, ...values);
    const maximum = Math.max(0.25, ...values);
    const magnitude = 10 ** Math.floor(Math.log10(Math.max(-minimum, maximum)));
    const step = [0.25, 0.5, 1, 2.5, 5].map(value => value * magnitude)
      .find(value => Math.max(-minimum, maximum) <= 4 * value);
    const low = Math.floor(minimum / step) * step;
    const high = Math.ceil(maximum / step) * step;
    const position = value => 100 * (value - low) / (high - low);
    const zero = position(0);

    const scroll = node('div', undefined, 'participation-scroll');
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', title);
    scroll.tabIndex = 0;
    scroll.style.setProperty('--participation-zero', zero + '%');
    const valueWidth = Math.max(7, ...rows.flatMap(row => series.map(([key]) => percent(row[key]).length)));
    scroll.style.setProperty('--participation-value-width', valueWidth * 0.48 + 'rem');
    const axis = node('div', undefined, 'participation-axis participation-row');
    axis.setAttribute('aria-hidden', 'true');
    const scale = node('div', undefined, 'participation-scale');
    for (const value of low < 0 && zero > 16 && zero < 84 ? [low, 0, high] : [low, high]) {
      const mark = node('span', tick.format(value));
      mark.style.left = position(value) + '%';
      scale.append(mark);
    }
    axis.append(scale);
    const list = node('ul', undefined, 'participation-list');
    list.classList.toggle('participation-has-highlight', Boolean(interaction.highlight));
    const items = [];
    for (const row of rows) {
      const item = node('li');
      const entry = node('button', undefined, 'participation-row participation-entry');
      entry.type = 'button';
      const title = label(row.name);
      const name = node('span', title, 'participation-name');
      const plot = node('span', undefined, 'participation-plot');
      plot.setAttribute('aria-hidden', 'true');
      const measures = node('span', undefined, 'participation-values');
      const spoken = series.map(([key, measure]) =>
        measure + ' ' + (row[key] === null ? 'sin valor' : percent(row[key])));
      if (row.highlight) {
        for (const [key, measure] of series) spoken.push(measure + ' resaltada ' + percent(row.highlight[key]));
      }
      entry.setAttribute('aria-label', [title, ...spoken].join(' · '));
      if (interaction.onActivate) {
        entry.dataset.participationPath = JSON.stringify(row.path);
        entry.setAttribute('aria-pressed', String(Boolean(interaction.isActive?.(row.path))));
        entry.addEventListener('click', event => interaction.onActivate(row, event));
        entry.addEventListener('contextmenu', event => {
          event.preventDefault();
          interaction.onActivate(row, event);
        });
      }
      for (const [key] of series) {
        const track = node('span', undefined, 'participation-track');
        function addFill(value, className) {
          if (value == null) return;
          const pos = position(Number(value));
          const fill = node('span', undefined, 'participation-fill');
          if (className) fill.classList.add(className);
          fill.dataset.series = key;
          fill.style.left = Math.min(pos, zero) + '%';
          fill.style.width = Math.abs(pos - zero) + '%';
          track.append(fill);
        }
        addFill(row[key]);
        addFill(row.highlight?.[key], 'participation-highlight');
        plot.append(track);
        const value = node('span', percent(row[key]));
        value.dataset.series = key;
        if (row.highlight?.[key] != null) value.title = 'Selección ' + percent(row.highlight[key]);
        measures.append(value);
      }
      entry.append(name, plot, measures);
      item.append(entry);
      list.append(item);
      items.push(entry);
    }
    let tabStop = 0;
    let active = 0;
    items.forEach((entry, index) => {
      entry.tabIndex = index === tabStop ? 0 : -1;
      function select() {
        items[active].classList.remove('is-current');
        entry.classList.add('is-current');
        active = index;
      }
      entry.addEventListener('pointerenter', select);
      entry.addEventListener('focus', () => {
        items[tabStop].tabIndex = -1;
        tabStop = index;
        entry.tabIndex = 0;
        select();
      });
      entry.addEventListener('click', select);
      entry.addEventListener('keydown', event => {
        const destination = {ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: items.length - 1};
        if (!Object.hasOwn(destination, event.key)) return;
        event.preventDefault();
        items[destination[event.key]]?.focus();
      });
    });
    scroll.append(axis, list);
    card.append(scroll);
    return card;
  }

  function familyFilter(options, selected) {
    const wrapper = node('div', undefined, 'sales-control sales-inline-filter participation-family');
    const label = node('span', 'Familia');
    const details = node('details');
    const summary = node('summary');
    const caption = node('span');
    summary.append(caption);
    const choices = node('div', undefined, 'participation-family-options');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Familias');
    const all = node('input');
    all.type = 'checkbox';
    function checkbox(input, text) {
      const control = node('label');
      control.append(input, document.createTextNode(text));
      choices.append(control);
    }
    checkbox(all, 'Seleccionar todas');
    const inputs = options.map(name => {
      const input = node('input');
      input.type = 'checkbox';
      input.value = name;
      input.checked = selected === null || selected.includes(name);
      checkbox(input, name);
      return input;
    });
    const values = () => inputs.filter(input => input.checked).map(input => input.value);
    function sync() {
      const count = values().length;
      all.checked = count === inputs.length;
      all.indeterminate = count > 0 && !all.checked;
      caption.textContent = all.checked ? 'Todas' : count === 0 ? 'Ninguna' : count + ' de ' + inputs.length;
      summary.setAttribute('aria-label', 'Familia · ' + caption.textContent);
    }
    all.addEventListener('change', () => {
      for (const input of inputs) input.checked = all.checked;
    });
    choices.addEventListener('change', sync);
    details.addEventListener('keydown', event => {
      if (event.key === 'Escape' && details.open) {
        details.open = false;
        summary.focus();
      }
    });
    sync();
    details.append(summary, choices);
    wrapper.append(label, details);
    return {field: wrapper, close: () => { details.open = false; },
      selection: () => values().length === inputs.length ? null : values()};
  }

  function create(source) {
    const inline = window.pacificSalesInlineFilters;
    const periods = new Map(source.periods.map(value => [value.range_start.slice(0, 7), value]));
    const calendar = [...periods.keys()].sort();
    const years = [...new Set(calendar.map(period => period.slice(0, 4)))].reverse();
    let start = source.range_start.slice(0, 7);
    let end = start;
    let indicator = 'Ventas';
    let opened = false;
    let operation;
    let selects = new Map();
    let families;
    let rangeRendered;
    const applied = new Map();
    const catalogs = new Map();

    const root = node('section', undefined, 'sales-participation-view');
    root.setAttribute('aria-label', 'Participación y rentabilidad');
    root.hidden = true;
    const form = node('form', undefined, 'panel');
    const {grid, status, actions} = inline.layout(form, 'Filtros de Participación x Familia x producto');
    const apply = node('button', 'Aplicar filtros', 'btn primary');
    apply.type = 'submit';
    const clear = node('button', 'Limpiar filtros', 'btn ghost');
    clear.type = 'button';
    actions.append(apply, clear);
    const results = node('div');
    results.hidden = true;
    root.append(form, results);

    function params(selection) {
      const query = new URLSearchParams({from: start, until: end});
      if (selection) {
        query.set('indicator', indicator);
        for (const [key, value] of Object.entries(selection.filters)) query.set(key, value);
        if (selection.families !== null) {
          for (const family of selection.families.length ? selection.families : ['']) query.append('family', family);
        }
      }
      return query;
    }

    async function get(api, query, signal) {
      const range = calendar.filter(period => period >= query.get('from') && period <= query.get('until'));
      const response = await fetch('/api/v1/sales/' + api + '?' + query,
        {signal, cache: 'no-store', headers: {Accept: 'application/json'}});
      if (!response.ok) throw new Error('No se pudo cargar la selección. Vuelve a aplicar los filtros.');
      const data = await response.json();
      if (data.instance_id !== source.comparatives_instance_id || data.scopes?.length !== range.length ||
          !range.every((key, index) => {
            const scope = data.scopes[index];
            const expected = periods.get(key);
            return scope.period === key && scope.version_id === expected.version_id && scope.profile_id === expected.profile;
          })) {
        throw new Error('La respuesta no corresponde al período elegido. Recarga la página.');
      }
      return data;
    }

    function paint(catalog, focus) {
      const year = start.slice(0, 4);
      const available = calendar.filter(period => period.slice(0, 4) === year);
      const current = applied.get(start + '/' + end) ?? {filters: {}, families: null};
      grid.replaceChildren();
      selects = new Map();
      families = undefined;
      function picker(key, title, choices, selected, onChange) {
        const control = inline.pick(title, choices, selected);
        grid.append(control.field);
        control.input.dataset.key = key;
        if (onChange) control.input.addEventListener('change', () => onChange(control.input.value));
        return control.input;
      }
      picker('year', 'Año', years.map(value => [value, value]), year, year => {
        start = end = calendar.find(period => period.startsWith(year));
        load('year');
      });
      const options = available.map(period => [period, monthLabel(period)]);
      picker('start', 'Mes inicial', options, start, value => {
        start = value;
        if (end < start) end = start;
        load('start');
      });
      picker('end', 'Mes final', options.filter(([value]) => value >= start), end, value => {
        end = value;
        load('end');
      });
      picker('indicator', 'Indicador', [['Ventas', 'Ventas'], ['Cantidad', 'Cantidad']], indicator, value => {
        indicator = value;
      });
      for (const key of fields) {
        if (!catalog) {
          inline.unavailable(grid, key);
          continue;
        }
        const choices = catalog.options[key].map(value => [JSON.stringify(value), label(value)]);
        const selected = Object.hasOwn(current.filters, key) ? JSON.stringify(current.filters[key]) : '';
        selects.set(key, picker(key, inline.names[key], [['', 'Todos'], ...choices], selected));
      }
      if (catalog) {
        inline.bindCustomerType(selects, catalog.customer_by_type);
        families = familyFilter(catalog.options.family, current.families);
        grid.append(families.field);
      } else {
        inline.unavailable(grid, 'family');
      }
      if (focus) grid.querySelector('select[data-key="' + focus + '"]')?.focus({preventScroll: true});
    }

    function draw(data) {
      const value = data.denominator.value;
      const base = data.indicator === 'Ventas' ? amount.format(Number(value)) + ' COP' :
        quantity.format(Number(value)) + ' en unidades de origen';
      const caption = value === null ? 'Sin movimientos con familia para esta selección' : 'Base de participación · ' + base;
      const panels = node('div', undefined, 'quantity-results participation-charts');
      panels.append(chart('participationFamilyChart', 'Participación y rentabilidad por familia', data.families),
        chart('participationProductChart', 'Participación y rentabilidad por producto', data.products));
      results.replaceChildren(node('p', caption, 'muted participation-base'), panels);
    }

    async function load(focus) {
      operation?.abort();
      const pending = new AbortController();
      operation = pending;
      const active = () => opened && operation === pending;
      const key = start + '/' + end;
      apply.disabled = clear.disabled = true;
      results.hidden = true;
      status.removeAttribute('data-error');
      status.textContent = 'Cargando participación y rentabilidad…';
      try {
        let catalog = catalogs.get(key);
        if (!catalog) {
          paint(undefined, focus);
          catalog = await get('participation-options', params(), pending.signal);
          if (!active()) return;
          catalogs.set(key, catalog);
          focus = grid.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
          paint(catalog, focus);
        } else if (!families || rangeRendered !== key) {
          paint(catalog, focus);
        }
        rangeRendered = key;
        const filters = Object.fromEntries([...selects].filter(([, input]) => input.value)
          .map(([field, input]) => [field, JSON.parse(input.value)]));
        const selection = {filters, families: families.selection()};
        const report = await get('participation', params(selection), pending.signal);
        if (!active()) return;
        draw(report);
        results.hidden = false;
        applied.set(key, selection);
        status.textContent = '';
      } catch (error) {
        if (!active()) return;
        status.setAttribute('data-error', '');
        status.textContent = error.message;
      } finally {
        if (active()) apply.disabled = clear.disabled = false;
      }
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      families?.close();
      load();
    });
    clear.addEventListener('click', () => {
      applied.delete(start + '/' + end);
      indicator = 'Ventas';
      rangeRendered = undefined;
      load();
    });
    return {root, show(visible) {
      if (visible === opened) return;
      opened = visible;
      root.hidden = !opened;
      rangeRendered = undefined;
      if (visible) load();
      else operation?.abort();
    }};
  }

  return {create, chart};
})();
