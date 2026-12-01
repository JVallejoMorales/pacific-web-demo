'use strict';

(() => {
  const instance = 'pacific-demo-sales-v1';
  const prefix = '/api/v1/sales/';
  const years = ['2025', '2026'];
  const defaultMonth = '2026-01';
  const calendar = ['2025-01-01', '2026-12-31'];
  const geography = {
    'Bogotá': ['Bogotá D.C.', 4.711, -74.072],
    'Medellín': ['Antioquia', 6.244, -75.581],
    'Cali': ['Valle del Cauca', 3.451, -76.532],
    'Barranquilla': ['Atlántico', 10.968, -74.781],
  };
  // Hand-authored catalogues. The examples below never load a capture or query a service.
  const parties = [
    ['Mercado Demo Ceiba', 'Retail', 'Retail', 'Comercial Demo Central', 'Bogotá', '01', 'B01'],
    ['Restaurante Demo Mangle', 'Food service', 'Food service', 'Comercial Demo Norte', 'Barranquilla', '02', 'B02'],
    ['Distribuidora Demo Selva', 'Integrador', 'Distribución', 'Comercial Demo Occidente', 'Cali', '03', 'B03'],
    ['Almacén Demo Orquídea', 'Retail', 'Retail', 'Comercial Demo Occidente', 'Medellín', '01', 'B01'],
    ['Cocina Demo Cumbre', 'Food service', 'Food service', 'Comercial Demo Central', 'Bogotá', '01', 'B01'],
    ['Mayorista Demo Aurora', 'Integrador', 'Distribución', 'Comercial Demo Norte', 'Medellín', '02', 'B02'],
    ['Tienda Demo Helecho', 'Retail', 'Retail', 'Comercial Demo Norte', 'Barranquilla', '02', 'B02'],
    ['Servicios Demo Río', 'Administrativa', 'Distribución', 'Comercial Demo Occidente', 'Cali', '03', 'B03'],
  ];
  const products = [
    ['Filete de pescado demo', 'Pescados', 'KG', 1, 24700, 14760, 'Congelados'],
    ['Pescado porcionado demo', 'Pescados', 'UND', 0.5, 38500, 18920, 'Congelados'],
    ['Camarón empacado demo', 'Mariscos', 'KG', 1, 30800, 20160, 'Congelados'],
    ['Mezcla de mariscos demo', 'Mariscos', 'UND', 0.6, 27900, 15660, 'Congelados'],
    ['Croquetas demo', 'Preparados', 'UND', 0.4, 18900, 13450, 'Preparados'],
    ['Arroz preparado demo', 'Preparados', 'KG', 1, 14900, 8950, 'Preparados'],
  ];

  const two = (value) => String(value).padStart(2, '0');
  const shift = (value, days) => new Date(Date.parse(value + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
  const nextMonth = (month) => {
    const [year, numericMonth] = month.split('-').map(Number);
    return String(year + Number(numericMonth === 12)) + '-' + two(numericMonth % 12 + 1) + '-01';
  };
  const priorMonth = (month) => String(Number(month.slice(0, 4)) - 1) + month.slice(4);
  const weekday = (date) => new Date(date + 'T00:00:00Z').toLocaleString('en-US', {weekday: 'long', timeZone: 'UTC'});
  const fix = (n) => Number(n).toFixed(4);
  const ratio = (num, den) => den ? String(num / den) : null;
  function group(rows, field) {
    const found = new Map();
    for (const row of rows) {
      const key = typeof field === 'function' ? field(row) : row[field];
      if (!found.has(key)) found.set(key, []);
      found.get(key).push(row);
    }
    return found;
  }
  const values = (rows, key) => [...new Set(rows.map(row => row[key]))].sort((a, b) => a.localeCompare(b, 'es'));
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  const ids = ['customer', 'business_unit', 'customer_type', 'seller', 'city', 'operating_center', 'warehouse'];
  const lines = [];

  for (const year of years) {
    for (let month = 1; month <= 12; month++) {
      for (const [partyIndex, party] of parties.entries()) {
        const commercial = Object.fromEntries(ids.map((key, index) => [key, party[index]]));
        const [department, lat, lng] = geography[commercial.city];
        for (const [productIndex, item] of products.entries()) {
          const [product, family, unit, factor, price, cost, inventory_type] = item;
          const period = year + '-' + two(month);
          const day = 1 + (partyIndex * 3 + productIndex * 5 + month) % 27;
          const qty = (8 + partyIndex * 4 + productIndex * 6 + month * 2) * (year === '2026' ? 3 : 2);
          const quantity = (partyIndex + productIndex + month) % 17 === 0 ? -Math.ceil(qty / 5) : qty;
          const date = period + '-' + two(day);
          const id = 'DEMO-' + period + '-' + two(partyIndex + 1) + two(productIndex + 1);
          lines.push({
            ...commercial, period, date, id, product, family, unit, factor, inventory_type,
            department, country: 'Colombia', lat, lng,
            quantity, kg: quantity * factor, sales: quantity * price, cost: quantity * cost,
            document_type: quantity < 0 ? 'Nota crédito' : 'Factura', document_status: 'Confirmado', document_class: 'Comercial',
            cost_center: 'Comercial', item_extension: product, movement_unit: unit,
            currency_context: 'COP', status: 'Activo', budget: qty * price * 1.06,
          });
        }
      }
    }
  }
  lines.sort((left, right) => left.date.localeCompare(right.date) || left.id.localeCompare(right.id));

  const fields = [
    ...ids, 'country', 'department', 'family', 'product', 'unit', 'inventory_type', 'document_type',
    'document_status', 'document_class', 'cost_center', 'item_extension', 'movement_unit', 'currency_context', 'status',
  ];
  const aliases = {
    client: 'customer', document: 'customer', budget_customer: 'customer', customer_group: 'customer', center: 'operating_center', business: 'business_unit', channel: 'business_unit', inventory: 'inventory_type',
    item: 'product', seller_account: 'seller', customer_master: 'customer', budget_client: 'customer', kind: 'customer_type',
    account_seller: 'seller', doc_type: 'document_type', measure_unit: 'unit', city_name: 'city',
  };

  function optionData(rows = lines) {
    return {
      ...Object.fromEntries(fields.map(field => [field, values(rows, field)])),
      ...Object.fromEntries(Object.entries(aliases).map(([label, key]) => [label, values(rows, key)])),
      year: years,
    };
  }

  function optionValue(value) {
    if (value.startsWith('"')) {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  }

  function scope(period) {
    return {
      period, version_id: 'demo-ventas-' + period, profile_id: 'demo_matrix', company_native_code: 1,
      range_start: period + '-01', range_end_exclusive: nextMonth(period), date_role: 'Fecha documental',
    };
  }

  function dateQuery(params, row) {
    const dates = params.getAll('date').filter(value => /^\d{4}(-(?:\d{2}|[TQ][1-4])(-\d{2})?)?$/.test(value));
    const selectedYears = params.getAll('year').filter(value => /^\d{4}$/.test(value));
    const periods = [...params.getAll('period'), ...params.getAll('month')].filter(value => /^\d{4}(-\d{2})?$/.test(value));
    if (dates.length && !dates.some(value => /-[TQ]/.test(value)
      ? row.date.startsWith(value.slice(0, 4)) && Math.ceil(Number(row.date.slice(5, 7)) / 3) === Number(value.at(-1))
      : row.date.startsWith(value))) return false;
    if (periods.length && !periods.some(value => row.period.startsWith(value))) return false;
    if (selectedYears.length && !selectedYears.some(value => row.period.startsWith(value))) return false;
    const from = params.get('from') || params.get('document_date_from') || params.get('date_from');
    const until = params.get('until') || params.get('date_to');
    const exclusive = params.get('document_date_to_exclusive');
    if (from?.length === 10 && row.date < from) return false;
    if (until?.length === 10 && row.date > until) return false;
    if (exclusive?.length === 10 && row.date >= exclusive) return false;
    const currentMonth = Number(row.period.slice(-2));
    const start = params.get('start'), end = params.get('end');
    if (start && /^\d{1,2}$/.test(start) && currentMonth < Number(start)) return false;
    if (end && /^\d{1,2}$/.test(end) && currentMonth > Number(end)) return false;
    return true;
  }

  function queryRows(params, dataset = lines) {
    const selectors = [];
    for (const [key, field] of [...fields.map(name => [name, name]), ...Object.entries(aliases)]) {
      const selected = params.getAll(key).map(optionValue).filter(value => value !== 'all');
      if (selected.length) selectors.push([field, selected]);
    }
    return dataset.filter(row => dateQuery(params, row) &&
      selectors.every(([key, values]) => values.includes(row[key])));
  }

  function interval(rows) {
    return {first: rows[0]?.date ?? null, last: rows.at(-1)?.date ?? null};
  }

  function amounts(rows, prior = [], indicator = 'Ventas', denominator = null) {
    const sales = sum(rows, 'sales'), cost = sum(rows, 'cost'), qty = sum(rows, 'quantity'), kilos = sum(rows, 'kg');
    const field = indicator === 'Cantidad' ? 'quantity' : 'sales';
    const budget = sum(rows, 'budget');
    const priorQuantity = sum(prior, 'quantity'), priorSales = sum(prior, 'sales');
    const margin = ratio(sales - cost, sales);
    return {
      sales: fix(sales), cost: fix(cost), quantity: fix(qty), qty: fix(qty), kg: fix(kilos),
      executed: fix(sum(rows, field)), prior: prior.length ? fix(sum(prior, field)) : null,
      margin, count: rows.length, participation: ratio(sales, denominator ?? sales),
      average_cost: qty ? fix(cost / qty) : null, unit_price: qty ? fix(sales / qty) : null,
      sales_ly: prior.length ? fix(priorSales) : null, qty_ly: prior.length ? fix(priorQuantity) : null,
      kg_ly: prior.length ? fix(sum(prior, 'kg')) : null, margin_dir: null,
      qty_dir: ratio(qty - priorQuantity, priorQuantity), budget: fix(budget),
      budget_margin: fix(budget * 0.32), share: ratio(sales, denominator ?? sales),
      gross_sales: fix(sales), previous: prior.length ? fix(sum(prior, field)) : null,
    };
  }

  function yearAgo(params) {
    const previous = new URLSearchParams();
    for (const [key, value] of params) {
      if (['period', 'from', 'until', 'year', 'date', 'month', 'date_from', 'date_to', 'document_date_from', 'document_date_to_exclusive'].includes(key) &&
        /^\d{4}($|-)/.test(value)) {
        previous.append(key, priorMonth(value));
      } else previous.append(key, value);
    }
    return queryRows(previous);
  }

  function totalsBy(rows, prior, field, indicator, denominator = sum(rows, 'sales')) {
    const old = group(prior, field);
    return [...group(rows, field)].map(([name, part]) => ({
      name, ...amounts(part, old.get(name), indicator, denominator),
    })).sort((a, b) => Number(b.sales) - Number(a.sales));
  }

  function daySeries(rows, key = 'quantity') {
    let cumulative = 0;
    return [...group(rows, 'date')].map(([day, items]) => {
      const quantity = sum(items, key);
      cumulative += quantity;
      return {day, latest: day, quantity: fix(quantity), month_to_date: fix(cumulative)};
    });
  }

  function selectRelated(rows, keys) {
    return Object.fromEntries([...group(rows, keys[0])].map(([name, part]) => [name, values(part, keys[1])]));
  }

  function general(params, budget = false) {
    const period = params.get('period') || defaultMonth;
    const indicator = params.get('indicator') || 'Ventas';
    const current = queryRows(params);
    const previous = yearAgo(params);
    const denominator = sum(current, 'sales');
    const sellers = totalsBy(current, previous, 'seller', indicator);
    const filterKeys = Object.fromEntries(fields.filter(key => params.has(key)).map(key => [key, params.get(key)]));
    const prior = priorMonth(period);
    const base = {
      instance_id: instance, scope: scope(period), currency: 'COP',
      indicator, filters: filterKeys, comparison_scope: scope(prior), comparison_available: previous.length > 0,
      commercial_detail: true, from: params.get('from'), until: params.get('until'),
      total: amounts(current, previous, indicator, denominator),
      sellers, seller_total: fix(denominator),
      clients: totalsBy(current, previous, 'customer', indicator).slice(0, 10),
      products: totalsBy(current, previous, 'product', indicator).slice(0, 20),
      ...interval(current),
    };
    if (budget) {
      const paths = ['business_unit', 'seller', 'customer'];
      function descend(rows, old, path = []) {
        if (path.length === paths.length) return [];
        const field = paths[path.length];
        const oldGroups = group(old, field);
        return [...group(rows, field)].map(([name, part]) => {
          const key = [...path, name];
          const references = oldGroups.get(name) ?? [];
          return {
            name, key, children: descend(part, references, key),
            ...amounts(part, references, indicator, denominator),
          };
        });
      }
      const origin = params.get('origin');
      const picks = params.getAll('pick');
      const selected = picks.length && origin ? current.filter(row => {
        const key = {sellers: 'seller', clients: 'customer', products: 'product'}[origin];
        return key ? picks.includes(row[key]) : picks.some(pick => {
          try { return JSON.parse(pick).every((name, index) => name === row[paths[index]]); } catch { return false; }
        });
      }) : current;
      return {
        ...base, total: amounts(selected, previous, indicator, denominator), options: optionData(),
        units: descend(selected, previous),
        sellers: totalsBy(selected, previous, 'seller', indicator, denominator),
        clients: totalsBy(selected, previous, 'customer', indicator, denominator).slice(0, 10),
        products: totalsBy(selected, previous, 'product', indicator, denominator).slice(0, 20),
      };
    }
    const oldUnits = group(previous, 'business_unit');
    const daily = [...group(current, 'date')].map(([day, items]) => ({
      day, ...amounts(items), quantity_by_unit: Object.fromEntries([...group(items, 'unit')].map(([unit, rows]) => [unit, fix(sum(rows, 'quantity'))])),
    }));
    return {
      ...base, daily, units: [...group(current, 'business_unit')].map(([name, part]) => {
        const old = oldUnits.get(name) ?? [];
        return {name, ...amounts(part, old, indicator, denominator), sellers: totalsBy(part, old, 'seller', indicator, denominator)};
      }).sort((a, b) => Number(b.sales) - Number(a.sales)),
    };
  }

  function familyReport(params) {
    const period = params.get('period') || defaultMonth;
    const rows = queryRows(params);
    const previous = yearAgo(params);
    const old = group(previous, 'family');
    return {
      instance_id: instance, scope: scope(period), comparison_scope: scope(priorMonth(period)),
      filters: Object.fromEntries(params), total: amounts(rows, previous),
      families: [...group(rows, 'family')].map(([name, part]) => ({
        name, ...amounts(part, old.get(name)), articles: totalsBy(part, old.get(name) ?? [], 'product'),
      })),
      rankings: {clients: totalsBy(rows, previous, 'customer').slice(0, 10),
        products: totalsBy(rows, previous, 'product').sort((a, b) => Number(b.margin) - Number(a.margin)).slice(0, 10)},
    };
  }

  function quantityCells(rows) {
    return {units: Object.fromEntries([...group(rows, 'unit')].map(([unit, part]) => [unit, amounts(part)])),
      total: amounts(rows)};
  }

  function quantityReport(params, matrix) {
    const period = params.get('period') || defaultMonth;
    const fullSelection = queryRows(params);
    const cut = [];
    for (let day = period + '-01'; day < nextMonth(period); day = shift(day, 1)) {
      if (weekday(day) === 'Tuesday') cut.push(day);
    }
    const rows = fullSelection.filter(row => cut.includes(row.date));
    const base = {instance_id: instance, scope: scope(period), units: values(rows, 'unit')};
    if (matrix) {
      return {...base, total: quantityCells(rows), missing_kg_lines: 0, families: [...group(rows, 'family')].map(([name, part]) => ({
        name, ...quantityCells(part),
        articles: [...group(part, 'product')].map(([name, items]) => ({name, ...quantityCells(items)})),
      }))};
    }
    const total = sum(rows, 'quantity');
    return {...base, cut_days: cut, volume_total: fix(total),
      volume: [...group(rows, 'unit')].map(([unit, part]) => ({
        unit, quantity: fix(sum(part, 'quantity')), share: ratio(sum(part, 'quantity'), total),
      })),
      series: cut.map(day => ({
        day, quantity: fix(sum(rows.filter(row => row.date === day), 'quantity')),
        month_to_date: fix(sum(fullSelection.filter(row => row.date <= day), 'quantity')),
      })),
    };
  }

  function selectionPath(params, name) {
    try {
      const value = JSON.parse(params.get(name));
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }

  function filterByPath(rows, path, hierarchy) {
    return rows.filter(row => path.every((name, index) => name === row[hierarchy[index]]));
  }

  function financeQuantity(params, budget) {
    const rows = queryRows(params);
    const axis = params.get('axis') || 'month';
    const path = selectionPath(params, 'path');
    const hierarchy = ['family', 'product', 'customer', 'business_unit'];
    const cross = selectionPath(params, 'focus');
    const column = (row) => {
      const month = Number(row.date.slice(5, 7));
      const dateKey = {year: row.date.slice(0, 4), quarter: Math.ceil(month / 3),
        month, day: Number(row.date.slice(8, 10))}[axis] ?? month;
      return [axis, dateKey, row.unit, axis === 'day' ? weekday(row.date) : null];
    };
    const groups = group(rows, row => JSON.stringify(column(row)));
    const cal = [...groups.keys()].sort();
    const size = 6;
    const page = Number(params.get('columns') || 0);
    const columns = cal.slice(page * size, (page + 1) * size);
    const build = (part) => ({
      total: amounts(part), cells: columns.map(key => amounts(part.filter(row => JSON.stringify(column(row)) === key))),
    });
    const active = cross[0] === 'matrix' ? filterByPath(rows, cross[1] || [], hierarchy)
      : cross[0] === 'day' ? rows.filter(row => Number(row.date.slice(8)) === Number(cross[1]))
        : cross[0] === 'weekday' ? rows.filter(row => weekday(row.date) === cross[1] && (!cross[2] || row.unit === cross[2]))
          : rows;
    const part = filterByPath(active, path, hierarchy);
    const grouped = Array.from(group(part, hierarchy[path.length]), ([name, items]) => ({
      path: [...path, name], can_expand: path.length < hierarchy.length - 1, ...build(items),
    }));
    const matrix = {...build(part), columns: columns.map(key => JSON.parse(key)), pages: Math.max(1, Math.ceil(cal.length / size)),
      rows: grouped, has_more: false, parent: path};
    const quantityField = budget ? 'quantity' : 'kg';
    const quantity = sum(active, quantityField);
    const slice = (groups) => [...groups].map(([code, items]) => ({
      code, quantity: fix(sum(items, quantityField)), share: ratio(sum(items, quantityField), quantity),
    }));
    const weekdays = group(active, row => weekday(row.date));
    const days = [...group(active, row => Number(row.date.slice(8)))].sort((a, b) => a[0] - b[0]);
    let cumulative = 0;
    const daily = days.map(([day, items]) => {
      const quantity = sum(items, quantityField);
      cumulative += quantity;
      return {day, latest: items.at(-1).date, quantity: fix(quantity), month_to_date: fix(cumulative)};
    });
    const average = daily.length ? fix(quantity / daily.length) : null;
    const references = daily.length
      ? {minimum: fix(Math.min(...daily.map(item => Number(item.quantity)))), average,
        maximum: fix(Math.max(...daily.map(item => Number(item.quantity))))}
      : {minimum: null, average: null, maximum: null};
    return {
      instance_id: instance, years, calendar, options: optionData(), matrix, branch: matrix, daily, average, references,
      volume: {value: fix(quantity), weekdays: slice(weekdays),
        units_by_weekday: Object.fromEntries([...weekdays].map(([name, part]) => [name, slice(group(part, 'unit'))]))},
      includes_retained: false, ...interval(active),
    };
  }

  function managementIntegrator(params) {
    const rows = queryRows(params).filter(row => row.business_unit === 'Integrador');
    const picked = params.getAll('pick').map(value => {
      try { return JSON.parse(value); } catch { return []; }
    });
    const cards = picked.length ? rows.filter(row => picked.some(path =>
      (!path[0] || row.customer === path[0]) && (!path[1] || row.product === path[1]))) : rows;
    return {
      instance_id: instance, view: 'management-integrator', calendar,
      options: optionData(lines.filter(row => row.business_unit === 'Integrador')),
      business: 'Integrador', total: amounts(rows), cards: {...amounts(cards), ...interval(cards)},
      rows: [...group(rows, 'customer')].map(([label, part]) => ({
        label, total: amounts(part),
        items: [...group(part, 'product')].map(([label, products]) => ({label, total: amounts(products)})),
      })),
    };
  }

  const cop = {document_currency_code: 'COP', conversion_currency_code: 'COP', local_currency_code: 'COP'};
  const metric = (value) => ({value, state: 'AVAILABLE'});
  function metricGroups(rows) {
    const data = amounts(rows);
    return {
      monetary_groups: [{context: cop, sales_net_nc: metric(data.sales), cost_nc: metric(data.cost),
        margin_ratio_of_sums: {state: 'AVAILABLE', decimal_approximation: data.margin ?? '0'}}],
      quantity_groups: [...group(rows, 'unit')].map(([code, part]) => ({
        context: {...cop, native_code: code, native_type: 'text'}, quantity_nc: metric(fix(sum(part, 'quantity'))),
      })),
    };
  }

  function legacy(endpoint, params) {
    const period = params.get('version_id')?.replace('demo-ventas-', '') || defaultMonth;
    const dateScope = scope(period);
    const options = optionData();
    const month = lines.filter(row => row.period === period);
    const hashes = Object.fromEntries(
      ['manifest_sha256', 'source_fingerprint', 'projection_contract_sha256', 'filter_contract_sha256',
        'selection_profile_sha256'].map(key => [key, 'd'.repeat(64)]),
    );
    const response_identity = {
      api_contract: 'pacific.sales.api/1', module: 'sales', instance_id: instance, source_mode: 'demo_fixture',
      dataset_id: 'demo-ventas', cohort_id: 'demo-' + period, version_id: 'demo-ventas-' + period, capture_id: 'demo-ventas',
      semantic_projection_version: 'demo-v1', selection_profile_id: 'demo_matrix', ...hashes,
    };
    const selection_profile = {id: 'demo_matrix', label: 'Matriz de demostración',
      profile_sha256: hashes.selection_profile_sha256, selector_default: 'Ventas', occurrences: month.length,
      rules: {allowed_warehouse_descriptions: options.warehouse, excluded_items: []}};
    const base = {response_identity, selection_profile, scope: dateScope};
    if (endpoint === 'context') return {...base, publication_state: 'NO_PUBLICADO', published_version: false};
    if (endpoint === 'filters') return {
      ...base, options: Object.fromEntries(Object.entries(options).map(([key, choices]) =>
        [key, choices.map(value => ({id: value, native_value: value}))])),
    };
    if (endpoint === 'cohorts') return {...base, cohorts: years.flatMap(year =>
      Array.from({length: 12}, (_, month) => scope(year + '-' + two(month + 1))))};
    const rows = queryRows(params, month);
    if (endpoint === 'series') return {
      ...base, grain: 'day', points: [...group(rows, 'date')].map(([document_date, part]) =>
        ({document_date, ...metricGroups(part)})),
    };
    if (endpoint === 'movements') {
      const size = Number(params.get('page_size') || 25), offset = Number(params.get('cursor') || 0);
      return {
        ...base, page_size: size, next_cursor: offset + size < rows.length ? String(offset + size) : null,
        items: rows.slice(offset, offset + size).map(row => ({
          document_date: row.date, document_type: row.document_type,
          document_native_id: row.id, movement_native_id: row.id, document_status: row.document_status,
          item_extension: row.product, currency_context: cop, movement_unit: row.unit,
          derived_local: {sales_net_nc: fix(row.sales), cost_nc: fix(row.cost), quantity_nc: fix(row.quantity)},
        })),
      };
    }
    const branch = params.get('parameter_selection');
    return {
      ...base, ...metricGroups(rows), counts: {
        selected_reportable_occurrences: rows.length, selected_distinct_native_movements: rows.length,
        selected_represented_headers: rows.length,
      }, executed: branch ? {...metric(fix(sum(rows, branch === 'Cantidad' ? 'quantity' : 'sales'))), branch} : null,
    };
  }

  const months = years.flatMap(year => Array.from({length: 12}, (_, month) => year + '-' + two(month + 1)));
  const financeHierarchies = {
    family: ['family', 'product', 'customer', 'unit'],
    client: ['customer', 'family', 'product', 'unit'],
    var: ['family', 'product', 'customer', 'unit'],
    business: ['business_unit', 'family', 'product', 'customer', 'unit'],
    inventory: ['inventory_type', 'family', 'product', 'customer', 'unit'],
    commission: ['seller', 'customer', 'id', 'product'],
    city: ['country', 'department', 'city', 'customer'],
    'city-unit': ['business_unit', 'family', 'product', 'customer'],
  };

  function axisKey(row, axis) {
    const year = row.period.slice(0, 4);
    if (axis === 'year') return year;
    if (axis === 'quarter') return year + '-T' + Math.ceil(Number(row.period.slice(-2)) / 3);
    if (axis === 'day') return row.date;
    return row.period;
  }

  function relatedSelection(params, rows, name, keys) {
    const picks = params.getAll(name).map(raw => {
      try { return JSON.parse(raw); } catch { return []; }
    });
    if (!picks.length) return rows;
    return rows.filter(row => picks.some(path => Array.isArray(path) &&
      path.every((value, i) => value === null || value === row[keys[i]])));
  }

  function financeMatrix(params) {
    const view = params.get('view') || 'family';
    const hierarchy = financeHierarchies[view] || financeHierarchies.family;
    const query = new URLSearchParams(params);
    const productPaths = query.getAll('item').filter(value => value !== 'all');
    query.delete('item');
    productPaths.forEach(value => query.append('items', value));
    const rows = relatedSelection(query, relatedSelection(query, queryRows(query), 'items', ['family', 'product']),
      'client_geo', ['country', 'department', 'city', 'customer']);
    const previous = relatedSelection(query, relatedSelection(query, yearAgo(query), 'items', ['family', 'product']),
      'client_geo', ['country', 'department', 'city', 'customer']);
    const axis = params.get('axis') || 'year';
    const path = selectionPath(params, 'path');
    const groups = [...group(rows, row => axisKey(row, axis)).keys()].sort();
    const size = 5;
    const page = Math.min(Math.max(0, Number(params.get('columns') || 0)), Math.max(0, Math.ceil(groups.length / size) - 1));
    const columns = groups.slice(page * size, (page + 1) * size);
    function measure(current, prior) {
      const raw = amounts(current, prior);
      const priorMargin = amounts(prior).margin;
      return {...raw, margin_dir: priorMargin === null ? null : Math.sign(Number(raw.margin) - Number(priorMargin)),
        qty_dir: prior.length ? Math.sign(sum(current, 'quantity') - sum(prior, 'quantity')) : null,
        prior: {qty: fix(sum(prior, 'quantity')), margin: priorMargin}};
    }
    function aggregate(part, comparison) {
      return {
        total: measure(part, comparison),
        cells: columns.map(key => measure(part.filter(row => axisKey(row, axis) === key),
          comparison.filter(row => axisKey(row, axis) === priorMonth(key)))),
      };
    }
    const part = filterByPath(rows, path, hierarchy);
    const old = filterByPath(previous, path, hierarchy);
    let rowsByPath = [...group(part, hierarchy[path.length])].map(([name, selected]) => ({
      path: [...path, name], ...aggregate(selected, old.filter(row => row[hierarchy[path.length]] === name)),
      can_expand: path.length + 1 < hierarchy.length,
    }));
    const sort = selectionPath(params, 'sort');
    if (sort.length) {
      const [column, metric, direction] = sort;
      const scale = direction === 'desc' ? -1 : 1;
      const at = columns.indexOf(column);
      rowsByPath = rowsByPath.sort((a, b) => scale * (metric === 'label'
        ? a.path.at(-1).localeCompare(b.path.at(-1), 'es')
        : Number((at === -1 ? a.total : a.cells[at])[metric]) - Number((at === -1 ? b.total : b.cells[at])[metric])));
    }
    const options = optionData();
    options.items = [...group(lines, 'family')].map(([family, items]) => ({family, products: values(items, 'product')}));
    options.geo_clients = parties.map(party => ['Colombia', geography[party[4]][0], party[4], party[0]]);
    return {
      instance_id: instance, view, options, calendar, payment_calendar: calendar,
      default_centers: options.center, default_business: 'Integrador',
      matrix: {...aggregate(part, old), columns, page, pages: Math.max(1, Math.ceil(groups.length / size)),
        rows: rowsByPath, parent: path, has_more: false},
      ...interval(rows), includes_retained: false,
    };
  }

  function conversion(params) {
    const chosen = params.getAll('family');
    const lower = Number(params.get('minimum') ?? 0);
    const upper = Number(params.get('maximum') ?? 1);
    const rows = products.map(([name, family, unit, factor], i) => ({
      name, family, code: 'DEMO-' + two(i + 1), factor, factors: {[unit]: fix(factor)},
    })).filter(row => row.factor >= lower && row.factor <= upper);
    const current = rows.filter(row => !chosen.length || chosen.includes(row.family));
    return {
      instance_id: instance, units: ['KG', 'UND'], cutoff: '2026-09-01', articles: current.length,
      families: values(lines, 'family'), available_families: values(rows, 'family'), bounds: {minimum: 0, maximum: 1},
      groups: [...group(current, 'family')].map(([name, part]) => ({
        name,
        subtotal: Object.assign({}, ...part.map(row => row.factors)),
        codes: part.map(row => ({code: row.code, subtotal: row.factors, articles: [row]})),
      })),
    };
  }

  function participation(params, options) {
    const from = params.get('from') || '2026-01';
    const until = params.get('until') || '2026-12';
    const scopes = months.filter(month => month >= from && month <= until).map(scope);
    const rows = queryRows(params, lines.filter(row => row.period >= from && row.period <= until));
    const indicator = params.get('indicator') || 'Ventas';
    const key = indicator === 'Cantidad' ? 'quantity' : 'sales';
    const denominator = sum(rows, key);
    const bars = (field) => [...group(rows, field)].map(([name, items]) => ({
      name, path: [name], participation: ratio(sum(items, key), denominator), margin: amounts(items).margin,
    })).sort((a, b) => Number(b.participation) - Number(a.participation));
    return {instance_id: instance, scopes, indicator, denominator: {value: fix(denominator)},
      options: optionData(rows), customer_by_type: selectRelated(rows, ['customer_type', 'customer']),
      families: options ? [] : bars('family'), products: options ? [] : bars('product')};
  }

  function directory(rows, key = 'customer_type') {
    return [...group(rows, key)].map(([type, part]) => ({type, name: type, names: values(part, 'customer')}));
  }

  function unitFamily(params) {
    const query = new URLSearchParams(params);
    const units = query.getAll('unit');
    if (units.length) {
      query.delete('unit');
      units.forEach(unit => query.append('business_unit', unit));
    }
    const rows = relatedSelection(query, queryRows(query), 'party', ['customer_type', 'customer']);
    const indicator = params.get('indicator') || 'Ventas';
    const field = indicator === 'Cantidad' ? 'quantity' : 'sales';
    const total = sum(rows, field);
    const focus = selectionPath(params, 'focus');
    const cross = focus.length ? rows.filter(row => (focus[1] === null || row.family === focus[1]) &&
      (focus[2] === null || row.product === focus[2])) : rows;
    const stats = (items) => ({value: fix(sum(items, field)), share: ratio(sum(items, field), total)});
    const families = [...group(focus[0] === 'chart' ? cross : rows, 'family')].map(([family, items]) => ({
      family, ...stats(items),
      articles: [...group(items, 'product')].map(([product, part]) => ({product, ...stats(part)})),
    }));
    const level = params.get('level') || 'family';
    const drilled = params.get('drill');
    const chart = (focus[0] === 'matrix' ? cross : rows).filter(row => !drilled || row.family === drilled);
    const options = optionData();
    options.unit = options.business_unit;
    return {
      instance_id: instance, options, directory: directory(lines), indicator, cutoff: '2024-01-01',
      periods: [...group(rows, 'period').keys()],
      matrix: {...stats(rows), families, ...interval(rows), count: rows.length},
      chart: {
        ...stats(chart),
        rows: level === 'family' ? [...group(chart, 'family')].map(([family, items]) =>
          ({family, product: null, ...stats(items)})) :
          [...group(chart, 'product')].map(([product, items]) => ({family: items[0].family, product, ...stats(items)})),
      },
    };
  }

  function budgetMatrix(params, variant) {
    const execution = variant === 'execution';
    const hierarchy = execution ? ['business_unit', 'family', 'product'] :
      ['business_unit', variant === 'family' ? 'family' : 'seller', 'customer'];
    const selected = new URLSearchParams(params);
    const defaults = months.filter(month => month.startsWith('2026'));
    if (!selected.has('period')) defaults.forEach(month => selected.append('period', month));
    const rows = relatedSelection(selected, queryRows(selected), 'party', [execution ? 'business_unit' : 'customer_type', 'customer']);
    const indicator = params.get('indicator') || 'Ventas';
    const level = params.get('level') || (execution ? 'month' : 'quarter');
    const buckets = [...group(rows, row => axisKey(row, level)).keys()].sort();
    const columns = [...buckets.map(key => ({
      key, year: key.slice(0, 4), quarter: key.includes('-T') ? Number(key.at(-1)) : null,
      month: level === 'month' ? Number(key.slice(-2)) : null,
    })), {key: 'total', year: 'Total', subtotal: true}];
    function scopeAmount(part) {
      const actual = sum(part, indicator === 'Cantidad' ? 'quantity' : 'sales');
      const budget = indicator === 'Cantidad' ? sum(part, 'quantity') * 1.08 : sum(part, 'budget');
      const sales = sum(part, 'sales');
      const margin = amounts(part).margin;
      const grossMargin = sales - sum(part, 'cost');
      return {
        sales: fix(actual), executed: fix(actual), budget: fix(variant === 'margin' ? budget * 0.34 : budget),
        fulfillment: ratio(variant === 'margin' ? grossMargin : actual, variant === 'margin' ? budget * 0.34 : budget),
        margin, budget_margin: '0.34', growth: ratio(actual - budget, budget), gross_margin: fix(grossMargin),
      };
    }
    function rowValues(part) {
      return [...buckets.map(key => scopeAmount(part.filter(row => axisKey(row, level) === key))), scopeAmount(part)];
    }
    function children(part, depth) {
      if (depth >= hierarchy.length) return [];
      return [...group(part, hierarchy[depth])].map(([name, items]) => ({
        name, cells: rowValues(items), children: children(items, depth + 1),
      }));
    }
    const focus = selectionPath(params, 'focus');
    const selectedRows = focus.length ? filterByPath(rows, focus[0], hierarchy)
      .filter(row => focus[1] === 'total' || axisKey(row, level) === focus[1]) : rows;
    const choices = {...optionData(), channel: values(lines, 'business_unit')};
    return {
      instance_id: instance, level, indicator, columns, periods: months, defaults, ...interval(rows),
      choices, available: choices, directory: directory(lines, execution ? 'business_unit' : 'customer_type'),
      expanded_units: ['Integrador'], rows: children(rows, 0), total: rowValues(rows), card: scopeAmount(selectedRows),
    };
  }



  function monthMatrix(params, endpoint) {
    const hierarchy = {
      'client-month': ['customer', 'period', 'family', 'product'],
      'finance-client-month': ['customer', 'period', 'family', 'product'],
      'budget-vendor-month': ['business_unit', 'customer_type', 'seller', 'family'],
      'budget-family-month': ['business_unit', 'customer_type', 'family', 'seller'],
    }[endpoint] || ['business_unit', 'seller', 'customer', 'family', 'product'];
    const query = new URLSearchParams(params);
    const units = query.getAll('unit');
    if (units.length) {
      query.delete('unit');
      units.forEach(unit => query.append('business_unit', unit));
    }
    const rows = relatedSelection(query, queryRows(query), 'party', ['customer_type', 'customer']);
    const previous = yearAgo(query);
    const indicator = query.get('indicator') || 'Ventas';
    const level = params.get('level') || 'month';
    const path = selectionPath(params, 'path');
    const periodList = [...group(rows, row => axisKey(row, level)).keys()].sort();
    const meta = (key) => ({
      key, year: key === 'total' ? null : key.slice(0, 4),
      quarter: level === 'quarter' ? Number(key.at(-1)) : level === 'month' ? Math.ceil(Number(key.slice(-2)) / 3) : null,
      month: level === 'month' ? Number(key.slice(-2)) : null, subtotal: key === 'total',
    });
    const columns = [...periodList.map(meta), {key: 'total', subtotal: true}];
    const field = indicator === 'Cantidad' ? 'quantity' : 'sales';
    const denominator = sum(rows, 'sales');
    const focus = selectionPath(params, 'focus');
    const active = focus[0] === 'chart' ? rows.filter(row => row.business_unit === focus[1]) : rows;
    const part = filterByPath(active, path, hierarchy);
    const old = filterByPath(previous, path, hierarchy);
    function valuesFor(periodRows, previousRows, olderRows) {
      const value = amounts(periodRows, previousRows, indicator, denominator);
      return {...value, value: value.executed, ly: value.prior, margin_ly: amounts(previousRows).margin,
        previous: olderRows.length ? fix(sum(olderRows, field)) : null};
    }
    function cells(items, prior) {
      return columns.map(({key}) => {
        if (key === 'total') return valuesFor(items, prior, []);
        const recent = items.filter(row => axisKey(row, level) === key);
        const counterpart = prior.filter(row => axisKey(row, level) === priorMonth(key));
        let last = [];
        if (level === 'month') {
          const previousDay = shift(key + '-01', -1).slice(0, 7);
          last = items.filter(row => row.period === previousDay);
        }
        return valuesFor(recent, counterpart, last);
      });
    }
    const subgroup = [...group(part, hierarchy[path.length])].map(([name, selected]) => ({
      name, path: [...path, name], children: path.length + 1 < hierarchy.length,
      cells: cells(selected, old.filter(row => row[hierarchy[path.length]] === name)),
    }));
    const options = {...optionData(), unit: values(lines, 'business_unit')};
    const chartRows = focus[0] === 'matrix' ? filterByPath(rows, focus[1], hierarchy)
      .filter(row => !focus[2] || focus[2] === 'total' || axisKey(row, level) === focus[2]) : rows;
    return {
      instance_id: instance, options, directory: directory(lines), calendar, indicator, columns, count: rows.length,
      matrix: {rows: subgroup, total: cells(part, old), has_more: false},
      chart: {total: fix(sum(chartRows, field)), rows: [...group(chartRows, 'business_unit')].map(([name, items]) => ({
        name, value: fix(sum(items, field)), share: ratio(sum(items, field), sum(chartRows, field)),
      }))},
      ...interval(rows), includes_cutoff: false,
    };
  }

  function commercialStatus(params, endpoint) {
    const byProduct = endpoint.endsWith('product-status');
    const field = byProduct ? 'product' : 'customer';
    const listQuery = new URLSearchParams(params);
    const unit = listQuery.getAll('unit');
    const statuses = listQuery.getAll('status');
    listQuery.delete('unit');
    listQuery.delete('status');
    unit.forEach(name => listQuery.append('business_unit', name));
    const rows = relatedSelection(listQuery, queryRows(listQuery), 'party', ['customer_type', 'customer']);
    const options = {...optionData(), unit: values(lines, 'business_unit'), status: ['Activo', 'En seguimiento', 'Inactivo']};
    const last = '2026-09-30';
    const windows = [0, 1, 2].map(index => [shift(last, -(30 * (index + 1) - 1)), shift(last, -30 * index)]);
    const table = [...group(rows, field)].map(([name, items], index) => ({
      name, code: 'DEMO-' + two(index + 1), status: options.status[index % options.status.length],
      sales: windows.map(([first, last]) => fix(sum(items.filter(row => row.date >= first && row.date <= last), 'sales'))),
    }));
    const bucket = params.get('focus_status');
    const picked = params.get(byProduct ? 'focus_code' : 'focus_name');
    const subset = table.filter(row => !statuses.length || statuses.includes(row.status));
    const active = subset.filter(row => !bucket || row.status === bucket);
    const stats = [...group(subset, 'status')].map(([name, part]) => ({
      name, count: part.length, highlight: picked && part.some(row => picked === row.name || picked === row.code) ? 1 : 0,
    }));
    return {
      instance_id: instance, cutoff: last, data_through: last, reference: last, options,
      directory: directory(lines), windows, rows: active,
      totals: windows.map((_, index) => fix(active.reduce((total, row) => total + Number(row.sales[index]), 0))),
      counts: stats, chart: stats, total_products: subset.length, total_customers: subset.length,
    };
  }

  function managementSummary(params) {
    const query = new URLSearchParams(params);
    const unit = query.getAll('unit');
    query.delete('unit');
    unit.forEach(value => query.append('business_unit', value));
    const rows = queryRows(query);
    const path = selectionPath(params, 'path');
    const hierarchy = ['business_unit', 'customer', 'product'];
    const selected = filterByPath(rows, path, hierarchy);
    const rankPicks = params.getAll('rank');
    const cards = rankPicks.length ? rows.filter(row => rankPicks.includes(row.customer)) : rows;
    return {
      instance_id: instance, view: 'management-summary', calendar, options: {...optionData(), unit: values(lines, 'business_unit')},
      cards: {...amounts(cards), ...interval(cards)}, ranking: totalsBy(rows, [], 'customer').slice(0, 10),
      matrix: {total: amounts(selected), has_more: false, rows: [...group(selected, hierarchy[path.length])].map(([name, part]) => ({
        path: [...path, name], expandable: path.length + 1 < hierarchy.length, ...amounts(part),
      }))},
    };
  }

  function managementFamily(params, endpoint) {
    const query = new URLSearchParams(params);
    const unit = query.getAll('unit');
    query.delete('unit');
    unit.forEach(value => query.append('business_unit', value));
    const rows = queryRows(query);
    const previous = yearAgo(query);
    const level = params.get('axis') || params.get('level') || 'month';
    const page = Math.max(0, Number(params.get('page') || 0));
    const path = selectionPath(params, 'path');
    const hierarchy = ['business_unit', 'family', 'product', 'customer'];
    const selected = filterByPath(rows, path, hierarchy);
    const before = filterByPath(previous, path, hierarchy);
    const ranges = [...group(rows, row => axisKey(row, level)).keys()].sort();
    const size = 6;
    const columns = [...ranges.slice(page * size, (page + 1) * size), 'total'];
    const valuesFor = (part, old) => columns.map(key => {
      const yearOld = key === 'total' ? old : old.filter(row => axisKey(row, level) === priorMonth(key));
      return amounts(key === 'total' ? part : part.filter(row => axisKey(row, level) === key), yearOld);
    });
    return {
      instance_id: instance, view: endpoint, calendar, options: {...optionData(), unit: values(lines, 'business_unit')},
      cards: {...amounts(rows), first: rows[0]?.date ?? calendar[0], last: rows.at(-1)?.date ?? calendar[1]},
      cards_year: params.get('year') || '2026', clients: totalsBy(rows, previous, 'customer').slice(0, 10),
      products: totalsBy(rows, previous, 'product').slice(0, 10),
      matrix: {columns, page, pages: Math.max(1, Math.ceil(ranges.length / size)), total: valuesFor(selected, before),
        has_more: false, rows: [...group(selected, hierarchy[path.length])].map(([name, part]) => ({
          path: [...path, name], can_expand: path.length + 1 < hierarchy.length, 
          cells: valuesFor(part, before.filter(row => row[hierarchy[path.length]] === name)),
        }))},
    };
  }



  function ranking(params, endpoint) {
    const rows = queryRows(params);
    const selectedYears = params.getAll('year').filter(item => years.includes(item));
    const availableYears = selectedYears.length ? selectedYears : years;
    const value = (part) => fix(sum(part, 'sales'));
    const totals = (part) => Object.fromEntries([
      ...availableYears.map(year => [year, value(part.filter(row => row.period.startsWith(year)))]),
      ['total', value(part)],
    ]);
    const scores = (field) => {
      const result = [...group(rows, field)].map(([name, items]) => ({name, values: totals(items)}));
      for (const periods of ['total', ...availableYears]) {
        const rank = [...result].sort((a, b) => Number(b.values[periods]) - Number(a.values[periods]));
        let place = 1;
        for (const [index, item] of rank.entries()) {
          const raw = item.values[periods];
          if (index && raw !== rank[index - 1].values[periods].sales) place = index + 1;
          item.values[periods] = {rank: place, sales: raw};
        }
      }
      return result.sort((a, b) => a.values.total.rank - b.values.total.rank);
    };
    const visualize = selectionPath(params, 'visual');
    const visualRows = visualize.length ? rows.filter(row => {
      if (visualize[0] === 'family-sales') return row.family === visualize[1] && (!visualize[2] || row.customer === visualize[2]);
      return row[visualize[0]] === visualize[1];
    }) : rows;
    const seriesFrom = (part) => Object.fromEntries(['month', 'quarter', 'semester'].map(scale => [
      scale, Object.fromEntries([...group(part, row => {
        const month = Number(row.period.slice(-2));
        if (scale === 'month') return row.period;
        return row.period.slice(0, 4) + '-' + Math.ceil(month / (scale === 'quarter' ? 3 : 6));
      })].map(([name, found]) => [name, value(found)])),
    ]));
    const details = params.get('detail');
    const familyRows = (part) => [...group(part, 'family')].map(([name, items]) => ({name, values: totals(items)}));
    return {
      instance_id: instance, view: endpoint, years: availableYears, options: optionData(), centers: {},
      customers_by_type: selectRelated(lines, ['customer_type', 'customer']), periods: values(rows, 'period'),
      total: value(rows), total_by_year: totals(rows), seller: params.get('seller'), filters: Object.fromEntries(params),
      rankings: endpoint.endsWith('options') ? {} : {customer: scores('customer'), family: scores('family')},
      family_sales: familyRows(visualRows), series: seriesFrom(rows), visual: visualize.length ? visualize : null,
      visual_period: params.get('visual_period'), series_focus: visualize.length ? seriesFrom(visualRows) : null,
      detail: {rows: [...group(rows.filter(row => row.family === details), 'customer')]
        .map(([name, part]) => ({name, values: totals(part)}))},
    };
  }

  function pareto(params) {
    const selected = new URLSearchParams(params);
    for (const state of params.getAll('state')) selected.append('status', state);
    const rows = queryRows(selected);
    const total = sum(rows, 'sales');
    const ranked = [...group(rows, 'customer')].map(([name, items]) => ({
      name, items, sales: sum(items, 'sales'), unit: items[0].business_unit,
    })).sort((a, b) => b.sales - a.sales);
    let running = 0;
    const clients = ranked.map(({name, items, sales, unit}) => {
      running += sales;
      return {name, unit, sales: fix(sales), accumulated: fix(running),
        share: ratio(sales, total), cumulative: ratio(running, total), abc: running <= total * .8 ? 'A' : running <= total * .95 ? 'B' : 'C',
        from: items[0]?.date ?? null, until: items.at(-1)?.date ?? null};
    });
    return {
      instance_id: instance, company: 1, model: 'demo-fixture', years, options: {...optionData(), state: ['Activo']},
      rows: clients, periods: values(rows, 'period'), from: rows[0]?.date ?? null, until: rows.at(-1)?.date ?? null,
      dimension_cutoff: '2026-09-30', customers_with_sales: clients.length,
      total: {sales: fix(total), share: total ? '1' : null, accumulated: fix(total), cumulative: total ? '1' : null,
        abc: '', unit: '', from: rows[0]?.date ?? null, until: rows.at(-1)?.date ?? null},
    };
  }

  function prevention(params, details) {
    const selection = new URLSearchParams(params);
    const unit = selection.getAll('unit');
    selection.delete('unit');
    unit.forEach(name => selection.append('business_unit', name));
    for (const doc of params.getAll('kind')) selection.append('document_type', doc);
    for (const state of params.getAll('state')) selection.append('status', state);
    const rows = queryRows(selection).filter(row => (!params.has('day') || row.date === params.get('day')) &&
      (!params.has('document') || row.id === params.get('document')));
    if (details) {
      const key = params.has('document') ? 'product' : params.has('day') ? 'id' : 'date';
      return {instance_id: instance, total: fix(sum(rows, 'sales')), rows: [...group(rows, key)]
        .map(([name, items]) => ({name, sales: fix(sum(items, 'sales'))}))};
    }
    const reference = rows.at(-1)?.date || '2026-12-31';
    const distance = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
    const timing = (part) => {
      const first = part[0]?.date, last = part.at(-1)?.date;
      const orders = new Set(part.map(row => row.id)).size;
      const days = last ? distance(last, reference) : null;
      const average = orders > 1 ? distance(first, last) / (orders - 1) : null;
      return {last, orders, days, average, lag: days !== null && average !== null ? days - average : null,
        sales: fix(sum(part, 'sales'))};
    };
    return {
      instance_id: instance, customers: [...group(rows, 'customer')].map(([name, items]) => ({name, ...timing(items)})),
      total: timing(rows), options: {...optionData(), unit: values(lines, 'business_unit'),
        kind: values(lines, 'document_type'), state: ['Activo']},
      years, from: rows[0]?.date ?? null, until: rows.at(-1)?.date ?? null, reference,
      supplement_in_selection: false,
    };
  }

  function participationSet(rows, fields, indicator) {
    const value = (items) => sum(items, indicator === 'qty' ? 'quantity' : 'sales');
    return [...group(rows, row => JSON.stringify(fields.map(key => row[key])))].map(([key, items]) => {
      const path = JSON.parse(key);
      return {name: path.at(-1), path, participation: ratio(value(items), value(rows)),
        margin: amounts(items).margin, ...interval(items)};
    }).sort((a, b) => Number(b.participation) - Number(a.participation));
  }

  function managementParticipation(params, monthly = false) {
    const units = params.getAll('unit');
    const query = new URLSearchParams(params);
    query.delete('unit');
    units.forEach(name => query.append('business_unit', name));
    const detail = selectionPath(params, 'detail');
    const rows = queryRows(query).filter(row => (!params.has('parent') || params.get('parent') === row.family) &&
      (!detail[0] || row.family === detail[0]) && (!detail[1] || row.product === detail[1]) &&
      (!params.has('article') || row.product === params.get('article')));
    const level = params.get('level');
    const fields = level === 'articles' ? ['product'] : ['expanded', 'branch'].includes(level) ? ['family', 'product'] : ['family'];
    const stats = (part) => ({...amounts(part), ...interval(part)});
    if (monthly) {
      const makeRow = (part, path) => ({
        path, total: stats(part), cells: Object.fromEntries([...group(part, 'period')].map(([period, group]) => [period, stats(group)])),
      });
      return {
        instance_id: instance, view: 'management-participation-monthly', total: stats(rows), window: calendar,
        families: values(rows, 'family'), article: params.get('article'), months: makeRow(rows, []).cells,
        rows: [...group(rows, 'family')].map(([family, items]) => ({
          ...makeRow(items, [family]), items: [...group(items, 'product')].map(([name, products]) => makeRow(products, [family, name])),
        })),
      };
    }
    return {
      instance_id: instance, view: 'management-participation', period: interval(rows), base: amounts(rows),
      calendar, options: {...optionData(), unit: values(lines, 'business_unit')}, cards: stats(rows),
      rows: participationSet(rows, fields, 'sales'),
    };
  }

  function budgetParticipation(params) {
    const rows = queryRows(params);
    const indicator = params.get('indicator') || 'qty';
    const levels = {item: ['product'], customers: ['customer'], pairs: ['product', 'customer']};
    const level = Object.hasOwn(levels, params.get('level')) ? params.get('level') : 'item';
    const parent = params.get('parent') || params.get('product');
    const family = params.get('detail') || params.get('family_pick') || params.get('family_detail');
    const visible = rows.filter(row => (!parent || row.product === parent) && (!family || row.family === family));
    const chosenFamilies = params.getAll('focus_family');
    const chosenItems = relatedSelection(params, visible, 'focus_item', levels[level]);
    const families = participationSet(chosenItems, ['family'], indicator);
    const items = participationSet(visible.filter(row => !chosenFamilies.length || chosenFamilies.includes(row.family)), levels[level], indicator);
    const offset = Number(params.get('offset') || 0), size = 20;
    return {
      instance_id: instance, view: 'budget-participation', company: 1, options: optionData(),
      period: interval(visible), families, level, parent,
      active_family: family, active_item: parent, business: params.get('business'), seller: params.get('seller'),
      items: {rows: items.slice(offset, offset + size), size, total: items.length, offset},
    };
  }

  function budgetParticipationMonthly(params) {
    const rows = queryRows(params);
    const labels = {document: 'customer', branch: 'warehouse', family: 'family', product: 'product'};
    const rowAxis = params.get('row_axis') || 'document', columnAxis = params.get('column_axis') || 'month';
    const chartAxis = params.get('chart_axis') || 'month';
    const hierarchy = Object.values(labels).slice(Object.keys(labels).indexOf(rowAxis));
    const path = selectionPath(params, 'path');
    const display = filterByPath(rows, path, hierarchy);
    const allPeriods = values(rows.map(row => ({value: axisKey(row, columnAxis)})), 'value');
    const offset = Number(params.get('offset') || 0), columnOffset = Number(params.get('column_offset') || 0);
    const size = 24, columnSize = 8;
    const periods = allPeriods.slice(columnOffset, columnOffset + columnSize);
    const stats = (part) => ({...amounts(part), ...interval(part)});
    const cells = (part) => Object.fromEntries(periods.map(period =>
      [period, stats(part.filter(row => axisKey(row, columnAxis) === period))]));
    const groups = [...group(display, hierarchy[path.length])].map(([name, items]) => ({
      path: [...path, name], cells: cells(items), total: stats(items),
      children: path.length + 1 < hierarchy.length, has_children: path.length + 1 < hierarchy.length,
    }));
    const chart = [...group(rows, row => chartAxis === 'family' ? row.family : axisKey(row, chartAxis))]
      .map(([name, part]) => ({...stats(part), period: chartAxis === 'family' ? null : name,
        family: chartAxis === 'family' ? name : null}));
    return {
      instance_id: instance, company: 1, view: 'budget-participation-monthly', row_axis: rowAxis,
      column_axis: columnAxis, chart_axis: chartAxis, path, chart, window: calendar, period: interval(rows),
      context: Object.fromEntries(params), total: stats(rows), matrix_total: stats(display), column_totals: cells(display),
      columns: {rows: periods, total: allPeriods.length, size: columnSize, offset: columnOffset},
      matrix: {rows: groups.slice(offset, offset + size), total: groups.length, size, offset},
    };
  }

  function budgetParticipationDocuments(params) {
    const fields = Object.fromEntries(params);
    const all = queryRows(params).filter(row => (!params.has('selected_family') || row.family === params.get('selected_family')));
    const documentPick = selectionPath(params, 'document_pick')[1];
    const items = all.filter(row => (!params.has('family_pick') || row.family === params.get('family_pick')) &&
      (!documentPick || row.id === documentPick) && (!params.has('kind') || row.document_type === params.get('kind')) &&
      (!params.has('kind_business') || row.business_unit === params.get('kind_business')));
    const withMoney = (part) => ({
      ...amounts(part), gross: fix(sum(part, 'sales')), discount: '0.0000', tax: '0.0000',
    });
    const total = withMoney(items);
    const offset = Number(params.get('offset') || 0), size = 20;
    return {
      instance_id: instance, company: 1, view: 'budget-participation-documents', period: interval(items), total,
      scope_total: withMoney(all), family_total: withMoney(all), family: fields.selected_family || fields.family || 'Todas',
      business: fields.business || 'Todas', seller: fields.seller ?? null, sort: ['day', 'asc'],
      type_children: Object.fromEntries([...group(all, 'document_type')].map(([kind, part]) =>
        [kind, [...group(part, 'business_unit')].map(([name, groups]) => ({name, ...withMoney(groups)}))])),
      types: [...group(all, 'document_type')].map(([name, part]) => ({name, ...withMoney(part)})),
      families: [...group(all, 'family')].map(([name, part]) => ({name, ...withMoney(part)})),
      documents: {
        size, offset, total: items.length,
        rows: items.slice(offset, offset + size).map(row => ({
          kind: row.document_type, consecutive: row.id, day: row.date, business: row.business_unit,
          document: row.customer, item: row.product, description: row.product, unit: row.unit, seller: row.seller,
          ...amounts([row]), gross: fix(row.sales), discount: '0.0000', tax: '0.0000',
        })),
      },
    };
  }



  const routes = {
    general,
    'budget-summary': (params) => general(params, true),
    family: familyReport,
    'sales-family': familyReport,
    quantity: quantityReport,
    'quantity-matrix': (params) => quantityReport(params, true),
    'finance-quantity': financeQuantity,
    'budget-quantity': (params) => financeQuantity(params, true),
    'management-integrator': managementIntegrator,
    'finance-matrix': financeMatrix,
    'finance-city': financeMatrix,
    'finance-inventory': financeMatrix,
    'finance-commissions': financeMatrix,
    'factor-conversion': conversion,
    'participation': participation,
    'participation-options': (params) => participation(params, true),
    'unit-family': unitFamily,
    'budget-unit-family': unitFamily,
    'management-budget-execution': (params) => budgetMatrix(params, 'execution'),
    'budget-sales': (params) => budgetMatrix(params, 'sales'),
    'budget-family': (params) => budgetMatrix(params, 'family'),
    'budget-margin': (params) => budgetMatrix(params, 'margin'),
    'management-summary': managementSummary,
    'management-participation': managementParticipation,
    'management-participation/monthly': (params) => managementParticipation(params, true),
    'budget-participation': budgetParticipation,
    'budget-participation/monthly': budgetParticipationMonthly,
    'budget-participation/sales': budgetParticipationDocuments,
    'pareto': pareto,
    'budget-pareto': pareto,
  };

  window.pacificDemoSalesData = Object.freeze({
    lines, parties, products, months, years, calendar, instance, defaultMonth, scope, queryRows, group, amounts,
    totalsBy, daySeries, selectRelated, selectionPath, filterByPath, relatedSelection, directory, optionData, interval,
    yearAgo, nextMonth, priorMonth, axisKey, weekday, shift, sum, values, ratio, fix, two,
  });
  window.pacificDemo.register('ventas', (path, params) => {
    if (!path.startsWith(prefix)) return undefined;
    const endpoint = path.slice(prefix.length);
    if (Object.hasOwn(routes, endpoint)) return routes[endpoint](params);
    if (/^(?:budget-)?ranking(?:-options)?$/.test(endpoint)) return ranking(params, endpoint);
    if (/^(?:budget-|management-)?prevention(?:-detail)?$/.test(endpoint)) return prevention(params, endpoint.endsWith('-detail'));
    if (['month-to-month','client-month','finance-client-month','budget-month','budget-vendor-month','budget-family-month'].includes(endpoint)) {
      return monthMatrix(params, endpoint);
    }
    if (['management-family', 'budget-sales-family'].includes(endpoint)) return managementFamily(params, endpoint);
    if (/^(?:|budget-|management-)(?:client|product)-status$/.test(endpoint)) return commercialStatus(params, endpoint);
    if (['context', 'filters', 'series', 'summary', 'movements', 'cohorts'].includes(endpoint)) return legacy(endpoint, params);
    const period = params.get('period') || defaultMonth;
    const rows = queryRows(new URLSearchParams({period}));
    if (endpoint === 'customer-types') return {instance_id: instance, period, customer_by_type: selectRelated(rows, ['customer_type', 'customer'])};
    if (['general-options', 'quantity-options', 'family-options', 'sales-family-options', 'comparatives-options'].includes(endpoint)) {
      return {
        instance_id: instance, period, scope: scope(period), options: optionData(rows), labels: {},
        customer_by_type: selectRelated(rows, ['customer_type', 'customer']),
        products_by_family: selectRelated(rows, ['family', 'product']),
      };
    }
    return undefined;
  });
})();

