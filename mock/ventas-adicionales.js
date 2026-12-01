'use strict';

(() => {
  const {
    instance, lines, years, calendar, queryRows, group, sum, values, fix, directory,
    interval, shift, products, yearAgo, amounts, totalsBy, selectRelated,
  } = window.pacificDemoSalesData;
  const prefix = '/api/v1/sales/';
  const cutoff = '2026-09-30';
  const meta = {instance_id: instance, source: 'demo_sample', company: 1};
  const dateAge = ['0. Corriente', '1-30', '31-60', '61-90', '91 o más'];
  const clients = [...group(lines, 'customer').values()].map(part => part[0]);
  const warehouses = values(lines, 'warehouse');
  const filters = new Map([
    ['seller', 'seller'], ['customer', 'customer'], ['city', 'city'], ['unit', 'business_unit'],
  ]);
  function selected(params, key, value) {
    const wanted = params.getAll(key).filter(item => item !== '*' && item !== 'all' && item !== '');
    return !wanted.length || wanted.includes(value);
  }

  function parse(params, name) {
    return params.has(name) ? JSON.parse(params.get(name)) : null;
  }

  function groupedFilter(params, part, key, fields) {
    const picks = params.getAll(key).map(value => JSON.parse(value));
    return picks.length ? part.filter(row => picks.some(path =>
      path.every((value, i) => value === null || row[fields[i]] === value))) : part;
  }

  function salesSelection(params) {
    const query = new URLSearchParams(params);
    for (const unit of query.getAll('unit')) query.append('business_unit', unit);
    query.delete('unit');
    return groupedFilter(query, queryRows(query), 'party', ['customer_type', 'customer']);
  }

  function cityMap(params) {
    const rows = salesSelection(params);
    const indicator = params.get('indicator') || 'Ventas';
    const metric = indicator === 'Ventas' ? 'sales' : 'quantity';
    const focus = parse(params, 'focus');
    const levels = ['country', 'department', 'city', 'customer'];
    const id = part => JSON.stringify(levels.slice(0, 3).map(key => part[key]));
    const filtered = !focus ? rows : rows.filter(row => {
      if (focus[0] === 'legend') return row.customer === focus[1];
      if (focus[0] === 'map') return id(row) === focus[1];
      return focus[1].every((value, i) => row[levels[i]] === value);
    });
    function tree(part, path) {
      const by = levels[path.length];
      return {path, value: fix(sum(part, metric)),
        children: by ? [...group(part, by)].map(([name, rows]) => tree(rows, [...path, name])) : []};
    }
    function customers(part) {
      return [...group(part, 'customer')].map(([customer, items]) => ({customer, value: fix(sum(items, metric))}));
    }
    return {
      instance_id: instance,
      ...interval(filtered),
      options: {year: years, ...Object.fromEntries([...filters, ['center', 'operating_center'],
        ['warehouse', 'warehouse']].map(([name, key]) => [name, values(lines, key)]))},
      directory: directory(lines), indicator, matrix: tree(filtered, []),
      map: {
        legend: customers(rows),
        places: [...group(focus?.[0] === 'legend' ? rows : filtered, id)].map(([key, items]) => {
          const {lon, lng, lat} = items[0];
          return {id: key, path: JSON.parse(key), value: fix(sum(items, metric)),
            coordinates: [lon ?? lng, lat], customers: customers(items)};
        }),
      },
    };
  }

  function rotation(params, variant) {
    const focus = parse(params, 'focus');
    const query = new URLSearchParams(params);
    if (!query.has('year') && !query.has('date')) query.set('year', '2026');
    const sales = salesSelection(query);
    const reference = interval(sales).last ?? cutoff;
    const annual = shift(reference, -364);
    const sixMonths = shift(reference, -181);
    const stockWarehouses = warehouses.filter(name => selected(params, 'stock_warehouse', name));
    const scoped = focus ? sales.filter(row => focus[0] === 'chart' ? row.customer === focus[1] :
      row.product === focus[1] && (!focus[2] || row.unit === focus[2]) &&
      (!focus[3] || row.warehouse === focus[3])) : sales;
    function stockTotals(available) {
      const totals = Object.fromEntries(stockWarehouses.map(warehouse => [
        warehouse, available.reduce((total, product) => total + product.warehouses[warehouse], 0),
      ]));
      return {totals, total: Object.values(totals).reduce((a, b) => a + b, 0)};
    }
    const productOptions = products.map(([product]) => product);
    const stock = products.flatMap(([name, family, unit], productIndex) => {
      if (!selected(params, 'product', name) || !selected(params, 'family', family)) return [];
      if (focus?.[0] !== 'chart' && focus?.[1] && focus[1] !== name) return [];
      const warehouseStock = Object.fromEntries(stockWarehouses.map((warehouse, index) => [
        warehouse, 1480 + productIndex * 2200 + index * 460,
      ]));
      const total = Object.values(warehouseStock).reduce((subtotal, n) => subtotal + n, 0);
      return [{name, units: [{unit, warehouses: warehouseStock, total}], warehouses: warehouseStock, total}];
    });
    function cover(part, available) {
      const year = sum(part.filter(row => row.date >= annual && row.date <= reference), 'quantity');
      const semester = sum(part.filter(row => row.date >= sixMonths && row.date <= reference), 'quantity');
      const average = year / 12;
      const minimum = average * 0.75, maximum = average * 2;
      return {year, semester, average, available, minimum, maximum,
        level: available < minimum ? 0 : available <= maximum ? 1 : 2,
        coverage: average > 0 ? available / average : 'Sin ventas'};
    }
    const totals = stockTotals(stock);
    const picked = stock.map(({name, total}) => ({name, ...cover(scoped.filter(row => row.product === name), total)}));
    picked.sort((a, b) => (variant === 'finance' ? 1 : -1) *
      ((Number(a.coverage) || 0) - (Number(b.coverage) || 0)));
    return {
      instance_id: instance, ...interval(scoped), cutoff: reference, reference,
      year_window: [annual, reference], semester_window: [sixMonths, reference],
      options: {year: years, family: values(lines, 'family'), center: values(lines, 'operating_center'),
        unit: values(lines, 'business_unit'), warehouse: warehouses, product: productOptions,
        client: values(lines, 'customer'), stock_warehouse: warehouses},
      directory: directory(lines), calendar,
      matrix: {warehouses: stockWarehouses, products: stock, ...totals},
      table: picked, totals: cover(scoped, totals.total),
      chart: [...group(sales, 'customer')].map(([name, part]) => ({
        name, quantity: fix(sum(part, 'quantity')),
        highlight: focus ? fix(sum(scoped.filter(row => row.customer === name), 'quantity')) : null,
      })),
    };
  }

  const creditDocuments = clients.flatMap((client, index) => [7, 24, 46, 75, 103].map((delay, order) => {
    const days = order === 0 ? 0 : delay + index;
    const due = shift(cutoff, order === 0 ? 9 + index : -days);
    return {
      ...client, days, due, terms: order % 2 ? '45 días' : '30 días',
      opened: shift(due, -30),
      document: 'CX-DEMO-' + String((index + 1) * 100 + order + 1),
      branch: 'Sucursal Demo ' + client.city,
      balance: 580000 + index * 420000 + order * 141500,
      credit: 22000000 + index * 3300000,
      type: order === 4 ? 'Cuota' : 'Factura',
      age: dateAge[days === 0 ? 0 : Math.min(4, Math.ceil(days / 30))],
    };
  }));

  function receivables(path, params) {
    const view = params.get('view') || 'ventas';
    const source = {...meta, view};
    const amountBounds = {balance_min: '', balance_max: '', credit_min: '', credit_max: ''};
    if (path.endsWith('-options')) {
      return {
        ...source,
        bounds: {from: '2026-05-01', until: '2026-11-30', ...amountBounds},
        options: {age: dateAge, terms: values(creditDocuments, 'terms'), type: values(creditDocuments, 'type'),
          ...Object.fromEntries([...filters].map(([key, field]) => [key, values(creditDocuments, field)]))},
        segments: [...group(creditDocuments, 'customer_type')].map(([group, part]) =>
          ({group, customers: values(part, 'customer')})),
      };
    }
    const selectedRows = groupedFilter(params, creditDocuments.filter(row =>
      [...filters, ['age', 'age'], ['terms', 'terms'], ['type', 'type']].every(([key, field]) =>
        selected(params, key, row[field])) &&
      (!params.get('from') || row.due >= params.get('from')) &&
      (!params.get('until') || row.due <= params.get('until')) &&
      Object.keys(amountBounds).every(key => {
        const [field, bound] = key.split('_');
        const limit = params.get(key);
        return !limit || (bound === 'min' ? row[field] >= Number(limit) : row[field] <= Number(limit));
      })
    ), 'segment', ['customer_type', 'customer']);
    const hierarchy = ['customer', 'branch', 'document', 'opened', 'due', 'days'];
    if (params.get('root') !== 'customer') hierarchy.unshift('seller');
    const cross = parse(params, 'cross');
    const visible = !cross ? selectedRows : selectedRows.filter(row => {
      if (cross.age && row.age !== cross.age || cross.customer && row.customer !== cross.customer) return false;
      if (!cross.path) return true;
      const order = cross.visual === 'documents' ? ['document', 'opened', 'due'] : hierarchy;
      return cross.path.every((value, i) => String(row[order[i]]) === String(value));
    });
    const pathValues = params.getAll('path');
    const matrixRows = visible.filter(row => pathValues.every((label, i) => String(row[hierarchy[i]]) === label));
    const bucket = (part) => ({
      balance: sum(part, 'balance'),
      ages: Object.fromEntries([...group(part, 'age')].map(([age, records]) => [age, sum(records, 'balance')])),
    });
    const rows = pathValues.length < hierarchy.length ?
      [...group(matrixRows, hierarchy[pathValues.length])].map(([label, part]) =>
        ({label: String(label), expandable: pathValues.length + 1 < hierarchy.length, ...bucket(part)})) : [];
    const pageSize = 16;
    const page = Math.max(1, Number(params.get('page')) || 1);
    const summary = bucket(selectedRows);
    const {balance, ages} = bucket(visible);
    const current = ages[dateAge[0]] || 0;
    const credit = [...group(visible, 'customer').values()].reduce((total, part) => total + part[0].credit, 0);
    return {
      ...source, cutoff, refreshed: cutoff, count: visible.length,
      cards: {balance, current, late: balance - current, credit, available: credit - balance,
        current_ratio: balance ? current / balance : null, late_ratio: balance ? (balance - current) / balance : null},
      client: params.get('customer') || null, city: params.get('city') || null,
      summary, matrix: rows, rows, matrix_total: bucket(visible),
      by_seller: Object.fromEntries([...group(selectedRows, 'seller')].map(([seller, part]) => [seller, bucket(part)])),
      top: [...group(visible, 'customer')].map(([name, part]) => ({name, customer: name, balance: sum(part, 'balance')}))
        .sort((a, b) => b.balance - a.balance).slice(0, 10),
      documents: visible.slice((page - 1) * pageSize, page * pageSize),
      document_count: visible.length, document_total: {balance, days: null}, page, page_size: pageSize,
    };
  }

  function accountClients(path, params) {
    if (path.endsWith('-options')) {
      return {...meta,
        options: {type: values(clients, 'customer_type'), customer: values(clients, 'customer'), state: ['Activo', 'Inactivo']},
        customer_by_type: selectRelated(clients, ['customer_type', 'customer'])};
    }
    const picked = parse(params, 'cross');
    const attributes = ['country', 'department', 'city'];
    const selectedRows = clients.filter(row => selected(params, 'state', 'Activo') &&
      selected(params, 'type', row.customer_type) &&
      ['seller', 'customer'].every(key => selected(params, key, row[key]) && (!picked?.[key] || row[key] === picked[key])) &&
      (!picked?.location || picked.location.every((value, index) => row[attributes[index]] === value)));
    const sellers = [...group(selectedRows, 'seller')];
    function geographic(depth) {
      const key = row => JSON.stringify(attributes.slice(0, depth).map(field => row[field]));
      const all = [...group(selectedRows, key)];
      return {
        columns: all.map(([label]) => JSON.parse(label)),
        rows: sellers.map(([name, items]) =>
          ({name, total: items.length, values: all.map(([label]) => items.filter(row => key(row) === label).length || null)})),
        totals: all.map(([, items]) => items.length),
        total: selectedRows.length,
      };
    }
    return {
      ...meta, captured_on: cutoff, branch_count: selectedRows.length,
      cards: {countries: values(selectedRows, 'country').length, cities: values(selectedRows, 'city').length,
        sellers: sellers.length, customers: selectedRows.length},
      geography: {country: geographic(1), region: geographic(2), city: geographic(3)},
      directory: sellers.map(([name, part]) => ({name, customers: values(part, 'customer')})),
      sellers: sellers.map(([name, part]) => ({name, count: part.length})),
    };
  }

  function exportGeneral(params) {
    const part = queryRows(params);
    const prior = yearAgo(params);
    const indicator = params.get('indicator') || 'Ventas';
    const columns = ['Unidad de negocio', 'Ejecutado LY', 'Ejecutado', 'Costo', 'Margen', 'Participación'];
    const valueColumns = row => [row.prior, row.executed, row.cost, row.margin, row.participation]
      .map(value => value === null ? '' : Number(value));
    const rows = [columns, ...totalsBy(part, prior, 'business_unit', indicator)
      .map(row => [row.name, ...valueColumns(row)]), ['Total', ...valueColumns(amounts(part, prior, indicator))]];
    return window.pacificDemoWorkbook('Ejecutado por unidad', rows);
  }

  window.pacificDemo.register('ventas-adicionales', (path, params) => {
    if (!path.startsWith(prefix)) return undefined;
    const endpoint = path.slice(prefix.length);
    if (endpoint === 'city-map') return cityMap(params);
    if (endpoint.endsWith('inventory-rotation')) return rotation(params, endpoint.replace('-inventory-rotation', ''));
    if (/(?:^|-)receivables(?:-options)?$/.test(endpoint)) return receivables(endpoint, params);
    if (/(?:^|-)account-clients(?:-options)?$/.test(endpoint)) return accountClients(endpoint, params);
    if (endpoint === 'general.xlsx') return exportGeneral(params);
    return undefined;
  });
})();

