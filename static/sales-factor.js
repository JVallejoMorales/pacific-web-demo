'use strict';

window.pacificSalesFactor = (() => {
  const decimal = new Intl.NumberFormat('es-CO', {minimumFractionDigits: 3, maximumFractionDigits: 3});
  const date = new Intl.DateTimeFormat('es-CO', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC'});
  const count = new Intl.NumberFormat('es-CO');
  const label = text => text === '' ? '(En blanco)' : text;
  const pageSize = 24;

  function create(source, variant = 'ventas') {
    const variantOptions = {
      finance: {label: 'Filtros de Factor Conversión de Financiero', verified: '15/11/2026'},
      budget: {label: 'Filtros de Validación factor Conversión de Presupuesto', verified: '16/11/2026'}
    };
    const options = variantOptions[variant];
    const {node, button, group, choices, panel, tableSetup, heading, item} =
      window.pacificSalesClientStatus.components;
    const root = node('section', null, 'sales-factor');
    root.dataset.factor = variant;
    root.hidden = true;
    const form = node('form', null, 'panel sales-inline-filters');
    form.hidden = true;
    form.setAttribute('aria-label', options?.label ?? 'Filtros de Validación factor Conversión');
    const context = node('p', null, 'general-context');
    const status = node('p', null, 'sales-factor-status');
    status.setAttribute('role', 'status');
    const matrixId = options ? variant + '-factor-conversion-matrix' : 'factor-conversion-matrix';
    const card = panel('Factores por artículo y unidad', matrixId);
    const table = tableSetup('Matriz de factores de conversión');
    const more = button('Ver más', 'btn ghost');
    more.hidden = true;
    card.append(table.scroll, more);
    card.hidden = true;
    root.append(form, context, status, card);

    let sourceResult, request, familyField;
    let shown = pageSize;
    const collapsed = new Set();

    function bounds(key, caption) {
      const input = node('input');
      input.type = 'number';
      input.name = key;
      input.min = sourceResult.bounds.minimum;
      input.max = sourceResult.bounds.maximum;
      input.defaultValue = sourceResult.bounds[key];
      input.step = 'any';
      input.required = true;
      const wrapper = node('label', caption, 'factor-bound');
      wrapper.append(input);
      return wrapper;
    }

    function prepareForm() {
      const fields = node('div', null, 'factor-filters');
      const range = group('Factor');
      const endpoints = node('div', null, 'factor-endpoints');
      endpoints.append(bounds('minimum', 'Factor desde'), bounds('maximum', 'Factor hasta'));
      range.append(endpoints);
      familyField = group('Familia');
      fields.append(range, familyField);
      const actions = node('div', null, 'sales-inline-filter-actions');
      const apply = button('Aplicar filtros', 'btn primary');
      apply.type = 'submit';
      const clear = button('Limpiar filtros', 'btn ghost');
      clear.onclick = () => {
        form.reset();
        load(new URLSearchParams());
      };
      actions.append(apply, clear);
      form.append(fields, actions);
      form.hidden = false;
    }

    function updateFamilies(selected) {
      const available = new Set([...sourceResult.available_families, ...selected]);
      const field = choices('family', 'Familia', sourceResult.families.filter(name => available.has(name)));
      for (const option of field.querySelectorAll('input[name="family"]')) {
        option.checked = selected.includes(option.value);
      }
      familyField.replaceWith(field);
      familyField = field;
    }

    function toggle(key, title, showLabel) {
      const open = !collapsed.has(key);
      const text = (open ? '−' : '+') + (showLabel ? ' ' + label(title) : '');
      const control = button(text, 'text-btn factor-expand');
      control.setAttribute('aria-label', (open ? 'Contraer ' : 'Desplegar ') + label(title));
      control.setAttribute('aria-expanded', String(open));
      control.dataset.factorKey = key;
      control.onclick = () => {
        if (open) collapsed.add(key);
        else collapsed.delete(key);
        draw();
      };
      return control;
    }

    function visibleRows() {
      const rows = [];
      for (const family of sourceResult.groups) {
        const familyKey = JSON.stringify([family.name]);
        const familyHeader = toggle(familyKey, family.name, true);
        if (collapsed.has(familyKey)) {
          rows.push({family: familyHeader, code: '', article: '', factors: family.subtotal, aggregate: true});
          continue;
        }
        let first = true;
        for (const code of family.codes) {
          const codeKey = JSON.stringify([family.name, code.code]);
          const codeHeader = toggle(codeKey, code.code, true);
          const reports = collapsed.has(codeKey)
            ? [{name: '', factors: code.subtotal}] : code.articles;
          for (const [index, article] of reports.entries()) {
            rows.push({family: first ? familyHeader : '', code: index === 0 ? codeHeader : '',
              article: article.name === '' && collapsed.has(codeKey) ? '' : label(article.name),
              factors: article.factors, aggregate: collapsed.has(codeKey)});
            first = false;
          }
        }
      }
      return rows;
    }

    function draw() {
      const top = table.scroll.scrollTop;
      const focusKey = document.activeElement?.dataset.factorKey;
      const {units} = sourceResult;
      table.head.replaceChildren();
      ['Familia', 'Código', 'Artículo', ...units].forEach(name => heading(table.head, name));
      table.body.replaceChildren();
      const rows = visibleRows();
      for (const row of rows.slice(0, shown)) {
        const factors = units.map(unit => {
          const amount = row.factors[unit];
          const cell = node('span', amount == null ? '—' : decimal.format(amount));
          if (amount != null) cell.title = amount.replace('.', ',');
          return cell;
        });
        item(table.body, row.family, [row.code, row.article, ...factors], row.aggregate ? 'factor-subtotal' : '');
      }
      if (!rows.length) {
        const empty = table.body.insertRow().insertCell();
        empty.colSpan = 3 + units.length;
        empty.textContent = 'Sin artículos para este intervalo y familias.';
      }
      more.hidden = rows.length <= shown;
      table.scroll.scrollTop = top;
      if (focusKey) [...table.body.querySelectorAll('[data-factor-key]')]
        .find(control => control.dataset.factorKey === focusKey)?.focus({preventScroll: true});
    }

    more.onclick = () => {
      shown += pageSize;
      draw();
    };
    form.onsubmit = event => {
      event.preventDefault();
      load(new URLSearchParams(new FormData(form)));
    };

    async function load(params) {
      request?.abort();
      request = new AbortController();
      const signal = request.signal;
      status.textContent = 'Consultando el catálogo de conversión…';
      try {
        const response = await fetch('/api/v1/sales/factor-conversion?' + params, {signal});
        const result = await response.json();
        if (signal.aborted) return;
        if (!response.ok || result.instance_id !== source.comparatives_instance_id) {
          throw new Error(result.error?.message ?? 'Recarga para verificar el catálogo.');
        }
        sourceResult = result;
        shown = pageSize;
        collapsed.clear();
        if (form.hidden) prepareForm();
        updateFamilies(params.getAll('family'));
        const verifiedDate = options?.verified;
        context.textContent = (verifiedDate ? 'Catálogo de demostración · ' + verifiedDate :
          'Catálogo de demostración · ' + date.format(new Date(result.cutoff))) + ' · ' +
          count.format(result.articles) + (result.articles === 1 ? ' artículo' : ' artículos');
        table.scroll.scrollTop = 0;
        draw();
        card.hidden = false;
        status.textContent = '';
      } catch (issue) {
        if (!signal.aborted) status.textContent = issue.message;
      }
    }

    return {root, show(active) {
      root.hidden = !active;
      if (active && !sourceResult) load(new URLSearchParams());
    }};
  }

  return {create};
})();
