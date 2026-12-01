'use strict';

(() => {
  if (location.pathname !== '/pacific-web-demo/finanzas/') return;
  const purchasesLink = document.querySelector('.nav-list[aria-label="Módulos"] > a.nav-btn[href="/pacific-web-demo/"]');
  if (!purchasesLink) return;

  fetch('/', {cache: 'no-store'}).then(async response => {
    if (!response.ok) return;
    const home = new DOMParser().parseFromString(await response.text(), 'text/html');
    const entry = home.querySelector('.sales-report-nav a[href="/pacific-web-demo/compras/dim/"]');
    if (entry) purchasesLink.href = entry.getAttribute('href');
  }).catch(() => null);
})();

window.pacificSalesViewCatalog = (() => {
  const catalogDetails = {
    'Resumen de Ventas General': ['summary', 'Ejecutado · Margen', 'Revisa ventas, costo y margen por unidad y vendedor, junto con los principales clientes y productos.'],
    'Análisis Cantidad': ['trend', 'Volumen · Unidades', 'Sigue el volumen vendido y su evolución por unidad de medida.'],
    'Ventas x Familia': ['bars', 'Familia · Ventas', 'Compara ventas y margen por familia de productos y consulta sus principales clientes.'],
    'Participación x Familia x producto': ['share', 'Participación · Margen', 'Explora el peso y la rentabilidad de familias y productos dentro de las ventas.'],
    'Comparativa anual x C.Op x Vend': ['trend', 'Actual · Año anterior', 'Compara los meses publicados del año con el mismo corte anterior, por unidad, centro de operación y vendedor.'],
    'Conteo de facturas': ['table', 'Facturas · Período', 'Revisa el conteo de facturas del período y su composición por tipo de documento.'],
    'Ranking': ['rank', 'Posición · Ventas', 'Consulta las posiciones y compara el aporte de los primeros resultados.'],
    'Edades de Cartera': ['aging', 'Saldo · Vencimiento', 'Examina los saldos de cartera por antigüedad y los clientes con mayor saldo.'],
    'Clientes x Vendedor': ['tree', 'Vendedor · Cliente', 'Consulta la cartera de clientes asignada a cada vendedor.'],
    'Pareto Clientes': ['pareto', 'Ventas · Acumulado', 'Identifica qué clientes concentran las ventas y cómo crece su participación acumulada.'],
    'Prevenir Perdida de Clientes': ['trend', 'Actividad · Riesgo', 'Ubica clientes con señales de caída en compras o inactividad para priorizar el seguimiento.'],
    'Estado de clientes': ['status', 'Cliente · Estado', 'Revisa el estado comercial de los clientes y su actividad de compra.'],
    'Estado de Productos': ['status', 'Producto · Estado', 'Consulta el estado de los productos a partir de su comportamiento de ventas.'],
    'Rotación de inventario': ['trend', 'Existencias · Rotación', 'Relaciona las existencias con la venta reciente para revisar la rotación por producto y bodega.'],
    'U. Negocio/Familia': ['tree', 'Familia · Artículo', 'Compara ventas o cantidad por familia y artículo, con el filtro de unidad de negocio.'],
    'Ventas Mes a Mes': ['table', 'Ejecutado · Margen LY', 'Compara ventas, cantidad y margen por período, con detalle hasta cliente, familia y artículo.'],
    'Ventas Mes a Mes 2': ['table', 'Ejecutado · Participación', 'Compara el ejecutado por cliente, mes, familia y artículo y su participación en la selección.'],
    'Validación factor Conversión': ['table', 'Unidad · Factor', 'Consulta el factor de conversión del catálogo por familia, artículo y unidad.'],
    'Presupuesto Comercial Ventas': ['budget', 'Meta · Ejecutado', 'Compara las ventas ejecutadas con el presupuesto comercial.'],
    'Presupuesto Comercial Margen': ['budget', 'Meta · Margen', 'Compara el margen obtenido con el margen presupuestado.'],
    'Presupuesto Comercial Familia': ['budget', 'Familia · Meta', 'Consulta el presupuesto y su ejecución por familia de productos.'],
    'Ventas Mapa (Piloto)': ['map', 'Ciudad · Ventas', 'Explora la distribución geográfica de las ventas por ciudad.'],
    'Ventas x Cliente': ['rank', 'Cliente · Ventas', 'Compara ventas por cliente y revisa su aporte al resultado del período.'],
    'Ventas x Familia Var': ['trend', 'Familia · Variación', 'Identifica qué familias suben o bajan frente al período de comparación.'],
    'Ventas x UdeN x Familia': ['tree', 'Unidad · Familia', 'Cruza unidades de negocio y familias para examinar la composición de las ventas.'],
    'Resumen de Cartera': ['aging', 'Saldo · Estado', 'Consulta los saldos de cartera y su distribución por vencimiento.'],
    'Factor Conversión': ['table', 'Artículo · Factor', 'Consulta los factores que relacionan la unidad nativa con la unidad comercial de cada artículo.'],
    'Resumen de Ventas General Mes a Mes': ['trend', 'Mes · Ejecutado', 'Revisa la evolución mensual y los comparativos de ventas.'],
    'Ventas x Familia x tipo Inv': ['tree', 'Familia · Inventario', 'Revisa ventas por familia y tipo de inventario, junto con su comparativo.'],
    'Ventas comisiones': ['table', 'Vendedor · Factura', 'Consulta ventas, costo unitario promedio y margen hasta documento y artículo.'],
    'Ventas x Ciudad': ['tree', 'Geografía · Unidad de negocio', 'Consulta el desempeño por país, departamento y ciudad y cruza la selección con la unidad de negocio.'],
    'Resumen Integrador': ['summary', 'Ventas · Rentabilidad', 'Consulta ventas y rentabilidad de Integrador y desglosa el resultado por cliente y artículo.'],
    'Ejecución presupuestal x Familia': ['budget', 'Familia · Avance', 'Revisa el avance frente al presupuesto de cada familia.'],
    'Presupuesto Comercial x Vend': ['table', 'Vendedor · Mes', 'Compara el mes actual con el anterior y desglosa por vendedor.'],
    'Presupuesto Comercial x Familia': ['table', 'Familia · Mes', 'Compara el mes actual con el anterior y desglosa por familia.'],
  };

  const specific = {
    'Ventas Financiero': {
      'Análisis Cantidad': 'Consulta el volumen en kilos por día y las cantidades por familia, artículo, cliente y unidad de negocio.',
      'Ventas x Familia': 'Desglosa ventas, costo, cantidades y margen por familia, artículo, cliente del documento y unidad de medida.',
      'Ventas x Cliente': 'Desglosa ventas, costo, cantidades y margen por cliente del documento, familia, artículo y unidad de medida.',
      'Ventas x Familia Var': 'Consulta la dirección del margen y la cantidad por familia frente al año anterior.',
      'Ventas x UdeN x Familia': 'Desglosa ventas, costo, cantidades y margen por unidad de negocio, familia y artículo.',
      'Rotación de inventario': 'Consulta existencias por unidad y bodega, ventas móviles y cantidades por cliente con fechas por año, mes y día.',
      'Resumen de Ventas General Mes a Mes': 'Desglosa el ejecutado y la participación por cliente, mes, familia y artículo.',
    },
    'Ventas Gerencia': {
      'Resumen de Ventas General': 'Consulta ventas y rentabilidad, desglosa la matriz por cliente y artículo y compara el Top 10 con el año anterior.',
      'Ventas x Familia': 'Compara meses por familia y artículo. Consulta los principales clientes por ventas y los productos por margen.',
    },
    'Presupuesto Comercial': {
      'Resumen de Ventas General': 'Consulta ejecutado, comparativos y rankings comerciales del informe de Presupuesto.',
      'Análisis Cantidad': 'Consulta cantidades netas y kilos por familia, artículo, cliente y unidad de negocio, y la evolución diaria y acumulada.',
      'Prevenir Perdida de Clientes': 'Revisa pedidos, frecuencia y días de desfase por cliente, y abre sus facturas hasta el artículo.',
      'Estado de clientes': 'Consulta las tres ventanas de ventas y el recuento de clientes por estado de Presupuesto Comercial.',
      'Estado de Productos': 'Consulta las ventas de artículos en tres ventanas y el recuento por estado de la primera ventana.',
      'Rotación de inventario': 'Consulta existencias por bodega, cobertura de producto y cantidades por cliente en el intervalo seleccionado.',
      'Ventas x Familia': 'Compara ventas, cantidades y margen por familia, artículo y cliente, con los rankings de clientes y de productos por margen.',
      'Comparativa anual x C.Op x Vend': 'Compara ventas y año anterior por unidad y vendedor, con desglose por mes y acceso al detalle.',
      'Conteo de facturas': 'Cuenta documentos, facturas, devoluciones y clientes, con desgloses por unidad, calendario, vendedor y mes.',
      'Edades de Cartera': 'Consulta saldos y cupo de crédito, distribuye la mora por tramo y explora clientes y documentos abiertos.',
      'Clientes x Vendedor': 'Consulta los clientes asignados a cada vendedor de cuenta y su distribución por país, departamento y ciudad.',
      'Pareto Clientes': 'Identifica la concentración de ventas por cliente, la participación acumulada y su clase ABC con los filtros del informe.',
      'Ranking': 'Consulta las posiciones de clientes y familias, y compara ventas por mes, trimestre y semestre.',
      'Resumen de Ventas General Mes a Mes': 'Desglosa ejecutado, costo, margen y participación desde la unidad de negocio hasta el artículo.',
    },
  };
  const photos = {
    'Resumen de Ventas General': 'resumen',
    'Participación x Familia x producto': 'participacion-familia',
    'Comparativa anual x C.Op x Vend': 'comparativa-anual',
    'Conteo de facturas': 'conteo-facturas',
    'Ranking': 'ranking-ventas',
    'Edades de Cartera': 'edades-cartera',
    'Clientes x Vendedor': 'clientes-vendedor',
    'Pareto Clientes': 'pareto-clientes',
    'Prevenir Perdida de Clientes': 'prevenir-perdida',
    'Estado de clientes': 'estado-clientes',
    'Estado de Productos': 'estado-productos',
    'Rotación de inventario': 'rotacion-inventario',
    'U. Negocio/Familia': 'unidad-familia',
    'Ventas Mes a Mes': 'ventas-mes',
    'Ventas Mes a Mes 2': 'ventas-mes-2',
    'Validación factor Conversión': 'factor-conversion',
    'Presupuesto Comercial Ventas': 'presupuesto-ventas',
    'Presupuesto Comercial Margen': 'presupuesto-margen',
    'Presupuesto Comercial Familia': 'presupuesto-familia',
    'Ventas Mapa (Piloto)': 'ventas-mapa',
  };

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const shapes = {
    table: [
      ['path', {d: 'M3 7h114M3 18h114M3 29h114M3 40h114M3 51h114M44 7v44M82 7v44', class: 'mini-grid'}],
      ['path', {d: 'M8 13h21m22 0h18m18 0h19M8 24h27m16 0h12m24 0h19M8 35h18m25 0h20m16 0h15M8 46h21m22 0h15m21 0h23', class: 'mini-ink'}],
    ],
    tree: [
      ['path', {d: 'M14 12v35h17M14 30h17M67 6v48', class: 'mini-grid'}],
      ['path', {d: 'M10 12h40M31 30h26m-26 17h23M75 12h34m-34 18h26m-26 17h21', class: 'mini-ink'}],
    ],
    trend: [
      ['path', {d: 'M3 18h114M3 34h114M3 50h114', class: 'mini-grid'}],
      ['path', {d: 'M4 43l18-9 19 3 18-16 19 7 18-16 19 3v35H4Z', class: 'mini-fill'}],
      ['path', {d: 'M4 43l18-9 19 3 18-16 19 7 18-16 19 3', class: 'mini-ink'}],
      ['path', {d: 'M4 47l18-5 19-8 18 4 19-11 18 4 19-9', class: 'mini-accent'}],
    ],
    bars: [
      ['path', {d: 'M3 50h114M3 26h114', class: 'mini-grid'}],
      ['path', {d: 'M11 50V27h14v23m10 0V14h14v36m10 0V33h14v17m10 0V20h14v30m10 0V9h9v41', class: 'mini-fill'}],
      ['path', {d: 'M11 27h14m10-13h14m10 19h14m10-13h14m10-11h9', class: 'mini-ink'}],
    ],
    rank: [
      ['path', {d: 'M6 12h18m-18 12h15m-15 12h17m-17 12h13', class: 'mini-grid'}],
      ['path', {d: 'M31 12h79M31 24h61M31 36h42M31 48h28', class: 'mini-ink mini-wide'}],
    ],
    share: [
      ['circle', {cx: '34', cy: '29', r: '18', class: 'mini-ink mini-wide mini-ring'}],
      ['path', {d: 'M34 11a18 18 0 0 1 18 18', class: 'mini-accent mini-wide'}],
      ['path', {d: 'M66 17h40m-40 12h33m-33 12h26', class: 'mini-grid mini-wide'}],
    ],
    aging: [
      ['path', {d: 'M4 10h112v12H4Z', class: 'mini-fill'}],
      ['path', {d: 'M5 16h41', class: 'mini-ink mini-wide'}],
      ['path', {d: 'M49 16h25', class: 'mini-accent mini-wide'}],
      ['path', {d: 'M5 33h110m-110 10h110m-110 10h110M51 30v24m32-24v24', class: 'mini-grid'}],
    ],
    pareto: [
      ['path', {d: 'M3 51h114', class: 'mini-grid'}],
      ['path', {d: 'M9 51V21h13v30m10 0V29h13v22m10 0V35h13v16m10 0V41h13v10m10 0V45h13v6', class: 'mini-fill'}],
      ['path', {d: 'M6 40l21-13 21-8 22-5 22-4 22-2', class: 'mini-accent'}],
    ],
    status: [
      ['path', {d: 'M4 17h112m-112 13h112m-112 13h112', class: 'mini-grid'}],
      ['path', {d: 'M9 11h27m-27 13h36m-36 13h32m-32 13h26M81 11h20m-20 13h24m-24 13h20m-20 13h25', class: 'mini-ink'}],
      ['path', {d: 'M71 11h1m-1 13h1m-1 13h1m-1 13h1', class: 'mini-accent mini-wide'}],
    ],
    budget: [
      ['path', {d: 'M16 50h92M16 27h92', class: 'mini-grid'}],
      ['path', {d: 'M22 50V25h12v25m21 0V11h12v39m21 0V23h12v27', class: 'mini-fill'}],
      ['path', {d: 'M30 50V18m33 32V20m33 30V12', class: 'mini-ink mini-wide'}],
    ],
    map: [
      ['path', {d: 'M15 0v56M43 0v56M74 0v56M101 0v56M0 13h120M0 32h120M0 48h120', class: 'mini-grid'}],
      ['path', {d: 'M18 42l12-22 20 2 7-13 19 1 14 16 17 3-12 16-25 2-15 8-12-12Z', class: 'mini-fill'}],
      ['circle', {cx: '48', cy: '29', r: '5', class: 'mini-point'}],
      ['circle', {cx: '72', cy: '18', r: '4', class: 'mini-point'}],
      ['circle', {cx: '81', cy: '38', r: '6', class: 'mini-point'}],
    ],
  };
  shapes.summary = shapes.trend;

  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== null) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const normalized = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const detailsByTitle = new Map(Object.entries(catalogDetails).map(([title, details]) => [normalized(title), details]));

  function miniature(entry) {
    const figure = node('span', null, 'view-catalog-preview');
    figure.setAttribute('aria-hidden', 'true');
    const frame = node('span', null, 'view-catalog-preview-frame');
    if (entry.photo || entry.previewUrl) {
      const img = node('img', null, 'view-catalog-photo');
      img.src = entry.previewUrl || '/pacific-web-demo/static/sales-view-previews/' + entry.photo + '.jpg';
      img.alt = '';
      img.loading = 'lazy';
      frame.append(img);
    } else {
      frame.classList.add('view-catalog-sketch');
      frame.append(node('span', entry.legend, 'view-catalog-legend'));
      const svg = document.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('viewBox', '0 0 120 56');
      for (const [tag, attributes] of shapes[entry.shape]) {
        const shape = document.createElementNS(svgNamespace, tag);
        for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
        svg.append(shape);
      }
      frame.append(svg);
    }
    const periods = {'comparativa-anual': 'ene.–oct. 2026', 'conteo-facturas': '2024–oct. 2026',
      'financiero-var': 'ene.–14 nov. 2026', 'financiero-unidad': 'ene.–14 nov. 2026',
      'financiero-cartera-edades': '15 nov. 2026', 'financiero-cartera-resumen': '15 nov. 2026',
      'financiero-rotacion': '15 nov. 2026', 'financiero-factor': '15 nov. 2026',
      'financiero-resumen-mensual': 'ene.–14 nov. 2026',
      'financiero-tipo-inventario': 'Punto Polo · ene.–11 nov. 2026',
      'financiero-comisiones': 'Food Service · ene.–14 nov. 2026',
      'financiero-ciudad': 'ene.–14 nov. 2026',
      'gerencia-integrador': 'ene.–14 nov. 2026',
      'gerencia-resumen': 'ene.–14 nov. 2026',
      'gerencia-familia': 'ene.–14 nov. 2026',
      'gerencia-participacion': 'ene.–14 nov. 2026',
      'gerencia-prevencion': 'jun. 2021–14 nov. 2026',
      'gerencia-estado-clientes': '16 nov. 2026',
      'gerencia-estado-productos': '16 nov. 2026',
      'gerencia-rotacion': '15 nov. 2026',
      'gerencia-ejecucion-familia': '16 nov. 2026',
      'presupuesto-resumen': 'ene.–14 nov. 2026',
      'presupuesto-cantidad': 'ene.–14 nov. 2026',
      'presupuesto-ventas-familia': 'ene.–14 nov. 2026', 'presupuesto-participacion': 'ene.–14 nov. 2026',
      'presupuesto-comparativa': 'ene.–14 nov. 2026', 'presupuesto-ranking': 'ene.–14 nov. 2026',
      'presupuesto-facturas': '2024–14 nov. 2026', 'presupuesto-cartera-edades': 'mora al 16 nov. 2026',
      'presupuesto-clientes-vendedor': '15 nov. 2026',
      'presupuesto-pareto': 'ene.–14 nov. 2026 · Activo',
      'presupuesto-prevencion': 'ene.–14 nov. 2026 · Activo',
      'presupuesto-estado-clientes': '16 nov. 2026',
      'presupuesto-estado-productos': '16 nov. 2026',
      'presupuesto-rotacion': '2026 · stock al 16 nov.',
      'presupuesto-unidad-familia': '2026 · cantidad',
      'presupuesto-mensual': '2026 · cantidad',
      'presupuesto-factor': '16 nov. 2026',
      'presupuesto-comparativa-vendedor': '2026 · cantidad',
      'presupuesto-comparativa-familia': '2026 · cantidad',
      'ranking-ventas': '2024–oct. 2026', 'edades-cartera': '14 nov. 2026', 'clientes-vendedor': '14 nov. 2026',
      'pareto-clientes': '2025 · Activo', 'prevenir-perdida': 'ene.–14 nov. 2026', 'estado-clientes': '14 nov. 2026',
      'estado-productos': '14 nov. 2026', 'rotacion-inventario': '14 nov. 2026'};
    const caption = entry.previewCaption || 'Captura · ' + (periods[entry.photo] ?? 'ene. 2026');
    figure.append(frame, node('span', entry.photo || entry.previewUrl ? caption : 'Esquema', 'view-catalog-caption'));
    return figure;
  }

  function create({trigger, reports, activeReport, current, onSelect, onMatrix, describe,
                   moduleName = 'Ventas', pickerId = 'salesReportPicker',
                   searchId = 'salesReportSearch',
                   searchPlaceholder = 'Ej. cartera, vendedor o presupuesto',
                   shortNames = ['Todos', 'Ventas', 'Financiero', 'Gerencia', 'Presupuesto']}) {
    const financePhotos = {'Análisis Cantidad': 'financiero-cantidad', 'Ventas x Familia': 'financiero-familia',
      'Ventas x Cliente': 'financiero-cliente', 'Ventas x Familia Var': 'financiero-var', 'Ventas x UdeN x Familia': 'financiero-unidad',
      'Edades de Cartera': 'financiero-cartera-edades', 'Resumen de Cartera': 'financiero-cartera-resumen',
      'Rotación de inventario': 'financiero-rotacion', 'Factor Conversión': 'financiero-factor',
      'Resumen de Ventas General Mes a Mes': 'financiero-resumen-mensual',
      'Ventas x Familia x tipo Inv': 'financiero-tipo-inventario',
      'Ventas comisiones': 'financiero-comisiones', 'Ventas x Ciudad': 'financiero-ciudad'};
    const entries = reports.map(({name, views}, index) => views.map(([title, mode], position) => {
      if (describe) {
        const presentation = describe(index, position);
        return {title, mode, index, position, name, ...presentation,
          search: normalized([title, name, presentation.description].join(' '))};
      }
      const [shape, legend, fallback] = detailsByTitle.get(normalized(title));
      const description = specific[name]?.[title] ?? fallback;
      const managementPhotos = {'Resumen Integrador': 'gerencia-integrador', 'Resumen de Ventas General': 'gerencia-resumen',
        'Ventas x Familia': 'gerencia-familia', 'Participación x Familia x producto': 'gerencia-participacion',
        'Prevenir Perdida de Clientes': 'gerencia-prevencion', 'Estado de clientes': 'gerencia-estado-clientes',
        'Estado de Productos': 'gerencia-estado-productos', 'Rotación de Inventario': 'gerencia-rotacion',
        'Ejecución presupuestal x Familia': 'gerencia-ejecucion-familia'};
      const photo = index === 2 ? managementPhotos[title]
        : index === 1 ? financePhotos[title] : index === 0 ? photos[title]
          : title === 'Resumen de Ventas General' ? 'presupuesto-resumen'
          : title === 'Análisis Cantidad' ? 'presupuesto-cantidad'
          : title === 'Ventas x Familia' ? 'presupuesto-ventas-familia'
          : title === 'Participación x Familia x producto' ? 'presupuesto-participacion'
          : title === 'Comparativa anual x C.Op x Vend' ? 'presupuesto-comparativa'
          : title === 'Conteo de facturas' ? 'presupuesto-facturas'
          : title === 'Edades de Cartera' ? 'presupuesto-cartera-edades'
          : title === 'Clientes x Vendedor' ? 'presupuesto-clientes-vendedor'
          : title === 'Pareto Clientes' ? 'presupuesto-pareto'
          : title === 'Prevenir Perdida de Clientes' ? 'presupuesto-prevencion'
          : title === 'Estado de clientes' ? 'presupuesto-estado-clientes'
          : title === 'Estado de Productos' ? 'presupuesto-estado-productos'
          : title === 'Rotación de inventario' ? 'presupuesto-rotacion'
          : title === 'U. Negocio/Familia' ? 'presupuesto-unidad-familia'
          : title === 'Resumen de Ventas General Mes a Mes' ? 'presupuesto-mensual'
          : title === 'Presupuesto Comercial x Vend' ? 'presupuesto-comparativa-vendedor'
          : title === 'Presupuesto Comercial x Familia' ? 'presupuesto-comparativa-familia'
          : title === 'Validación factor Conversión' ? 'presupuesto-factor'
          : title === 'Ranking' ? 'presupuesto-ranking' : undefined;
      return {title, mode, index, position, name, description, shape, legend, photo,
        search: normalized([title, name, description].join(' '))};
    }));
    const total = entries.reduce((sum, group) => sum + group.length, 0);
    const dialog = node('dialog', null, 'view-catalog');
    dialog.id = pickerId;
    dialog.setAttribute('aria-labelledby', pickerId + 'Title');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.setAttribute('aria-expanded', 'false');
    const header = node('header', null, 'view-catalog-header');
    const heading = node('h2', 'Vistas de ' + moduleName, 'view-catalog-title');
    heading.id = pickerId + 'Title';
    const pendingCount = entries.flat().filter(entry => entry.mode === 'pending').length;
    const availableCount = total - pendingCount;
    const subtitle = node('p', pendingCount
      ? availableCount + (availableCount === 1 ? ' disponible' : ' disponibles') + ' · ' + pendingCount + ' pendientes de cotejo'
      : total + ' vistas en ' + reports.length + (reports.length === 1 ? ' informe' : ' informes'));
    const intro = node('div', null);
    intro.append(heading, subtitle);
    const dismiss = node('button', '×', 'view-catalog-dismiss');
    dismiss.type = 'button';
    dismiss.setAttribute('aria-label', 'Cerrar catálogo de vistas');
    header.append(intro, dismiss);
    const controls = node('div', null, 'view-catalog-controls');
    const label = node('label', 'Buscar vistas', 'view-catalog-label');
    label.htmlFor = searchId;
    const search = node('input', null, 'view-catalog-search');
    search.type = 'search';
    search.id = label.htmlFor;
    search.placeholder = searchPlaceholder;
    search.autocomplete = 'off';
    const reportFilters = node('div', null, 'view-catalog-filters');
    reportFilters.setAttribute('role', 'group');
    reportFilters.setAttribute('aria-label', 'Filtrar por informe');
    const status = node('p', '', 'view-catalog-count');
    status.setAttribute('role', 'status');
    const results = node('div', null, 'view-catalog-results');
    controls.append(label, search, reportFilters, status);
    dialog.append(header, controls, results);
    if (onMatrix) {
      const footer = node('footer', null, 'view-catalog-footer');
      const matrix = node('button', 'Abrir Matriz conciliada', 'btn ghost');
      matrix.type = 'button';
      matrix.addEventListener('click', () => { close(true); onMatrix(); });
      footer.append(matrix);
      dialog.append(footer);
    }
    document.body.append(dialog);

    let reportIndex = -1;
    let restoreFocus = true;
    let backdropPress = false;
    const filterButtons = shortNames.map((label, index) => {
      const button = node('button', label, 'view-catalog-filter');
      button.type = 'button';
      button.setAttribute('aria-label', index ? reports[index - 1].name : 'Todos los informes');
      button.addEventListener('click', () => {
        reportIndex = index - 1;
        render();
      });
      reportFilters.append(button);
      return button;
    });

    function card(entry) {
      const {title, name, description, index, position, mode, photo} = entry;
      const active = current(index, position);
      const pending = mode === 'pending';
      const item = node('li', null);
      const button = node('button', null, 'view-catalog-card');
      button.type = 'button';
      button.disabled = pending;
      button.setAttribute('aria-label', pending ? title + ' · Pendiente de cotejo' : 'Abrir ' + title + ' · ' + name);
      if (active) button.setAttribute('aria-current', 'true');
      const copy = node('span', null, 'view-catalog-copy');
      copy.append(node('span', title, 'view-catalog-card-title'));
      if (description) {
        const descriptionNode = node('span', description, 'view-catalog-description');
        descriptionNode.id = 'viewDescription-' + index + '-' + position;
        button.setAttribute('aria-describedby', descriptionNode.id);
        copy.append(descriptionNode);
      }
      const meta = node('span', null, 'view-catalog-meta');
      if (active || !mode) meta.append(node('span', active ? 'Vista actual' : 'Datos pendientes', 'view-catalog-state'));
      else if (mode === 'retained') meta.append(node('span', 'Datos de demostración', 'view-catalog-state'));
      if (pending) {
        meta.append(node('span', 'Pendiente de cotejo', 'view-catalog-state'));
      } else {
        const action = node('span', active ? 'Volver a la vista' : 'Abrir vista →', 'view-catalog-action');
        action.setAttribute('aria-hidden', 'true');
        meta.append(action);
        button.append(miniature(entry));
      }
      copy.append(meta);
      if (photo || entry.previewUrl) button.dataset.preview = 'capture';
      button.append(copy);
      button.addEventListener('click', () => {
        close(true);
        if (!active) onSelect(index, position);
      });
      item.append(button);
      return item;
    }

    function render() {
      filterButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(reportIndex === index - 1)));
      const words = normalized(search.value).split(/\s+/).filter(Boolean);
      let count = 0;
      const groups = [];
      const first = activeReport();
      const order = [first, ...entries.keys()].filter((index, position) => position === 0 || index !== first);
      for (const index of order) {
        if (reportIndex !== -1 && reportIndex !== index) continue;
        const matching = entries[index].filter(entry => words.every(word => entry.search.includes(word)));
        if (!matching.length) continue;
        count += matching.length;
        const section = node('section', null, 'view-catalog-group');
        const title = node('h3', reports[index].name, 'view-catalog-group-title');
        const list = node('ul', null, 'view-catalog-list');
        list.append(...matching.map(card));
        section.append(title, list);
        groups.push(section);
      }
      status.textContent = reportIndex === -1 && !words.length ? '' : count === 1 ? '1 vista' : count + ' vistas';
      results.replaceChildren(...groups);
      if (!count) results.append(node('p', 'No hay vistas que coincidan con la búsqueda.', 'view-catalog-empty'));
      results.scrollTop = 0;
    }

    function close(focus = false) {
      if (!dialog.open) return;
      restoreFocus = focus;
      dialog.close();
    }

    trigger.addEventListener('click', () => {
      if (dialog.open) return;
      restoreFocus = true;
      backdropPress = false;
      reportIndex = -1;
      search.value = '';
      render();
      dialog.showModal();
      document.documentElement.classList.add('view-catalog-open');
      trigger.setAttribute('aria-expanded', 'true');
      (window.matchMedia('(pointer: coarse)').matches ? dismiss : search).focus();
    });
    search.addEventListener('input', render);
    dismiss.addEventListener('click', () => close(true));
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    });
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close(true);
    });
    dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog; });
    dialog.addEventListener('click', event => {
      if (event.target === dialog && backdropPress) close(true);
      backdropPress = false;
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      document.documentElement.classList.remove('view-catalog-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus && trigger.getClientRects().length) trigger.focus({preventScroll: true});
    });
    return {close};
  }

  return {create};
})();
