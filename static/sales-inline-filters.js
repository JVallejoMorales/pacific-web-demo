'use strict';

window.pacificSalesInlineFilters = (() => {
  const names = {
    year: 'Año', month: 'Mes', indicator: 'Indicador', seller: 'Vendedor', city: 'Ciudad',
    customer_type: 'Tipo de cliente', customer: 'Cliente', operating_center: 'Centro de operación',
    business_unit: 'Unidad de negocio', warehouse: 'Almacén', sales_warehouse: 'Almacén de venta',
    stock_warehouse: 'Bodega de inventario', family: 'Familia', product: 'Artículo', movement_unit: 'Unidad de medida',
    inventory_type: 'Tipo de inventario', conversion_factor: 'Factor de conversión', account_seller: 'Vendedor de cuenta',
    due_date: 'Fecha de vencimiento', receivable_age: 'Edad de cartera', balance: 'Saldo', credit_limit: 'Cupo',
    payment_terms: 'Condición de pago', document_type: 'Tipo de documento', customer_status: 'Estado del cliente',
    product_status: 'Estado del producto', budget_customer: 'Cliente de presupuesto', budget_unit: 'Unidad de presupuesto',
    budget_family: 'Familia de presupuesto', budget_calendar: 'Período de presupuesto', commission_date: 'Fecha adicional',
    item_extension: 'Artículo (extensión)', document_class: 'Clase de documento', document_status: 'Estado documental',
    cost_center: 'Centro de costo', currency_context: 'Contexto monetario', dates: 'Fecha documental',
  };
  const allMatrix = ['year', 'month', 'dates', 'indicator', 'document_type', 'document_class', 'document_status',
    'operating_center', 'seller', 'customer', 'warehouse', 'item_extension', 'inventory_type', 'business_unit',
    'cost_center', 'currency_context', 'movement_unit'];
  const matrixKeys = {operating_center: 'operating_center', business_unit: 'business_unit', seller: 'seller',
    customer: 'customer', warehouse: 'warehouse', movement_unit: 'movement_unit',
    item_extension: 'item_extension', product: 'item_extension', document_type: 'document_type',
    inventory_type: 'inventory_type', document_class: 'document_class', document_status: 'document_status',
    cost_center: 'cost_center', currency_context: 'currency_context'};
  const displayMonth = new Intl.DateTimeFormat('es-CO', {month: 'long', timeZone: 'UTC'});
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };

  function layout(form, label) {
    form.classList.add('sales-inline-filters');
    form.setAttribute('aria-label', label);
    const grid = make('div', undefined, 'sales-inline-filter-grid');
    const actions = make('div', undefined, 'sales-inline-filter-actions');
    const status = make('p', '', 'sales-inline-filter-status');
    status.setAttribute('role', 'status');
    form.append(grid, actions, status);
    return {grid, actions, status};
  }

  function wrap(label, control, note) {
    const field = make('label', undefined, 'sales-control sales-inline-filter');
    field.append(make('span', label), control);
    if (note) {
      const hint = make('small', note);
      field.append(hint);
      control.setAttribute('aria-label', label);
    }
    return field;
  }

  function pick(label, choices, selected, note) {
    const input = make('select');
    for (const [value, label] of choices) input.add(new Option(label, value));
    if (selected !== undefined) input.value = selected;
    if (note) input.disabled = true;
    return {field: wrap(label, input, note), input};
  }

  function unavailable(grid, key, note, label = names[key]) {
    const control = pick(label, [['', 'No disponible']], '', note);
    control.input.disabled = true;
    grid.append(control.field);
    return control;
  }

  function bindCustomerType(selects, links) {
    const type = selects.get('customer_type');
    const customer = selects.get('customer');
    if (!type || !customer) return;
    type.onchange = null;
    if (!links) return;
    const narrow = () => {
      const value = type.value ? JSON.parse(type.value) : null;
      const accepted = value === null ? null : new Set(links[value] ?? []);
      for (const item of customer.options) {
        const hidden = !!item.value && !!accepted && !accepted.has(JSON.parse(item.value));
        item.hidden = item.disabled = hidden;
      }
      if (customer.selectedOptions[0]?.disabled) customer.value = '';
    };
    type.onchange = narrow;
    narrow();
  }

  function uniquePeriods(entries) {
    return [...new Set(entries)].sort().reverse();
  }

  function selectedPeriodChoices(entries, selected, includeMonth, onChange, includeYear = true) {
    const periods = uniquePeriods(entries);
    const years = [...new Set(periods.map(period => period.slice(0, 4)))];
    const activeYear = selected.slice(0, 4);
    const year = pick(names.year, years.map(value => [value, value]), activeYear);
    year.input.setAttribute('aria-label', names.year);
    const byYear = periods.filter(period => period.startsWith(activeYear + '-'));
    const month = pick(names.month, byYear.map(period => [period,
      displayMonth.format(new Date(period + '-01T00:00:00Z'))]), selected);
    month.input.setAttribute('aria-label', names.month);
    year.input.addEventListener('change', () => {
      const candidates = periods.filter(period => period.startsWith(year.input.value + '-'));
      onChange(candidates.find(period => period.slice(5) === selected.slice(5)) ?? candidates[0], names.year);
    });
    if (includeMonth) month.input.addEventListener('change', () => onChange(month.input.value, names.month));
    return [...(includeYear ? [year.field] : []), ...(includeMonth ? [month.field] : [])];
  }

  return {names, allMatrix, matrixKeys, layout, wrap, pick, unavailable, bindCustomerType, selectedPeriodChoices};
})();
