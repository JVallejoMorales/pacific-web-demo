(() => {
  'use strict';

  const publishedPurchases = '/pacific-web-demo/compras/dim/';
  if (location.pathname === '/pacific-web-demo/' && publishedPurchases) {
    location.replace(publishedPurchases);
    return;
  }

  const sidebar = document.getElementById('sidebar');
  const nav = sidebar.querySelector('.nav-list');
  const purchaseButton = nav.querySelector('[data-view="overview"]');
  const purchasesLink = document.createElement('a');
  purchasesLink.className = purchaseButton.className;
  purchasesLink.href = '/pacific-web-demo/';
  purchasesLink.append(...purchaseButton.childNodes);
  purchaseButton.replaceWith(purchasesLink);
  if (publishedPurchases) purchasesLink.href = publishedPurchases;
  const purchasesEntryReady = null;
  const salesLink = nav.querySelector('a[href="/pacific-web-demo/ventas/"]');
  const crumb = document.querySelector('.crumb strong');
  const skip = document.querySelector('.skip');
  const review = document.querySelector('.topbar [data-review]');
  const purchaseHeader = [document.getElementById('sourceBadge'), document.getElementById('companyAvatar'),
    document.getElementById('sidebarSource')];
  const [purchaseBadge, purchaseAvatar, purchaseSource] = purchaseHeader;
  const salesSourceBadge = document.createElement('span');
  salesSourceBadge.id = 'salesSourceBadge';
  salesSourceBadge.className = purchaseBadge.className;
  salesSourceBadge.textContent = 'Datos de demostración';
  const salesBadge = document.createElement('span');
  salesBadge.id = 'salesBadge';
  salesBadge.className = purchaseBadge.className;
  salesBadge.hidden = true;
  const salesAvatar = purchaseAvatar.cloneNode(false);
  salesAvatar.id = 'salesCompanyAvatar';
  salesAvatar.textContent = '—';
  const salesSource = document.createElement('p');
  salesSource.id = 'salesSidebarSource';
  salesSource.textContent = 'Datos de demostración';
  purchaseBadge.after(salesSourceBadge, salesBadge);
  purchaseAvatar.after(salesAvatar);
  purchaseSource.after(salesSource);

  const purchases = document.getElementById('mainContent');
  let sales = document.createElement('main');
  sales.id = 'salesMain';
  sales.tabIndex = -1;
  sales.className = 'workspace sales-workspace';
  purchases.after(sales);
  document.body.classList.add('pacific-workspace');

  let activeModule;
  let salesLoading = false;
  let salesMounted = false;

  async function mountSales() {
    if (salesLoading || salesMounted) return;
    salesLoading = true;
    const status = document.createElement('p');
    status.className = 'loading-state';
    status.setAttribute('role', 'status');
    status.textContent = 'Cargando Ventas…';
    sales.replaceChildren(status);
    try {
      const response = await fetch('/_local/ventas', {cache: 'no-store'});
      if (!response.ok) throw new Error('Ventas no está disponible.');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const content = page.querySelector('main#salesMain');
      const bootstrap = page.querySelector('script#sales-bootstrap[type="application/json"]');
      if (!content || !bootstrap) throw new Error('La pantalla de Ventas está incompleta.');

      const data = document.createElement('script');
      data.type = 'application/json';
      data.id = bootstrap.id;
      data.textContent = bootstrap.textContent;
      const view = document.importNode(content, true);
      sales.replaceChildren(...view.childNodes, data);
      mountSalesReports(sales);
      const script = document.createElement('script');
      script.src = '/pacific-web-demo/static/sales.js';
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
        sales.append(script);
      });
      sales.querySelector('#salesNotice')?.remove();
      sales.querySelector(':scope > .heading-row > .sales-scope-link')?.remove();
      salesMounted = true;
    } catch {
      const error = document.createElement('div');
      error.className = 'error-box';
      error.setAttribute('role', 'alert');
      error.textContent = 'No se pudo abrir Ventas.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn ghost';
      retry.textContent = 'Volver a intentar';
      retry.addEventListener('click', mountSales);
      error.append(document.createElement('br'), retry);
      sales.replaceChildren(error);
    } finally {
      salesLoading = false;
    }
  }

  function showModule(moveFocus = false) {
    const isSales = location.pathname === '/pacific-web-demo/ventas/';
    if (activeModule === isSales) return;
    activeModule = isSales;
    document.querySelector('#overlay.open #closeDrawer')?.click();
    if (sidebar.classList.contains('open')) document.getElementById('mobileBackdrop').click();
    purchases.hidden = isSales;
    sales.hidden = !isSales;
    purchaseHeader.forEach(control => { control.hidden = isSales; });
    [salesSourceBadge, salesAvatar, salesSource].forEach(control => { control.hidden = !isSales; });
    salesBadge.hidden = !isSales;
    for (const [link, active] of [[purchasesLink, !isSales], [salesLink, isSales]]) {
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const panel = isSales ? sales : purchases;
    crumb.textContent = isSales ? 'Ventas' : 'Compras e Importaciones';
    document.title = `Pacific · ${crumb.textContent}`;
    skip.href = '#' + panel.id;
    if (isSales) mountSales();
    else document.dispatchEvent(new Event('pacific:compras'));
    if (moveFocus) {
      window.scrollTo(0, 0);
      panel.focus({preventScroll: true});
    }
  }

  nav.addEventListener('click', async event => {
    const link = event.target.closest('a');
    if ((link !== purchasesLink && link !== salesLink) || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    const goingToPurchases = link === purchasesLink;
    if (goingToPurchases && link.pathname !== '/') return;
    event.preventDefault();
    if (goingToPurchases && purchasesEntryReady) {
      const homeWasRead = await purchasesEntryReady;
      if (!homeWasRead || link.pathname !== '/') {
        location.assign(link.href);
        return;
      }
    }
    if (link.pathname === location.pathname) {
      if (sidebar.classList.contains('open')) document.getElementById('mobileBackdrop').click();
      return;
    }
    if (link === salesLink && purchasesLink.pathname === '/') {
      purchasesLink.href = location.pathname + location.search + location.hash;
    }
    history.pushState(null, '', link.href);
    showModule(true);
  });

  review.addEventListener('click', event => {
    if (!activeModule) return;
    event.stopPropagation();
    const details = document.getElementById('salesProvenance');
    if (details && !details.hidden) {
      details.open = true;
      details.querySelector('summary').focus();
      details.scrollIntoView({block: 'start'});
    }
  });
  window.addEventListener('popstate', () => showModule(true));

  const reportGaps = {
    executedLY: ['Ejecutado del año anterior', 'Verificar el calendario, los filtros y el contexto de la medida en Presupuesto Comercial.'],
    yearly: ['Comparativa anual por vendedor', 'Validar el vínculo entre centro de operación, vendedor y calendario.'],
    monthlySeller: ['Comparativa mes a mes por vendedor', 'Confirmar el vendedor del informe y cómo se aplican los filtros de centro y período a cada mes.'],
    seller: ['Ventas por vendedor', 'Validar el vínculo entre el vendedor de la matriz y el vendedor del informe.'],
    topClients: ['Top 10 clientes', 'Confirmar el maestro de clientes, las exclusiones y la regla de orden del Top 10.'],
    topItems: ['Top 20 productos', 'Confirmar el maestro de artículos y el orden por importe en el Top 20.'],
    topMargin: ['Top 10 productos por margen', 'Vincular artículos con familias y confirmar la medida de margen y el orden del ranking.'],
    unitMatrix: ['Ejecutado, costo, margen y participación por unidad de negocio', 'Confirmar las agrupaciones de la matriz del informe y el total que se usa para calcular la participación.'],
    summaryManagement: ['Alcance del resumen gerencial', 'Verificar el contexto de filtros y las medidas del modelo de Gerencia.'],
    quantity: ['Cantidad por unidad de medida del informe', 'Confirmar la equivalencia de la unidad nativa y el factor de conversión.'],
    quantityItems: ['Cantidad por familia y artículo', 'Vincular la unidad de medida y el catálogo de artículos y familias al cálculo de cantidad.'],
    family: ['Ventas por familia', 'Falta el catálogo de familias de Power BI y su relación con el artículo del movimiento.'],
    familyLY: ['Ventas y cantidad por familia del año anterior', 'Vincular familias, calendario y unidades de medida.'],
    familyVariance: ['Variación por familia', 'Confirmar el período de referencia y la medida de variación. Hace falta la relación entre familias y artículos.'],
    familyShare: ['Participación frente a rentabilidad por familia', 'Faltan las familias y las reglas del total de participación y del margen de este visual.'],
    itemShare: ['Participación frente a rentabilidad por artículo', 'Vincular los artículos y verificar la medida de margen y el total de participación.'],
    familyItemShare: ['Participación frente a rentabilidad por familia y artículo', 'Vincular artículos y familias y verificar las dos medidas en el modelo de Gerencia.'],
    invoices: ['Conteo de facturas', 'Confirmar los tipos y estados de factura incluidos, la clave de conteo y los períodos anteriores que muestra el informe.'],
    ranking: ['Ranking por cliente y familia', 'Validar los filtros y el orden del ranking por cliente y familia.'],
    clientMatrix: ['Ventas, costo, cantidad y margen por cliente', 'Vincular el maestro de clientes y verificar las medidas que usa esta matriz.'],
    receivables: ['Saldos, cupos y condiciones de pago', 'Incorporar la cartera por documento con saldos y fecha de corte.'],
    ageing: ['Edades de cartera', 'Faltan los vencimientos y la fecha de corte para calcular los rangos de edad.'],
    topDebt: ['Top 10 cartera', 'Faltan saldos por cliente y la regla del ranking.'],
    clientSeller: ['Clientes por vendedor de cuenta', 'Falta la asignación de clientes al vendedor de cuenta y a la sucursal.'],
    pareto: ['Pareto de clientes', 'Confirmar la agrupación de clientes, el criterio de orden y el denominador del porcentaje acumulado.'],
    retention: ['Prevención de pérdida de clientes', 'Confirmar la fecha de referencia, la regla de inactividad y el historial de facturas por cliente que necesita la vista.'],
    clientStatus: ['Estado de clientes y ventas en ventanas de 30 días', 'Confirmar la fecha de referencia y la regla de estado del cliente. Incorporar el historial que complete cada ventana.'],
    itemStatus: ['Estado de productos y ventas en ventanas de 30 días', 'Confirmar la fecha de referencia y la regla de estado del artículo. Incorporar el historial que complete cada ventana.'],
    stock: ['Rotación y stock máximo', 'Incorporar existencias por bodega, unidades de medida y la regla de stock máximo para dos meses.'],
    rollingSales: ['Ventas del último año y semestre', 'Verificar las ventanas y el cálculo por producto y cliente con los 65 meses disponibles.'],
    businessFamily: ['Ventas por unidad de negocio y familia', 'Vincular la jerarquía de unidades de negocio, familias y artículos.'],
    monthlyUnit: ['Ejecutado mensual por unidad de negocio', 'Confirmar el nivel de unidad de negocio y las medidas de costo, margen y participación del informe.'],
    conversion: ['Factor de conversión por artículo', 'Faltan los factores vigentes por artículo y la regla que convierte la unidad nativa a kilogramos.'],
    budgetSales: ['Presupuesto de ventas y cumplimiento', 'Incorporar el presupuesto comercial de ventas y vincularlo por período, cliente y unidad de negocio.'],
    budgetMargin: ['Presupuesto comercial de margen', 'Incorporar el presupuesto de margen y confirmar la fórmula y los filtros del comparativo.'],
    budgetFamily: ['Presupuesto y ejecutado por familia', 'Incorporar el presupuesto comercial por familia y vincular su clasificación con la de Ventas.'],
    budgetSeller: ['Presupuesto y ejecutado por vendedor', 'Incorporar el presupuesto comercial con su asignación a vendedores y confirmar las medidas de mes anterior y actual.'],
    city: ['Ventas por ciudad', 'Confirmar si el informe usa la ciudad del cliente, de la sucursal o del documento y vincular ese dato al movimiento.'],
    map: ['Ejecutado por ciudad y cliente', 'Faltan la ubicación comercial validada y las claves geográficas para el mapa.'],
    commission: ['Ventas para comisiones', 'Validar costo y precio unitario, subtotal, margen y el contexto de vendedor de esta matriz.'],
    integrated: ['Ventas, costo y margen por cliente y artículo', 'Confirmar la jerarquía gerencial de unidad de negocio, cliente y artículo y sus medidas.'],
  };

  // Titles and order follow the four report inventories. Entries may share a
  // dependency, but their values always come from the identified local matrix.
  const reportCatalog = [
    {name: 'Ventas', views: [
      ['Resumen de Ventas General', 'summary', ['unitMatrix', 'seller', 'topClients', 'topItems'], 'Ciudad y tipo de cliente.'],
      ['Análisis Cantidad', 'quantity', ['quantity'], 'Ciudad y tipo de cliente.'],
      ['Ventas x Familia', 'summary', ['family', 'familyLY', 'topClients', 'topMargin'], 'Ciudad, tipo de cliente y familia.'],
      ['Participación x Familia x producto', 'participation', [], 'Ciudad, tipo de cliente y familia.'],
      ['Comparativa anual x C.Op x Vend', 'monthly', ['yearly', 'monthlySeller']],
      ['Conteo de facturas', 'documents', ['invoices']],
      ['Ranking', 'monthly', ['ranking'], 'Ciudad, tipo de cliente, familia y almacén comercial.'],
      ['Edades de Cartera', 'retained', [], 'Condición de pago, tipo de documento de cartera y vendedor de cuenta.'],
      ['Clientes x Vendedor', 'retained', [], 'Estado comercial y tipo de cliente.'],
      ['Pareto Clientes', 'pareto', [], 'Año, períodos, unidad, ciudad, estado, vendedor de cuenta y familia.'],
      ['Prevenir Perdida de Clientes', 'prevention', [], 'Fecha, unidad, tipo de documento, vendedor, estado, ciudad y familia.'],
      ['Estado de clientes', 'retained', [], 'Unidad, ciudad, cliente, tipo de documento, vendedor de cuenta y estado.'],
      ['Estado de Productos', 'retained', [], 'Familia, unidad, artículo, tipo de documento, vendedor de cuenta, ciudad y estado.'],
      ['Rotación de inventario', 'retained', [], 'Stock por bodega, ventas de los últimos doce y seis meses y cantidad por cliente.'],
      ['U. Negocio/Familia', 'retained', [], 'Ventas y cantidad por familia y artículo, con selección de unidad de negocio.'],
      ['Ventas Mes a Mes', 'retained', [], 'Ejecutado, comparativo y margen por unidad, vendedor, cliente, familia y artículo.'],
      ['Ventas Mes a Mes 2', 'retained', [], 'Ejecutado y participación monetaria por cliente, mes, familia y artículo.'],
      ['Validación factor Conversión', 'retained', [], 'Factores del catálogo por familia, artículo y unidad.'],
      ['Presupuesto Comercial Ventas', 'retained', [], 'Matriz por canal, vendedor y cliente.'],
      ['Presupuesto Comercial Margen', 'retained', [], 'Cliente de presupuesto, tipo de cliente y almacén comercial.'],
      ['Presupuesto Comercial Familia', 'retained', [], 'Ejecución y meta por canal y familia.'],
      ['Ventas Mapa (Piloto)', 'city-map', [], 'Ejecutado por ubicación, ciudad y cliente.'],
    ]},
    {name: 'Ventas Financiero', views: [
      ['Análisis Cantidad', 'finance-quantity', [], 'Ciudad y familia.'],
      ['Ventas x Familia', 'finance-family', [], 'Matriz de ventas por familia y artículo.'],
      ['Ventas x Cliente', 'finance-client', [], 'Matriz de ventas por cliente y familia.'],
      ['Ventas x Familia Var', 'finance-var', [], 'Variación de margen y cantidad frente al año anterior.'],
      ['Ventas x UdeN x Familia', 'finance-business', [], 'Cinco medidas por unidad de negocio y familia.'],
      ['Edades de Cartera', 'finance-cartera-age', [], 'Vencimiento, edad, saldo, cupo, pago, cliente, vendedor, ciudad, documento y unidad.'],
      ['Resumen de Cartera', 'finance-cartera-summary', [], 'Unidad de negocio, vendedor, tipo y cliente, edad, documento, pago y ciudad.'],
      ['Rotación de inventario', 'finance-rotation', [], 'Año, mes y día, producto, familia, cliente, centro, unidad, almacén de venta y bodega de inventario.'],
      ['Factor Conversión', 'finance-factor', [], 'Familia e intervalo de factor de conversión.'],
      ['Resumen de Ventas General Mes a Mes', 'finance-client-month', [], 'Año, mes y día, indicador, vendedor, ciudad, cliente, centro, unidad y almacén.'],
      ['Ventas x Familia x tipo Inv', 'finance-inventory', [], 'Año, mes y día, vendedor, ciudad, cliente, unidad, centro, familia y artículo, e inventario.'],
      ['Ventas comisiones', 'finance-commission', [], 'Fechas documental y de recaudo, vendedor, ciudad, cliente, centro, unidad de negocio y almacén.'],
      ['Ventas x Ciudad', 'finance-city', [], 'Fecha documental, vendedor, centro, ciudad, cliente por ubicación, unidad de negocio y familia o artículo.'],
    ]},
    {name: 'Ventas Gerencia', views: [
      ['Resumen Integrador', 'management-integrator', [], 'Año y mes, familia y cliente del documento para Integrador.'],
      ['Resumen de Ventas General', 'management-summary', [], 'Año y mes, unidad de negocio, familia y cliente del maestro.'],
      ['Ventas x Familia', 'management-family', [], 'Año y mes, unidad de negocio, familia y cliente del maestro.'],
      ['Participación x Familia x producto', 'management-participation', [], 'Año y mes, unidad de negocio, familia y cliente del maestro.'],
      ['Prevenir Perdida de Clientes', 'management-prevention', [], 'Fecha, unidad, tipo de documento, vendedor, estado, ciudad y familia.'],
      ['Estado de clientes', 'management-client-status', [], 'Unidad, ciudad, cliente, tipo de documento, vendedor de cuenta y estado.'],
      ['Estado de Productos', 'management-product-status', [], 'Familia, unidad, artículo, documento, vendedor de cuenta, ciudad y estado.'],
      ['Rotación de Inventario', 'management-rotation', [], 'Año, período, producto, familia, cliente, centro, unidad y almacén.'],
      ['Ejecución presupuestal x Familia', 'management-budget-execution', [], 'Presupuesto, ejecución y margen por familia y artículo.'],
    ]},
    {name: 'Presupuesto Comercial', views: [
      ['Resumen de Ventas General', 'budget-summary', [], 'Año, período, indicador, vendedor, ciudad, cliente, centro, unidad y almacén.'],
      ['Análisis Cantidad', 'budget-quantity', [], 'Año, períodos, vendedor, unidad de medida, ciudad, cliente, centro y unidad de negocio.'],
      ['Ventas x Familia', 'budget-sales-family', [], 'Año, períodos, vendedor, ciudad, cliente, centro, unidad de negocio y familia.'],
      ['Participación x Familia x producto', 'budget-participation', [], 'Año, períodos, indicador, vendedor, ciudad, cliente, centro, unidad de negocio y familia.'],
      ['Comparativa anual x C.Op x Vend', 'budget-annual', [], 'Año. Selecciones en la matriz y los gráficos para consultar el detalle.'],
      ['Conteo de facturas', 'budget-invoices', [], 'Año y Cliente. Documentos por unidad, calendario, vendedor y mes.'],
      ['Ranking', 'budget-ranking', [], 'Año, ciudad, cliente, centro de operación, unidad de negocio, almacén y familia.'],
      ['Edades de Cartera', 'budget-cartera-age', [], 'Vencimiento, edad, saldo, cupo, pago, cliente, vendedor, ciudad, documento y unidad.'],
      ['Clientes x Vendedor', 'budget-account-clients', [], 'Estado y Cliente. Cuatro tarjetas, matriz geográfica, directorio y gráfico por vendedor.'],
      ['Pareto Clientes', 'budget-pareto', [], 'Año, períodos, unidad, ciudad, estado, vendedor de cuenta y familia.'],
      ['Prevenir Perdida de Clientes', 'budget-prevention', [], 'Fecha, unidad, tipo de documento, vendedor, estado, ciudad y familia.'],
      ['Estado de clientes', 'budget-client-status', [], 'Unidad, ciudad, cliente por tipo, tipo de documento, vendedor de cuenta y estado.'],
      ['Estado de Productos', 'budget-product-status', [], 'Familia, unidad, artículo, tipo de documento, vendedor de cuenta, ciudad y estado.'],
      ['Rotación de inventario', 'budget-rotation', [], 'Año, períodos, producto, familia, cliente, centro, unidad y almacén.'],
      ['U. Negocio/Familia', 'budget-unit-family', [], 'Matriz por familia y artículo y participación en cantidad o ventas.'],
      ['Resumen de Ventas General Mes a Mes', 'budget-month', [], 'Ejecutado, costo, margen y participación de unidad a artículo.'],
      ['Presupuesto Comercial x Vend', 'budget-vendor-month', [], 'Mes actual y anterior con detalle de vendedor.'],
      ['Presupuesto Comercial x Familia', 'budget-family-month', [], 'Mes actual y anterior con detalle de familia.'],
      ['Validación factor Conversión', 'budget-factor', [], 'Factores del catálogo por familia, artículo y unidad.'],
    ]},
  ];

  function reportNode(tag, label, className) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  }

  function reportTable(headers, rows, label) {
    const table = reportNode('table', null, 'sales-table sales-report-table');
    const head = table.createTHead().insertRow();
    headers.forEach(text => {
      const cell = reportNode('th', text);
      cell.scope = 'col';
      head.append(cell);
    });
    const body = table.createTBody();
    rows.forEach(values => {
      const row = body.insertRow();
      values.forEach(value => {
        const cell = row.insertCell();
        if (value instanceof Node) cell.append(value);
        else cell.textContent = value;
      });
    });
    const scroll = reportNode('div', null, 'focus-scroll sales-report-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-label', label);
    scroll.append(table);
    return scroll;
  }

  function quantityReport(panel, points) {
    const groups = new Map();
    for (const point of points) {
      for (const group of point.quantity_groups) {
        const key = currencyKey(group.context) + unitKey(group.context);
        if (!groups.has(key)) groups.set(key, {context: group.context, days: []});
        groups.get(key).days.push([point.document_date, group.quantity_nc]);
      }
    }
    panel.append(reportNode('h3', 'Cantidad diaria y acumulada'));
    if (!groups.size) {
      panel.append(reportNode('p', 'Sin movimientos con los filtros aplicados.', 'muted'));
      return;
    }
    const label = reportNode('label', 'Unidad nativa y contexto monetario', 'sales-control');
    const unit = reportNode('select');
    for (const [key, {context}] of groups) {
      unit.add(new Option(nativeLabel(context.native_code) + ' · ' + currencyLabel(context), key));
    }
    label.append(unit);
    const data = reportNode('div');
    function update() {
      let running = 0n;
      const rows = groups.get(unit.value).days.map(([day, amount]) => {
        const value = minorUnits(amount.value);
        running = value === null || running === null ? null : running + value;
        let total = 'Dato no disponible';
        if (running !== null) {
          const absolute = running < 0n ? -running : running;
          total = (running < 0n ? '−' : '') + intFormat.format(absolute / 10000n) +
            ',' + String(absolute % 10000n).padStart(4, '0');
        }
        return [dateLabel(day), metricText(amount), total];
      });
      data.replaceChildren(reportTable(['Fecha documental', 'Cantidad − NC', 'Acumulado'], rows, 'Cantidad diaria y acumulada'));
    }
    panel.append(reportNode('p', 'El acumulado empieza en la primera fecha de la selección aplicada.', 'muted'), label, data);
    unit.addEventListener('change', update);
    update();
  }

  function verifyMatrixPeriod(period, instanceId, data) {
    const {cohort_id, version_id, profile, publication_key} = period;
    const identity = data.response_identity;
    const selection = data.selection_profile;
    if (identity?.api_contract !== 'pacific.sales.api/1' || identity.module !== 'sales' ||
        identity.instance_id !== instanceId || identity.source_mode !== period.source_mode ||
        identity.cohort_id !== cohort_id || identity.version_id !== version_id ||
        identity.publication_key !== publication_key || identity.selection_profile_id !== profile ||
        selection?.id !== profile || !/^[a-f0-9]{64}$/.test(identity.selection_profile_sha256) ||
        identity.selection_profile_sha256 !== selection.profile_sha256) {
      throw new Error('La respuesta no corresponde a la matriz de ese período.');
    }
    return data;
  }

  async function requestMatrixPeriod(period, instanceId, endpoint, params = {}, signal) {
    const {cohort_id, version_id, profile, publication_key} = period;
    const query = new URLSearchParams({cohort_id, version_id, profile, ...params});
    if (endpoint === 'summary' && !query.has('parameter_selection')) query.set('parameter_selection', 'Ventas');
    if (publication_key) query.set('publication_key', publication_key);
    const response = await fetch('/api/v1/sales/' + endpoint + '?' + query, {
      cache: 'no-store', headers: {Accept: 'application/json'}, signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('No se pudo consultar la matriz del período.');
    return verifyMatrixPeriod(period, instanceId, await response.json());
  }

  function matrixMonth(period, data) {
    const groups = data.monetary_groups;
    if (!Array.isArray(groups) || !groups.length ||
        groups.reduce((count, group) => count + group.rows, 0) !== data.selection_profile.occurrences) {
      throw new Error('La respuesta no contiene el mes completo de la matriz.');
    }
    return {period, groups, completeSales: data.selection_profile.validation?.complete_matrix_sales};
  }

  async function fetchMatrixMonth(period, instanceId) {
    const data = await requestMatrixPeriod(period, instanceId, 'summary');
    if (data.selection_profile.occurrences !== data.counts?.selected_reportable_occurrences) {
      throw new Error('La respuesta no contiene el mes completo de la matriz.');
    }
    return matrixMonth(period, data);
  }

  async function fetchMatrixMonths(source, periods, instanceId) {
    if (!source.monthly_catalog) return Promise.all(periods.map(period => fetchMatrixMonth(period, instanceId)));
    const response = await fetch('/api/v1/sales/monthly', {
      cache: 'no-store', headers: {Accept: 'application/json'}, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('No se pudieron consultar los meses de Ventas.');
    const payload = await response.json();
    if (payload.instance_id !== instanceId || payload.months?.length !== periods.length) {
      throw new Error('El catálogo histórico no corresponde a esta instancia.');
    }
    return periods.map((period, index) => matrixMonth(period, verifyMatrixPeriod(period, instanceId, payload.months[index])));
  }

  function matrixSales(month) {
    if (!month) return null;
    if (month.groups.length === 1) return month.groups[0].sales_net_nc.value;
    return month.completeSales ?? null;
  }

  function compatibleMonths(current, prior) {
    const contexts = month => month.groups
      .filter(group => month.groups.length === 1 || minorUnits(group.sales_net_nc.value) !== 0n)
      .map(group => currencyKey(group.context));
    const currentContexts = contexts(current);
    const priorContexts = prior ? contexts(prior) : [];
    return currentContexts.length === 1 && priorContexts.length === 1 && currentContexts[0] === priorContexts[0];
  }

  function yearComparison(panel, months, year) {
    const byMonth = new Map(months.map(month => [month.period.range_start, month]));
    const priorYear = String(Number(year) - 1);
    const values = months.filter(month => month.period.range_start.slice(0, 4) === year).map(month => {
      const day = month.period.range_start;
      const previous = byMonth.get(priorYear + day.slice(4));
      return [
        periodFormat.format(new Date(day + 'T00:00:00Z')),
        fixedDecimal(matrixSales(month)) ?? '—',
        (compatibleMonths(month, previous) && fixedDecimal(matrixSales(previous))) || '—',
      ];
    });
    panel.append(reportNode('h4', 'Ventas por mes frente a ' + priorYear),
      reportNode('p', 'Ventas − NC de meses completos. Un guion indica que el período o el total no está disponible.', 'muted'),
      reportTable(['Mes', year, priorYear], values, 'Ventas por mes · ' + year + ' frente a ' + priorYear));
  }

  function monthlyReport(panel, months, selectedYear, selectedMonth) {
    const report = reportNode('div', null, 'sales-report-year-data');
    const visible = months.filter(month => month.period.range_start.startsWith(
      selectedMonth ? selectedMonth + '-' : selectedYear + '-'));
    panel.append(reportNode('h3', 'Totales mensuales de la matriz conciliada'), report);
    const priorMonths = months.filter(month => month.period.range_start.startsWith(
      (Number(selectedYear) - 1) + (selectedMonth ? selectedMonth.slice(4) : '')));
    yearComparison(report, [...visible, ...priorMonths], selectedYear);
    monthlyTotals(report, visible);
  }

  function monthlyTotals(panel, months) {
    const byCurrency = new Map();
    for (const {period, groups} of months) {
      for (const group of groups) {
        const key = currencyKey(group.context);
        if (!byCurrency.has(key)) byCurrency.set(key, {context: group.context, rows: []});
        byCurrency.get(key).rows.push({period, group});
      }
    }
    panel.append(reportNode('h4', 'Importes por contexto monetario'));
    for (const {context, rows} of byCurrency.values()) {
      const groupLabel = currencyLabel(context);
      const max = rows.reduce((peak, {group}) => {
        const value = minorUnits(group.sales_net_nc.value);
        return value !== null && value > peak ? value : peak;
      }, 0n);
      const entries = rows.map(({period, group}) => {
        const amount = metricText(group.sales_net_nc);
        const value = minorUnits(group.sales_net_nc.value);
        const sales = reportNode('div', null, 'sales-report-amount');
        sales.append(reportNode('span', amount));
        if (max > 0n && value !== null && value >= 0n) {
          const bar = reportNode('span', null, 'sales-report-bar');
          const fill = reportNode('span');
          fill.style.width = Number(value * 10000n / max) / 100 + '%';
          bar.setAttribute('aria-hidden', 'true');
          bar.append(fill);
          sales.append(bar);
        }
        return [
          periodFormat.format(new Date(period.range_start + 'T00:00:00Z')),
          sales,
          metricText(group.cost_nc),
          metricText(group.margin_ratio_of_sums, ratioLabel),
        ];
      });
      panel.append(reportNode('h5', 'Contexto ' + groupLabel),
        reportTable(['Mes', 'Ventas − NC', 'Costo − NC', 'Margen'], entries, 'Totales mensuales · ' + groupLabel));
    }
  }

  function createReportFilters(main, source, refreshResults) {
    const inline = window.pacificSalesInlineFilters;
    const find = id => main.querySelector('#' + id);
    const legacyForm = find('salesFilters');
    const editor = reportNode('form', null, 'panel');
    editor.hidden = true;
    editor.noValidate = true;
    const {grid, actions, status} = inline.layout(editor, 'Filtros de la vista');
    const apply = reportNode('button', 'Aplicar filtros', 'btn primary');
    const clear = reportNode('button', 'Limpiar filtros', 'btn ghost');
    apply.type = 'submit';
    clear.type = 'button';
    actions.append(apply, clear);
    const periods = new Map((source.periods ?? [source]).map(entry => [entry.range_start.slice(0, 7), entry]));
    const saved = new Map();
    const options = new Map();
    const periodsByVersion = new Map([...periods].map(([month, entry]) => [entry.version_id, month]));
    let current;
    let draft;
    let busy = false;
    let job;
    let confirmed;

    function initial(config) {
      const month = source.range_start.slice(0, 7);
      return {month, from: month + '-01',
        until: dateShift(periods.get(month).range_end_exclusive, -1), indicator: config.mode === 'quantity' ? 'Cantidad' : 'Ventas',
        values: {}};
    }

    function selectionKey(selection) {
      return JSON.stringify([selection.month, selection.from, selection.until, selection.indicator,
        Object.entries(selection.values).sort()]);
    }

    function setStatus(message, error = false) {
      status.textContent = message;
      status.toggleAttribute('data-error', error);
    }

    function nativeLabelFor(key, native, profile) {
      if (key === 'warehouse') return warehouseFilterLabel(profile);
      if (key === 'customer') return 'Cliente (clave nativa)';
      if (key === 'seller') return 'Vendedor (clave nativa)';
      if (key === 'product') return 'Artículo (extensión nativa)';
      return inline.names[key] ?? filters[native];
    }

    async function nativeOptions(month, signal) {
      if (options.has(month)) return options.get(month);
      const period = periods.get(month);
      const payload = await requestMatrixPeriod(period, state.identity.instance_id, 'filters', {}, signal);
      options.set(month, payload);
      return payload;
    }

    function readFields() {
      if (!current) return;
      for (const select of grid.querySelectorAll('select[data-matrix-key]')) {
        if (select.value) draft.values[select.dataset.matrixKey] = select.value;
        else delete draft.values[select.dataset.matrixKey];
      }
      const indicator = grid.querySelector('select[data-indicator]');
      if (indicator) draft.indicator = indicator.value;
      const from = grid.querySelector('[name="salesInlineFrom"]');
      const until = grid.querySelector('[name="salesInlineUntil"]');
      if (from) draft.from = from.value;
      if (until) draft.until = until.value;
    }

    async function changePeriod(month, focus) {
      readFields();
      draft.month = month;
      draft.from = month + '-01';
      draft.until = dateShift(periods.get(month).range_end_exclusive, -1);
      await render(focus);
    }

    async function render(focus) {
      job?.abort();
      if (!current) return;
      const config = current;
      const controller = new AbortController();
      job = controller;
      grid.replaceChildren();
      const available = !!(typeof state !== 'undefined' && state.identity);
      const activeNative = available && ['matrix', 'summary', 'quantity'].includes(config.mode);
      const documents = config.mode === 'documents';
      const monthly = config.mode === 'monthly';
      const canDate = available && (activeNative || documents || monthly);
      const canMonth = config.fields.includes('month');
      const knownDates = config.fields.some(key => ['year', 'month', 'dates'].includes(key));
      const canSelect = key => documents ? key === 'customer' : activeNative && !!inline.matrixKeys[key];
      const wantsOptions = config.fields.some(canSelect);
      const paint = (payload, loading) => {
        grid.replaceChildren();
        if (canDate && knownDates) {
          grid.append(...inline.selectedPeriodChoices(periods.keys(), draft.month, canMonth, changePeriod,
            config.fields.includes('year')));
        }
        for (const key of config.fields) {
          if (key === 'year' || key === 'month') {
            if (!canDate) inline.unavailable(grid, key);
            continue;
          }
          if (key === 'dates') {
            if (!canDate || monthly) {
              inline.unavailable(grid, key, undefined, 'Fecha documental');
              continue;
            }
            for (const [name, label, value] of [['salesInlineFrom', 'Fecha documental desde', draft.from],
              ['salesInlineUntil', 'Hasta (inclusive)', draft.until]]) {
              const input = reportNode('input');
              input.type = 'date';
              input.name = name;
              input.value = value;
              input.min = draft.month + '-01';
              input.max = dateShift(periods.get(draft.month).range_end_exclusive, -1);
              grid.append(inline.wrap(label, input));
            }
            continue;
          }
          if (key === 'indicator' && activeNative && config.mode !== 'quantity') {
            const control = inline.pick('Indicador', [['Ventas', 'Ventas'], ['Cantidad', 'Cantidad']], draft.indicator);
            control.input.dataset.indicator = '';
            grid.append(control.field);
            continue;
          }
          const native = inline.matrixKeys[key];
          const choices = native ? payload?.options[native] : undefined;
          if (canSelect(key) && choices?.length) {
            const label = nativeLabelFor(key, native, payload.selection_profile);
            const control = inline.pick(label, [['', 'Todos'],
              ...choices.map(option => [option.id, filterOptionLabel(native, option, payload.selection_profile)])],
              draft.values[native] ?? '');
            if (!control.input.value) delete draft.values[native];
            control.input.dataset.matrixKey = native;
            grid.append(control.field);
          } else {
            const label = (key === 'warehouse' && config.mode === 'matrix') ? 'Bodega' : (inline.names[key] ?? filters[native]);
            inline.unavailable(grid, key, canSelect(key) && loading ? 'Cargando…' : undefined, label);
          }
        }
        if (focus) grid.querySelector('select[aria-label="' + focus + '"]')?.focus({preventScroll: true});
      };
      const cached = options.get(draft.month);
      paint(cached, wantsOptions && !cached);
      actions.hidden = !activeNative && !documents && !monthly;
      apply.disabled = clear.disabled = busy || !available || (wantsOptions && !cached);
      setStatus(wantsOptions && !cached ? 'Cargando opciones del mes…' : '');
      if (!wantsOptions || cached) return;
      try {
        const data = await nativeOptions(draft.month, controller.signal);
        if (job !== controller || current !== config) return;
        paint(data, false);
        apply.disabled = clear.disabled = busy;
        setStatus('');
      } catch (error) {
        if (job !== controller || error.name === 'AbortError') return;
        paint(undefined, false);
        apply.disabled = busy;
        setStatus('No se pudieron cargar las opciones. Vuelve a aplicar para reintentar.', true);
      }
    }

    async function commit() {
      if (!current || busy || typeof state === 'undefined' || !state.identity) return;
      const config = current;
      readFields();
      const wanted = {...draft, values: {...draft.values}};
      if (!wanted.from || !wanted.until || wanted.from > wanted.until ||
          wanted.from < wanted.month + '-01' || wanted.until >= periods.get(wanted.month).range_end_exclusive) {
        setStatus('Elige fechas válidas dentro del mes.', true);
        grid.querySelector('[name="salesInlineFrom"]')?.focus();
        return;
      }
      const payloadNeeded = config.mode === 'documents' || ['matrix', 'summary', 'quantity'].includes(config.mode);
      if (payloadNeeded && !options.has(wanted.month) &&
          config.fields.some(key => inline.matrixKeys[key] && (config.mode !== 'documents' || key === 'customer'))) {
        await render();
        if (current !== config || apply.disabled || !options.has(wanted.month)) return;
        return commit();
      }
      busy = true;
      grid.inert = true;
      apply.disabled = clear.disabled = true;
      main.dataset.salesApplying = 'true';
      setStatus('Consultando la selección…');
      try {
        if (['matrix', 'summary', 'quantity'].includes(config.mode)) {
          const period = periods.get(wanted.month);
          const instance = state.identity.instance_id;
          if (state.bootstrap.version_id !== period.version_id) {
            find('salesPeriod').value = period.version_id;
            await start(period);
          }
          if (state.identity?.instance_id !== instance || periodsByVersion.get(state.bootstrap.version_id) !== wanted.month) {
            throw new Error('No se pudo comprobar el mes seleccionado.');
          }
          const wantedKeys = Object.keys(wanted.values);
          for (const key of wantedKeys) {
            const original = legacyForm.elements.namedItem(key);
            if (!Array.from(original.options).some(option => option.value === wanted.values[key])) {
              throw new Error('Cambió una opción del mes. Vuelve a elegir el filtro.');
            }
          }
          const needSelection = wanted.from !== find('salesFrom').value || wanted.until !== find('salesUntil').value ||
            wanted.indicator !== find('salesParameter').value ||
            Object.keys(filters).some(key => (wanted.values[key] ?? '') !== legacyForm.elements.namedItem(key).value);
          if (needSelection || find('salesResults').hidden) {
            find('salesFrom').value = wanted.from;
            find('salesUntil').value = wanted.until;
            find('salesParameter').value = wanted.indicator;
            for (const key of Object.keys(filters)) legacyForm.elements.namedItem(key).value = wanted.values[key] ?? '';
            await loadResults();
            if (find('salesResults').hidden) throw new Error('No se pudo aplicar esta selección.');
          }
          confirmed = selectionKey(wanted);
        }
        saved.set(config.key, wanted);
        if (current === config) setStatus('');
      } catch (error) {
        if (current === config) setStatus(error.message, true);
      } finally {
        busy = false;
        grid.inert = false;
        delete main.dataset.salesApplying;
        if (current && current !== config) {
          apply.disabled = clear.disabled = false;
          await activate();
          refreshResults();
        }
        else {
          apply.disabled = clear.disabled = false;
          refreshResults();
        }
      }
    }

    async function activate() {
      if (!current || busy || typeof state === 'undefined' || !state.identity) return;
      const config = current;
      if (!['matrix', 'summary', 'quantity'].includes(config.mode)) return;
      if (!confirmed && draft.month === periodsByVersion.get(state.bootstrap.version_id) &&
          draft.from === find('salesFrom').value && draft.until === find('salesUntil').value &&
          draft.indicator === find('salesParameter').value &&
          Object.keys(filters).every(key => !legacyForm.elements.namedItem(key).value)) {
        confirmed = selectionKey(draft);
      }
      if (selectionKey(draft) !== confirmed) await commit();
      if (current === config) delete main.dataset.salesFilterSync;
    }

    editor.addEventListener('submit', event => { event.preventDefault(); commit(); });
    clear.addEventListener('click', async () => {
      if (!current || busy) return;
      const defaultSelection = initial(current);
      draft = {...defaultSelection, month: draft.month, from: draft.month + '-01',
        until: dateShift(periods.get(draft.month).range_end_exclusive, -1)};
      await render();
      commit();
    });

    function show(config) {
      if (config?.key === current?.key) {
        if (config && typeof state !== 'undefined' && state.identity && editor.dataset.pendingContext === 'true') {
          delete editor.dataset.pendingContext;
          render().then(activate);
        }
        return;
      }
      job?.abort();
      current = config;
      editor.hidden = !config;
      delete main.dataset.salesFilterSync;
      if (!config) return;
      if (['matrix', 'summary', 'quantity'].includes(config.mode)) main.dataset.salesFilterSync = '';
      draft = structuredClone(saved.get(config.key) ?? initial(config));
      editor.dataset.pendingContext = String(typeof state === 'undefined' || !state.identity);
      render().then(activate);
    }

    return {editor, show, busy: () => busy, selected: () => current && (saved.get(current.key) ?? initial(current))};
  }

  function mountSalesReports(main) {
    const find = id => main.querySelector('#' + id);
    const source = JSON.parse(find('sales-bootstrap').textContent);
    if (!source.profile) return;
    const viewFilterCatalog = window.pacificSalesFilterCatalog;
    const mainReportFilters = viewFilterCatalog.Ventas;
    const periods = source.periods ?? [source];
    const byMonth = new Map(periods.map(period => [period.range_start, period]));
    const results = find('salesResults');
    const summary = main.querySelector('.sales-summary');
    const trend = find('salesTrendTitle').closest('section');
    const detail = find('salesDetails');
    const reportNav = reportNode('nav', null, 'sales-report-nav');
    reportNav.setAttribute('aria-label', 'Informes de Ventas');
    const reportButtons = reportNode('div', null, 'sales-report-buttons');
    reportNav.append(reportButtons);
    const heading = reportNode('h2', null, 'sales-report-title');
    heading.id = 'salesReportTitle';
    const section = reportNode('div', null, 'sales-report-heading');
    const changeView = reportNode('button', null, 'btn view-catalog-trigger');
    changeView.id = 'salesReportChangeView';
    changeView.type = 'button';
    const viewIcon = reportNode('span', null, 'view-catalog-trigger-icon');
    viewIcon.setAttribute('aria-hidden', 'true');
    viewIcon.append(...Array.from({length: 4}, () => reportNode('i')));
    changeView.append(viewIcon, document.createTextNode('Cambiar vista'));
    section.append(heading, changeView);
    const controls = createReportFilters(main, source, refreshResults);
    main.querySelector(':scope > .heading-row').after(reportNav, section, controls.editor);
    const generalScope = reportNode('p', null, 'subtitle sales-general-scope');
    find('salesScope').after(generalScope);
    const general = source.general_summary_months?.length && window.pacificSalesGeneral?.create(source,
      mainReportFilters['Resumen de Ventas General'],
      (supported, month) => {
        if (supported) generalScope.textContent = 'Compañía ' + state.scope.company_native_code + ' · Demostración';
        summary.hidden = trend.hidden = supported;
        summary.classList.toggle('sales-general-historical', !supported);
        find('salesStatus').hidden = supported;
        main.dataset.generalCoverage = supported ? 'demo' : 'matrix';
        if (!supported) {
          const period = periods.find(entry => entry.range_start.slice(0, 7) === month);
          if (period?.version_id !== state.bootstrap?.version_id) start(period);
        }
      });
    if (general) controls.editor.after(general.root);
    const quantity = source.comparatives_instance_id && window.pacificSalesQuantity?.create(source,
      mainReportFilters['Análisis Cantidad']);
    if (quantity) (general?.root ?? controls.editor).after(quantity.root);
    const family = source.comparatives_instance_id && window.pacificSalesFamily?.create(source,
      mainReportFilters['Ventas x Familia']);
    if (family) controls.editor.after(family.root);
    const participation = source.comparatives_instance_id && window.pacificSalesParticipation?.create(source);
    if (participation) controls.editor.after(participation.root);
    const annual = source.comparatives_instance_id && window.pacificSalesAnnual?.create(source);
    if (annual) controls.editor.after(annual.root);
    const invoices = source.comparatives_instance_id && window.pacificSalesInvoices?.create(source);
    if (invoices) controls.editor.after(invoices.root);
    const budgetInvoices = source.comparatives_instance_id && window.pacificSalesInvoices?.create(source, {budget: true});
    if (budgetInvoices) controls.editor.after(budgetInvoices.root);
    const ranking = source.comparatives_instance_id && window.pacificSalesRanking?.create(source);
    if (ranking) controls.editor.after(ranking.root);
    const receivables = new Map();
    if (source.comparatives_instance_id && window.pacificSalesReceivables) {
      for (const kind of ['ventas', 'age', 'summary', 'budget-age']) {
        const view = window.pacificSalesReceivables.create(source, kind);
        controls.editor.after(view.root);
        receivables.set(kind, view);
      }
    }
    const accountClients = source.comparatives_instance_id && window.pacificSalesAccountClients?.create(source);
    const budgetAccountClients = source.comparatives_instance_id && window.pacificSalesAccountClients?.create(source, true);
    if (accountClients) controls.editor.after(accountClients.root);
    if (budgetAccountClients) controls.editor.after(budgetAccountClients.root);
    const pareto = source.comparatives_instance_id && window.pacificSalesPareto?.create(source);
    const budgetPareto = source.comparatives_instance_id && window.pacificSalesPareto?.create(source, true);
    if (pareto) controls.editor.after(pareto.root);
    if (budgetPareto) controls.editor.after(budgetPareto.root);
    const prevention = source.comparatives_instance_id && window.pacificSalesPrevention?.create(source);
    if (prevention) controls.editor.after(prevention.root);
    const managementPrevention = source.comparatives_instance_id && window.pacificSalesPrevention?.create(source, {
      route: 'management-prevention', defaultDates: []
    });
    if (managementPrevention) controls.editor.after(managementPrevention.root);
    const budgetPrevention = source.comparatives_instance_id && window.pacificSalesPrevention?.create(source, {
      route: 'budget-prevention', defaultDates: ['2026']
    });
    if (budgetPrevention) controls.editor.after(budgetPrevention.root);
    const clientStatus = source.comparatives_instance_id && window.pacificSalesClientStatus?.create(source);
    if (clientStatus) controls.editor.after(clientStatus.root);
    const managementClientStatus = source.comparatives_instance_id &&
      window.pacificSalesClientStatus?.create(source, false, 'management-client-status');
    if (managementClientStatus) controls.editor.after(managementClientStatus.root);
    const budgetClientStatus = source.comparatives_instance_id &&
      window.pacificSalesClientStatus?.create(source, false, 'budget-client-status', {separateStatusSelections: true});
    if (budgetClientStatus) controls.editor.after(budgetClientStatus.root);
    const productStatus = source.comparatives_instance_id && window.pacificSalesClientStatus?.create(source, true);
    if (productStatus) controls.editor.after(productStatus.root);
    const managementProductStatus = source.comparatives_instance_id &&
      window.pacificSalesClientStatus?.create(source, true, 'management-product-status');
    if (managementProductStatus) controls.editor.after(managementProductStatus.root);
    const budgetProductStatus = source.comparatives_instance_id &&
      window.pacificSalesClientStatus?.create(source, true, 'budget-product-status', {separateStatusSelections: true});
    if (budgetProductStatus) controls.editor.after(budgetProductStatus.root);
    const inventoryRotation = source.comparatives_instance_id && window.pacificSalesRotation?.create(source);
    if (inventoryRotation) controls.editor.after(inventoryRotation.root);
    const financeRotation = source.comparatives_instance_id && window.pacificSalesRotation?.create(source, 'finance');
    if (financeRotation) controls.editor.after(financeRotation.root);
    const managementRotation = source.comparatives_instance_id && window.pacificSalesRotation?.create(source, 'management');
    if (managementRotation) controls.editor.after(managementRotation.root);
    const budgetRotation = source.comparatives_instance_id && window.pacificSalesRotation?.create(source, 'budget');
    if (budgetRotation) controls.editor.after(budgetRotation.root);
    const unitFamily = source.comparatives_instance_id && window.pacificSalesUnitFamily?.create(source);
    if (unitFamily) controls.editor.after(unitFamily.root);
    const budgetUnitFamily = source.comparatives_instance_id && window.pacificSalesUnitFamily?.create(source, 'budget');
    if (budgetUnitFamily) controls.editor.after(budgetUnitFamily.root);
    const monthToMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source);
    if (monthToMonth) controls.editor.after(monthToMonth.root);
    const clientMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source, true);
    if (clientMonth) controls.editor.after(clientMonth.root);
    const financeClientMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source, 'finance');
    if (financeClientMonth) controls.editor.after(financeClientMonth.root);
    const budgetMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source, 'budget');
    if (budgetMonth) controls.editor.after(budgetMonth.root);
    const budgetVendorMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source, 'budget-vendor-month');
    if (budgetVendorMonth) controls.editor.after(budgetVendorMonth.root);
    const budgetFamilyMonth = source.comparatives_instance_id && window.pacificSalesMonthToMonth?.create(source, 'budget-family-month');
    if (budgetFamilyMonth) controls.editor.after(budgetFamilyMonth.root);
    const factor = source.comparatives_instance_id && window.pacificSalesFactor?.create(source);
    if (factor) controls.editor.after(factor.root);
    const financeFactor = source.comparatives_instance_id && window.pacificSalesFactor?.create(source, 'finance');
    if (financeFactor) controls.editor.after(financeFactor.root);
    const budgetFactor = source.comparatives_instance_id && window.pacificSalesFactor?.create(source, 'budget');
    if (budgetFactor) controls.editor.after(budgetFactor.root);
    const budget = source.comparatives_instance_id && window.pacificSalesBudget?.create(source);
    if (budget) controls.editor.after(budget.root);
    const budgetMargin = source.comparatives_instance_id && window.pacificSalesBudget?.create(source, 'margin');
    if (budgetMargin) controls.editor.after(budgetMargin.root);
    const budgetFamily = source.comparatives_instance_id && window.pacificSalesBudget?.create(source, 'family');
    if (budgetFamily) controls.editor.after(budgetFamily.root);
    const managementExecution = source.comparatives_instance_id && window.pacificSalesBudget?.create(source, 'execution');
    if (managementExecution) controls.editor.after(managementExecution.root);
    const budgetSummary = source.comparatives_instance_id && window.pacificBudgetSummary?.create(source);
    if (budgetSummary) controls.editor.after(budgetSummary.root);
    const cityMap = source.comparatives_instance_id && window.pacificSalesMap?.create(source);
    if (cityMap) controls.editor.after(cityMap.root);
    const financeQuantity = source.comparatives_instance_id && window.pacificFinanceQuantity?.create(source);
    if (financeQuantity) controls.editor.after(financeQuantity.root);
    const budgetQuantity = source.comparatives_instance_id && window.pacificFinanceQuantity?.create(source, {budget: true});
    if (budgetQuantity) controls.editor.after(budgetQuantity.root);
    const financeMatrices = new Map();
    if (source.comparatives_instance_id && window.pacificFinanceMatrix) {
      for (const kind of ['family', 'client', 'var', 'business', 'inventory', 'commission']) {
        const matrix = window.pacificFinanceMatrix.create(source, kind);
        controls.editor.after(matrix.root);
        financeMatrices.set('finance-' + kind, matrix);
      }
      const financeCity = window.pacificFinanceMatrix.createCity(source);
      controls.editor.after(financeCity.root);
      financeMatrices.set('finance-city', financeCity);
    }
    const managementIntegrator = source.comparatives_instance_id && window.pacificManagementIntegrator?.create(source);
    if (managementIntegrator) controls.editor.after(managementIntegrator.root);
    const managementSummary = source.comparatives_instance_id && window.pacificManagementSummary?.create(source);
    if (managementSummary) controls.editor.after(managementSummary.root);
    const managementFamily = source.comparatives_instance_id && window.pacificManagementFamily?.create(source);
    if (managementFamily) controls.editor.after(managementFamily.root);
    const budgetSalesByFamily = source.comparatives_instance_id && window.pacificManagementFamily?.create(source, {budget: true});
    if (budgetSalesByFamily) controls.editor.after(budgetSalesByFamily.root);
    const budgetParticipation = source.comparatives_instance_id && window.pacificBudgetParticipation?.create(source);
    if (budgetParticipation) controls.editor.after(budgetParticipation.root);
    const budgetAnnual = source.comparatives_instance_id && window.pacificBudgetAnnual?.create(source);
    if (budgetAnnual) controls.editor.after(budgetAnnual.root);
    const budgetRanking = source.comparatives_instance_id && window.pacificSalesRanking?.create(source, {budget: true});
    if (budgetRanking) controls.editor.after(budgetRanking.root);
    const managementParticipation = source.comparatives_instance_id && window.pacificManagementParticipation?.create(source);
    if (managementParticipation) controls.editor.after(managementParticipation.root);
    const comparisons = source.comparatives_instance_id && window.pacificSalesComparatives?.create(source, {
      annual: mainReportFilters['Comparativa anual x C.Op x Vend'],
      monthly: mainReportFilters['Ventas Mes a Mes'],
    });
    if (comparisons) (general?.root ?? controls.editor).after(comparisons.root);
    const supplemental = reportNode('section', null, 'panel sales-report-data');
    supplemental.setAttribute('aria-label', 'Datos disponibles de la matriz');
    supplemental.setAttribute('aria-live', 'polite');
    results.after(supplemental);
    const gapsPanel = reportNode('section', null, 'panel sales-report-gaps');
    gapsPanel.setAttribute('aria-label', 'Datos y reglas pendientes');
    supplemental.after(gapsPanel);
    const viewByReport = new Map();
    let reportIndex = 0;
    let matrixSelected = false;
    let refresh = 0;
    let monthCache;
    const picker = window.pacificSalesViewCatalog.create({
      trigger: changeView,
      reports: reportCatalog,
      activeReport: () => reportIndex,
      current: (index, position) =>
        !matrixSelected && index === reportIndex && position === (viewByReport.get(index) ?? 0),
      onSelect: (index, position) => {
        viewByReport.set(index, position);
        selectReport(index);
      },
      onMatrix: () => selectReport(reportIndex, true),
    });

    find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';

    function selectedView() {
      return matrixSelected ? ['Matriz conciliada', 'matrix', []] :
        reportCatalog[reportIndex].views[viewByReport.get(reportIndex) ?? 0];
    }
    function filterConfig() {
      if (matrixSelected) return {key: 'matrix', mode: 'matrix', fields: window.pacificSalesInlineFilters.allMatrix};
      const [title, mode] = selectedView();
      const report = reportCatalog[reportIndex].name;
      const fields = viewFilterCatalog[report][title];
      return {key: report + '|' + title, mode, fields: mode === 'documents' ? [...fields, 'month'] : fields};
    }
    function isGeneralView() {
      return general && !matrixSelected && reportIndex === 0 && (viewByReport.get(0) ?? 0) === 0;
    }
    function isQuantityView() {
      return quantity && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Análisis Cantidad';
    }
    function quantityReport() {
      if (matrixSelected) return null;
      const mode = selectedView()[1];
      if (reportIndex === 1 && mode === 'finance-quantity') return financeQuantity;
      if (reportIndex === 3 && mode === 'budget-quantity') return budgetQuantity;
      return null;
    }
    function currentFinanceMatrix() {
      return !matrixSelected && reportIndex === 1 ? financeMatrices.get(selectedView()[1]) : undefined;
    }
    function isManagementIntegratorView() {
      return managementIntegrator && !matrixSelected && reportIndex === 2 && selectedView()[1] === 'management-integrator';
    }
    function isManagementSummaryView() {
      return managementSummary && !matrixSelected && reportIndex === 2 && selectedView()[1] === 'management-summary';
    }
    function salesByFamilyReport() {
      if (matrixSelected) return null;
      const mode = selectedView()[1];
      if (reportIndex === 2 && mode === 'management-family') return managementFamily;
      if (reportIndex === 3 && mode === 'budget-sales-family') return budgetSalesByFamily;
      return null;
    }
    function isManagementParticipationView() {
      return managementParticipation && !matrixSelected && reportIndex === 2 && selectedView()[1] === 'management-participation';
    }
    function isFamilyView() {
      return family && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Ventas x Familia';
    }
    function isParticipationView() {
      return participation && !matrixSelected && reportIndex === 0 &&
        selectedView()[0] === 'Participación x Familia x producto';
    }
    function isInvoicesView() {
      return invoices && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Conteo de facturas';
    }
    function isRankingView() {
      return ranking && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Ranking';
    }
    function isReceivablesView() {
      if (!receivables.size || matrixSelected) return null;
      if (reportIndex === 0 && selectedView()[0] === 'Edades de Cartera') return 'ventas';
      if (reportIndex === 1 && selectedView()[1]?.startsWith('finance-cartera-')) {
        return selectedView()[1].slice('finance-cartera-'.length);
      }
      if (reportIndex === 3 && selectedView()[1] === 'budget-cartera-age') return 'budget-age';
      return null;
    }
    function isAccountClientsView() {
      if (matrixSelected) return null;
      if (reportIndex === 0 && selectedView()[0] === 'Clientes x Vendedor') return accountClients;
      return reportIndex === 3 && selectedView()[1] === 'budget-account-clients' ? budgetAccountClients : null;
    }
    function isParetoView() {
      if (matrixSelected) return null;
      if (reportIndex === 0 && selectedView()[1] === 'pareto') return pareto;
      return reportIndex === 3 && selectedView()[1] === 'budget-pareto' ? budgetPareto : null;
    }
    function isPreventionView() {
      return prevention && !matrixSelected && reportIndex === 0 && selectedView()[1] === 'prevention';
    }
    function isClientStatusView() {
      return clientStatus && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Estado de clientes';
    }
    function isProductStatusView() {
      return productStatus && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Estado de Productos';
    }
    function isInventoryRotationView() {
      if (matrixSelected) return null;
      if (reportIndex === 1 && selectedView()[1] === 'finance-rotation') return financeRotation;
      if (reportIndex === 2 && selectedView()[1] === 'management-rotation') return managementRotation;
      if (reportIndex === 3 && selectedView()[1] === 'budget-rotation') return budgetRotation;
      return inventoryRotation && reportIndex === 0 && selectedView()[0] === 'Rotación de inventario' ? inventoryRotation : null;
    }
    function isUnitFamilyView() {
      if (matrixSelected) return null;
      if (reportIndex === 3 && selectedView()[1] === 'budget-unit-family') return budgetUnitFamily;
      return reportIndex === 0 && selectedView()[0] === 'U. Negocio/Familia' ? unitFamily : null;
    }
    function isMonthToMonthView() {
      if (matrixSelected) return null;
      if (reportIndex === 3 && selectedView()[1] === 'budget-month') return budgetMonth;
      if (reportIndex === 3 && selectedView()[1] === 'budget-vendor-month') return budgetVendorMonth;
      if (reportIndex === 3 && selectedView()[1] === 'budget-family-month') return budgetFamilyMonth;
      return reportIndex === 0 && selectedView()[0] === 'Ventas Mes a Mes' ? monthToMonth : null;
    }
    function isClientMonthView() {
      if (matrixSelected) return null;
      if (reportIndex === 1 && selectedView()[1] === 'finance-client-month') return financeClientMonth;
      return clientMonth && reportIndex === 0 && selectedView()[0] === 'Ventas Mes a Mes 2' ? clientMonth : null;
    }
    function isFactorView() {
      if (matrixSelected) return null;
      if (reportIndex === 1 && selectedView()[1] === 'finance-factor') return financeFactor;
      if (reportIndex === 3 && selectedView()[1] === 'budget-factor') return budgetFactor;
      return factor && reportIndex === 0 && selectedView()[0] === 'Validación factor Conversión' ? factor : null;
    }
    function isBudgetSalesView() {
      return budget && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Presupuesto Comercial Ventas';
    }
    function isBudgetMarginView() {
      return budgetMargin && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Presupuesto Comercial Margen';
    }
    function isBudgetFamilyView() {
      return budgetFamily && !matrixSelected && reportIndex === 0 && selectedView()[0] === 'Presupuesto Comercial Familia';
    }
    function isManagementExecutionView() {
      return managementExecution && !matrixSelected && reportIndex === 2 && selectedView()[1] === 'management-budget-execution';
    }
    function isBudgetSummaryView() {
      return budgetSummary && !matrixSelected && reportIndex === 3 && selectedView()[1] === 'budget-summary';
    }
    function comparisonMode() {
      if (!comparisons || matrixSelected || reportIndex !== 0) return null;
      if (selectedView()[0] === 'Comparativa anual x C.Op x Vend') return annual ? 'annual-full' : 'annual';
      if (selectedView()[0] === 'Ventas Mes a Mes' && !monthToMonth) return 'monthly';
      return null;
    }

    function closePicker() { picker.close(); }

    function getMonths(instanceId) {
      if (monthCache?.instanceId !== instanceId) {
        monthCache = {instanceId, promise: fetchMatrixMonths(source, periods, instanceId)};
      }
      const pending = monthCache;
      return pending.promise.catch(error => {
        if (monthCache === pending) monthCache = undefined;
        throw error;
      });
    }

    async function renderData() {
      const ticket = ++refresh;
      const mode = selectedView()[1];
      supplemental.replaceChildren();
      supplemental.hidden = !['quantity', 'monthly', 'documents'].includes(mode);
      if (supplemental.hidden) return;

      // The existing Sales client exposes its verified selection only after
      // showing the results. Reuse those points and identity without reading UI text.
      if ((mode === 'quantity' && results.hidden) || controls.busy() || typeof state === 'undefined' || !state.identity) {
        supplemental.append(reportNode('p', 'Esperando la selección de la matriz.', 'muted'));
        return;
      }
      try {
        if (mode === 'quantity') {
          quantityReport(supplemental, state.trend.points);
        } else if (mode === 'documents') {
          supplemental.append(reportNode('p', 'Consultando documentos…', 'muted'));
          const selection = controls.selected();
          const period = byMonth.get(selection.month + '-01');
          const params = selection.values.customer ? {customer: selection.values.customer} : {};
          const response = await requestMatrixPeriod(period, state.identity.instance_id, 'summary', params);
          if (ticket !== refresh) return;
          supplemental.replaceChildren(reportNode('h3', 'Documentos representados en la matriz'),
            reportNode('strong', intFormat.format(response.counts.selected_represented_headers), 'sales-report-document-count'),
            reportNode('p', periodFormat.format(new Date(period.range_start + 'T00:00:00Z')) +
              ' · Incluye todos los tipos documentales de la selección.', 'muted'));
        } else {
          supplemental.append(reportNode('p', 'Cargando totales por mes…', 'muted'));
          const months = await getMonths(state.identity.instance_id);
          if (ticket !== refresh) return;
          supplemental.replaceChildren();
          const selection = controls.selected();
          const profile = filterConfig();
          monthlyReport(supplemental, months, selection.month.slice(0, 4),
            profile.fields.includes('month') ? selection.month : null);
        }
      } catch (error) {
        if (ticket !== refresh || error.name === 'AbortError') return;
        const retry = reportNode('button', 'Volver a intentar', 'btn ghost');
        retry.type = 'button';
        retry.addEventListener('click', renderData);
        supplemental.replaceChildren(reportNode('p', 'No se pudieron comprobar los datos de la matriz.'), retry);
      }
    }

    async function renderPriorYear(metrics) {
      const grid = metrics.querySelector('.sales-kpis:not(.sales-executed)');
      const branch = find('salesParameter').value;
      if (!grid || branch !== 'Ventas' || !state.scope || !state.filters) return;
      const date = state.scope.range_start;
      const year = String(Number(date.slice(0, 4)) - 1);
      const month = year + date.slice(4);
      const card = reportNode('div', null, 'sales-kpi sales-report-prior-year');
      const value = reportNode('dd', '—', 'sales-value');
      card.append(reportNode('dt', 'Ejecutado · ' + year), value);
      grid.append(card);
      const explain = text => value.append(reportNode('p', text));
      if (state.filters.document_date_from !== date ||
          state.filters.document_date_to_exclusive !== state.scope.range_end_exclusive ||
          Object.keys(filters).some(key => state.filters[key])) {
        explain('Disponible para el mes completo sin filtros adicionales.');
        return;
      }
      if (!byMonth.has(month)) {
        explain('Sin datos para el mismo mes de ' + year + '.');
        return;
      }
      try {
        const months = await getMonths(state.identity.instance_id);
        if (!card.isConnected) return;
        const current = months.find(entry => entry.period.range_start === date);
        const prior = months.find(entry => entry.period.range_start === month);
        if (current && compatibleMonths(current, prior)) {
          value.textContent = fixedDecimal(matrixSales(prior)) ?? '—';
          explain('Mismo mes completo de ' + year + '.');
        } else {
          explain('Sin un total comparable para el mismo mes.');
        }
      } catch {
        if (card.isConnected) explain('No se pudo comprobar el mismo mes de ' + year + '.');
      }
    }

    function refreshResults() {
      if (controls.busy()) return;
      const [, mode, gapKeys] = selectedView();
      if (comparisonMode() || isQuantityView() || quantityReport() || currentFinanceMatrix() ||
          isManagementIntegratorView() || isManagementSummaryView() || salesByFamilyReport() ||
          isManagementParticipationView() || isFamilyView() || isParticipationView() ||
          isInvoicesView() || isRankingView() || isReceivablesView() || isAccountClientsView() ||
          isParetoView() || isPreventionView() || isClientStatusView() || isProductStatusView() ||
          isInventoryRotationView() || isUnitFamilyView() || isMonthToMonthView() || isClientMonthView() ||
          isFactorView() || isBudgetSalesView() || isBudgetMarginView() || isBudgetFamilyView() ||
          isManagementExecutionView() || isBudgetSummaryView()) return;
      if (isGeneralView()) {
        controls.show(null);
        general.show(true);
        return;
      }
      controls.show(filterConfig());
      const metrics = find('salesMetrics');
      metrics.querySelector('.sales-report-pending-kpi')?.remove();
      metrics.querySelector('.sales-report-prior-year')?.remove();
      const budget = gapKeys.find(key => key.startsWith('budget'));
      const grid = mode === 'summary' && !results.hidden && metrics.querySelector('.sales-kpis:not(.sales-executed)');
      if (grid && budget) {
        const card = reportNode('div', null, 'sales-kpi sales-report-pending-kpi');
        card.append(reportNode('dt', reportGaps[budget][0]));
        const value = reportNode('dd', 'Pendiente', 'sales-value sales-missing');
        value.append(reportNode('p', reportGaps[budget][1]));
        card.append(value);
        grid.append(card);
      }
      if (grid && !general && reportIndex === 0 && selectedView()[0] === 'Resumen de Ventas General') renderPriorYear(metrics);
      renderData();
    }

    function renderView() {
      const [title, mode, gapKeys] = selectedView();
      const comparative = comparisonMode();
      const showAnnual = comparative === 'annual-full';
      annual?.show(showAnnual);
      heading.textContent = title;
      main.dataset.salesView = mode ?? 'pending';
      const showParticipation = isParticipationView();
      participation?.show(Boolean(showParticipation));
      main.toggleAttribute('data-participation-view', Boolean(showParticipation));
      const showFamily = isFamilyView();
      family?.show(Boolean(showFamily));
      main.toggleAttribute('data-family-view', Boolean(showFamily));
      const showSalesInvoices = isInvoicesView();
      const showBudgetInvoices = budgetInvoices && !matrixSelected && reportIndex === 3 && mode === 'budget-invoices';
      const showInvoices = showSalesInvoices || showBudgetInvoices;
      invoices?.show(Boolean(showSalesInvoices));
      budgetInvoices?.show(Boolean(showBudgetInvoices));
      main.toggleAttribute('data-invoices-view', Boolean(showInvoices));
      const showRanking = isRankingView();
      ranking?.show(Boolean(showRanking));
      const showBudgetRanking = budgetRanking && !matrixSelected && reportIndex === 3 && mode === 'budget-ranking';
      budgetRanking?.show(Boolean(showBudgetRanking));
      main.toggleAttribute('data-ranking-view', Boolean(showRanking || showBudgetRanking));
      const showReceivables = isReceivablesView();
      for (const [kind, view] of receivables) view.show(kind === showReceivables);
      main.toggleAttribute('data-receivables-view', Boolean(showReceivables));
      const showAccountClients = isAccountClientsView();
      accountClients?.show(Boolean(showAccountClients && showAccountClients === accountClients));
      budgetAccountClients?.show(Boolean(showAccountClients && showAccountClients === budgetAccountClients));
      main.toggleAttribute('data-account-clients-view', Boolean(showAccountClients));
      const showPareto = isParetoView();
      pareto?.show(Boolean(showPareto && showPareto === pareto));
      budgetPareto?.show(Boolean(showPareto && showPareto === budgetPareto));
      main.toggleAttribute('data-pareto-view', Boolean(showPareto));
      const showSalesPrevention = isPreventionView();
      const showManagementPrevention = managementPrevention && !matrixSelected && reportIndex === 2 &&
        selectedView()[1] === 'management-prevention';
      const showBudgetPrevention = budgetPrevention && !matrixSelected && reportIndex === 3 &&
        selectedView()[1] === 'budget-prevention';
      const showPrevention = showSalesPrevention || showManagementPrevention || showBudgetPrevention;
      prevention?.show(Boolean(showSalesPrevention));
      managementPrevention?.show(Boolean(showManagementPrevention));
      budgetPrevention?.show(Boolean(showBudgetPrevention));
      main.toggleAttribute('data-prevention-view', Boolean(showPrevention));
      const showSalesClientStatus = isClientStatusView();
      const showManagementClientStatus = managementClientStatus && !matrixSelected && reportIndex === 2 &&
        selectedView()[1] === 'management-client-status';
      const showBudgetClientStatus = budgetClientStatus && !matrixSelected && reportIndex === 3 &&
        selectedView()[1] === 'budget-client-status';
      const showClientStatus = showSalesClientStatus || showManagementClientStatus || showBudgetClientStatus;
      clientStatus?.show(Boolean(showSalesClientStatus));
      managementClientStatus?.show(Boolean(showManagementClientStatus));
      budgetClientStatus?.show(Boolean(showBudgetClientStatus));
      main.toggleAttribute('data-client-status-view', Boolean(showClientStatus));
      const showSalesProductStatus = isProductStatusView();
      const showManagementProductStatus = managementProductStatus && !matrixSelected && reportIndex === 2 &&
        selectedView()[1] === 'management-product-status';
      const showBudgetProductStatus = budgetProductStatus && !matrixSelected && reportIndex === 3 &&
        selectedView()[1] === 'budget-product-status';
      const showProductStatus = showSalesProductStatus || showManagementProductStatus || showBudgetProductStatus;
      productStatus?.show(Boolean(showSalesProductStatus));
      managementProductStatus?.show(Boolean(showManagementProductStatus));
      budgetProductStatus?.show(Boolean(showBudgetProductStatus));
      main.toggleAttribute('data-product-status-view', Boolean(showProductStatus));
      const showRotation = isInventoryRotationView();
      inventoryRotation?.show(showRotation === inventoryRotation);
      financeRotation?.show(showRotation === financeRotation);
      managementRotation?.show(showRotation === managementRotation);
      budgetRotation?.show(showRotation === budgetRotation);
      main.toggleAttribute('data-rotation-view', Boolean(showRotation));
      const showUnitFamily = isUnitFamilyView();
      unitFamily?.show(showUnitFamily === unitFamily);
      budgetUnitFamily?.show(showUnitFamily === budgetUnitFamily);
      main.toggleAttribute('data-unit-family-view', Boolean(showUnitFamily));
      const showMonthToMonth = isMonthToMonthView();
      monthToMonth?.show(showMonthToMonth === monthToMonth);
      budgetMonth?.show(showMonthToMonth === budgetMonth);
      budgetVendorMonth?.show(showMonthToMonth === budgetVendorMonth);
      budgetFamilyMonth?.show(showMonthToMonth === budgetFamilyMonth);
      const showClientMonth = isClientMonthView();
      clientMonth?.show(showClientMonth === clientMonth);
      financeClientMonth?.show(showClientMonth === financeClientMonth);
      main.toggleAttribute('data-month-to-month-view', Boolean(showMonthToMonth || showClientMonth));
      const showFactor = isFactorView();
      factor?.show(showFactor === factor);
      financeFactor?.show(showFactor === financeFactor);
      budgetFactor?.show(showFactor === budgetFactor);
      main.toggleAttribute('data-factor-view', Boolean(showFactor));
      const showBudget = isBudgetSalesView();
      budget?.show(Boolean(showBudget));
      const showBudgetMargin = isBudgetMarginView();
      budgetMargin?.show(Boolean(showBudgetMargin));
      const showBudgetFamily = isBudgetFamilyView();
      budgetFamily?.show(Boolean(showBudgetFamily));
      const showManagementExecution = isManagementExecutionView();
      managementExecution?.show(Boolean(showManagementExecution));
      const showBudgetSummary = isBudgetSummaryView();
      budgetSummary?.show(Boolean(showBudgetSummary));
      main.toggleAttribute('data-budget-summary-view', Boolean(showBudgetSummary));
      const showCityMap = cityMap && reportIndex === 0 && title === 'Ventas Mapa (Piloto)';
      cityMap?.show(Boolean(showCityMap));
      const visibleQuantity = quantityReport();
      financeQuantity?.show(Boolean(visibleQuantity && visibleQuantity === financeQuantity));
      budgetQuantity?.show(Boolean(visibleQuantity && visibleQuantity === budgetQuantity));
      main.toggleAttribute('data-finance-quantity-view', Boolean(visibleQuantity));
      const financeMatrix = currentFinanceMatrix();
      for (const matrix of financeMatrices.values()) matrix.show(matrix === financeMatrix);
      const showManagementIntegrator = isManagementIntegratorView();
      managementIntegrator?.show(Boolean(showManagementIntegrator));
      const showManagementSummary = isManagementSummaryView();
      managementSummary?.show(Boolean(showManagementSummary));
      const visibleFamily = salesByFamilyReport();
      managementFamily?.show(Boolean(visibleFamily && visibleFamily === managementFamily));
      budgetSalesByFamily?.show(Boolean(visibleFamily && visibleFamily === budgetSalesByFamily));
      const showManagementParticipation = isManagementParticipationView();
      managementParticipation?.show(Boolean(showManagementParticipation));
      const showBudgetParticipation = budgetParticipation && !matrixSelected && reportIndex === 3 &&
        selectedView()[1] === 'budget-participation';
      budgetParticipation?.show(Boolean(showBudgetParticipation));
      const showBudgetAnnual = budgetAnnual && !matrixSelected && reportIndex === 3 && mode === 'budget-annual';
      budgetAnnual?.show(Boolean(showBudgetAnnual));
      main.toggleAttribute('data-finance-matrix-view', Boolean(financeMatrix || showManagementIntegrator ||
        showManagementSummary || visibleFamily || showManagementParticipation || showBudgetParticipation || showBudgetAnnual));
      if (showFamily || showParticipation || showInvoices || showRanking || showReceivables || showAccountClients ||
          showPareto || showPrevention || showClientStatus || showProductStatus || showRotation || showUnitFamily ||
          showMonthToMonth || showClientMonth || showFactor || showBudget || showBudgetMargin || showBudgetFamily ||
          showManagementExecution || showBudgetSummary || showCityMap || visibleQuantity || financeMatrix || showManagementIntegrator || showManagementSummary ||
          visibleFamily || showManagementParticipation || showBudgetParticipation || showBudgetAnnual || showBudgetRanking) {
        general?.show(false);
        comparisons?.show(null);
        quantity?.show(false);
        controls.show(null);
        delete main.dataset.generalCoverage;
        delete main.dataset.salesComparison;
        delete main.dataset.quantityView;
        generalScope.textContent = 'Compañía 1';
        summary.hidden = trend.hidden = detail.hidden = true;
        gapsPanel.hidden = supplemental.hidden = find('salesStatus').hidden = true;
        find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';
        return;
      }
      if (isQuantityView()) {
        general?.show(false);
        comparisons?.show(null);
        controls.show(null);
        delete main.dataset.generalCoverage;
        delete main.dataset.salesComparison;
        main.dataset.quantityView = '';
        generalScope.textContent = typeof state !== 'undefined' && state.scope
          ? 'Compañía ' + state.scope.company_native_code + ' · Demostración' : 'Compañía 1';
        summary.hidden = trend.hidden = detail.hidden = true;
        gapsPanel.hidden = supplemental.hidden = find('salesStatus').hidden = true;
        find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';
        quantity.show(true);
        return;
      }
      quantity?.show(false);
      delete main.dataset.quantityView;
      comparisons?.show(showAnnual ? null : comparative);
      if (comparative) {
        general?.show(false);
        delete main.dataset.generalCoverage;
        main.dataset.salesComparison = showAnnual ? 'annual' : comparative;
        controls.show(null);
        summary.hidden = trend.hidden = detail.hidden = true;
        gapsPanel.hidden = supplemental.hidden = find('salesStatus').hidden = true;
        if (showAnnual) generalScope.textContent = 'Compañía 1';
        find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';
        return;
      }
      delete main.dataset.salesComparison;
      if (isGeneralView()) {
        controls.show(null);
        summary.hidden = trend.hidden = detail.hidden = true;
        gapsPanel.hidden = supplemental.hidden = true;
        find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';
        general.show(true);
        return;
      }
      if (general) general.show(false);
      summary.classList.remove('sales-general-historical');
      delete main.dataset.generalCoverage;
      find('salesStatus').hidden = false;
      find('salesProvenanceLimits').textContent = 'Ejemplos ficticios preparados para demostrar los filtros y visuales de Ventas.';
      find('salesSummaryTitle').textContent = mode === 'matrix' ? 'Indicadores' : 'Indicadores de la matriz conciliada';
      summary.hidden = !['matrix', 'summary'].includes(mode);
      trend.hidden = !['matrix', 'summary'].includes(mode);
      detail.hidden = mode !== 'matrix';
      gapsPanel.hidden = !gapKeys.length;
      gapsPanel.replaceChildren();
      if (gapKeys.length) {
        const content = mode ? reportNode('details') : gapsPanel;
        content.append(reportNode(mode ? 'summary' : 'h3', 'Datos y reglas pendientes'));
        const gapList = reportNode('div', null, 'sales-report-gap-list');
        for (const key of gapKeys) {
          const [label, dependency] = reportGaps[key];
          const item = reportNode('article', null, 'sales-report-gap');
          item.append(reportNode('h4', label), reportNode('p', dependency));
          gapList.append(item);
        }
        content.append(gapList);
        if (mode) gapsPanel.append(content);
      }
      if (controls.busy()) controls.show(filterConfig());
      else refreshResults();
    }

    function selectReport(index, asMatrix = false) {
      closePicker();
      reportIndex = index;
      matrixSelected = asMatrix;
      Array.from(reportButtons.children).forEach((button, position) => {
        button.setAttribute('aria-pressed', String(position === reportIndex));
      });
      renderView();
    }

    reportCatalog.forEach((report, index) => {
      const button = reportNode('button', report.name, 'sales-report-button');
      button.type = 'button';
      button.addEventListener('click', () => selectReport(index));
      reportButtons.append(button);
    });
    document.addEventListener('pacific:compras', closePicker);
    const observer = new MutationObserver(refreshResults);
    observer.observe(results, {attributes: true, attributeFilter: ['hidden']});
    observer.observe(find('salesFilters'), {attributes: true, attributeFilter: ['hidden']});
    selectReport(0);
  }

  showModule();
})();
