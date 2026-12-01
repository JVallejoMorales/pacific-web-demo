/* Pacific local web. Exact decimal money, retained-capture API, no external requests. */
(function () {
  'use strict';
  if (location.pathname === '/pacific-web-demo/' && document.querySelector('.sales-report-nav a[href="/pacific-web-demo/compras/dim/"]')) {
    document.getElementById('mainContent').hidden = true;
    return;
  }
  if (typeof location !== 'undefined' && location.protocol === 'http:' && location.port === '8765' &&
      ['127.0.0.1', 'localhost'].includes(location.hostname)) {
    const salesLink = document.querySelector('#sidebar a[href="/pacific-web-demo/ventas/"]');
    if (salesLink) {
      const salesURL = new URL('/pacific-web-demo/ventas/', location.origin);
      salesURL.port = '8767';
      salesLink.href = salesURL.href;
    }
  }
  const moneyPattern = /^-?\d+\.\d{4}$/;
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function units(value) {
    if (typeof value !== 'string' || !moneyPattern.test(value)) throw new Error('Importe decimal no válido.');
    const negative = value.startsWith('-');
    const digits = value.replace('-', '').replace('.', '');
    return BigInt(digits) * (negative ? -1n : 1n);
  }
  function decimal(value) {
    const negative = value < 0n;
    const digits = (negative ? -value : value).toString().padStart(5, '0');
    return (negative ? '-' : '') + digits.slice(0, -4) + '.' + digits.slice(-4);
  }
  function money(value, decimals = 2) {
    if (value === null || value === undefined) return '—';
    if (![0, 2, 4].includes(decimals)) throw new Error('Escala no admitida.');
    let n = units(value), negative = n < 0n;
    if (negative) n = -n;
    const divisor = 10n ** BigInt(4 - decimals);
    n = (n + (divisor === 1n ? 0n : divisor / 2n)) / divisor;
    const scale = 10n ** BigInt(decimals);
    return (negative && n !== 0n ? '−' : '') + (n / scale).toLocaleString('es-CO') + (decimals ? ',' + (n % scale).toString().padStart(decimals, '0') : '');
  }
  function sumMoney(rows, field) { return decimal(rows.reduce((total, row) => total + units(row[field]), 0n)); }
  function date(value) {
    if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) return 'No informado';
    return value.slice(0, 10).split('-').reverse().join('/');
  }
  function csvCell(value) {
    let text = String(value ?? '');
    if ((/^[\s\uFEFF]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) && !/^-?\d+(\.\d+)?$/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  function compareRows(a, b, key, ascending = true) {
    let result;
    if (['COP', 'USD', 'quantity_base', 'factor'].includes(key)) { const x = units(a[key]), y = units(b[key]); result = x < y ? -1 : x > y ? 1 : 0; }
    else if (typeof a[key] === 'number') result = a[key] - b[key];
    else result = String(a[key] ?? '').localeCompare(String(b[key] ?? ''), 'es', {numeric:true});
    return ascending ? result : -result;
  }
  function buildQuery(values) {
    const allowed = ['import_id', 'warehouse_id', 'supplier_id', 'article_id', 'state', 'center', 'search'];
    const params = new URLSearchParams();
    for (const key of allowed) if (values[key] !== undefined && values[key] !== '') params.set(key, String(values[key]));
    return params.toString();
  }
  function contextMode(context) {
    if (!context || context.database_connected !== false) throw new Error('Origen de datos no admitido.');
    if (context.source_mode === 'capture_retained') return 'capture';
    const tls = context.tls;
    const datesValid = [context.read_started_utc, context.read_finished_utc].every(value => typeof value === 'string' && Number.isFinite(Date.parse(value)));
    if (context.source_mode === 'dwh_session_read' && context.database_read_verified === true && context.refresh_policy === 'startup_only' && datesValid && Date.parse(context.read_finished_utc) >= Date.parse(context.read_started_utc) && tls?.encrypted === true && typeof tls.trust_server_certificate === 'boolean' && tls.certificate_validated === !tls.trust_server_certificate && tls.server_identity_authenticated_by_tls === !tls.trust_server_certificate) return 'dwh';
    throw new Error('La lectura DWH no presenta un contexto completo y verificado.');
  }

  const scopeFields = ['origin_id', 'batch_id', 'company', 'period'];
  function validScope(scope) {
    return Boolean(scope) && ['origin_id', 'company'].every(key => Number.isSafeInteger(scope[key]) && scope[key] > 0)
      && typeof scope.batch_id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(scope.batch_id)
      && typeof scope.period === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(scope.period);
  }
  function assertScope(context, scope) {
    if (!validScope(context) || !validScope(scope) || scopeFields.some(key => context[key] !== scope[key])) {
      throw new Error('El origen, lote, compañía o periodo no coincide. No se mezclan conjuntos de datos.');
    }
    return true;
  }
  function scopePresentation(context) {
    if (!validScope(context)) throw new Error('El alcance de los datos está incompleto.');
    const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    const year = context.period.slice(0,4), month = months[Number(context.period.slice(5)) - 1];
    return {company: String(context.company), year, month, periodLabel: `${month} de ${year}`, label: `Compañía ${context.company} · ${month} de ${year}`};
  }

  const identityFields = ['api_contract','instance_id','source_mode','origin_id','batch_id','company','period','read_started_utc','read_finished_utc'];
  const uuid4 = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
  const restartMessage = 'Reinicia el lanzador para cargar esta versión; después recarga la página.';
  const reloadMessage = 'El servidor se reinició o cambió. Recarga la página; no hace falta reiniciar el lanzador otra vez.';
  const hasIdentityContract = identity => Boolean(identity) && identity.api_contract === 'pacific.api/2' && uuid4(identity.instance_id) && identityFields.every(key=>Object.hasOwn(identity,key));
  function identityError(message, recovery='restart') { const error=new Error(message);error.code='API_IDENTITY';error.recovery=recovery;return error; }
  function validateContextIdentity(context) {
    const identity=context?.response_identity;
    if (!hasIdentityContract(identity)) throw identityError(restartMessage);
    assertScope(context,identity);
    if (identity.source_mode !== context.source_mode || identity.read_started_utc !== (context.read_started_utc ?? null) || identity.read_finished_utc !== (context.read_finished_utc ?? null)) throw identityError('La identidad de la respuesta no corresponde al origen declarado. ' + reloadMessage,'reload');
    contextMode(context);
    return identity;
  }
  function assertResponseIdentity(context, response) {
    const expected=validateContextIdentity(context), actual=response?.response_identity;
    if (!hasIdentityContract(actual)) throw identityError(restartMessage);
    if (identityFields.some(key=>actual[key] !== expected[key])) throw identityError(reloadMessage,'reload');
    return true;
  }
  function reconcileSummaries(data) {
    const check=(name,keys,kind)=>{
      const expected=new Map(),seen=new Set();
      for(const row of data.movements){const key=JSON.stringify(keys.map(field=>row[field]));if(!expected.has(key))expected.set(key,[]);expected.get(key).push(row);}
      if(data[name].length!==expected.size)throw new Error('Las agrupaciones no concuerdan con los movimientos.');
      for(const summary of data[name]){
        const key=JSON.stringify(kind?[summary.id]:keys.map(field=>summary[field])),members=expected.get(key);
        if(!members||seen.has(key))throw new Error('La agrupación contiene claves duplicadas o ajenas.');seen.add(key);
        const totals=totalsFor(members),first=members[0];
        if(summary.movements!==members.length||['COP','USD'].some(field=>summary[field]!==totals[field]))throw new Error('Los subtotales no concuerdan con sus movimientos.');
        if(kind){if(summary.label!==first[kind+'_label'])throw new Error('La etiqueta de la agrupación no concuerda con el detalle.');
          if(kind==='supplier'&&summary.imports!==new Set(members.map(row=>row.import_id)).size)throw new Error('El recuento por proveedor no concuerda.');
          if(kind==='article'&&summary.code!==first.article_code)throw new Error('El código de artículo no concuerda.');
        }else if(['import_label','warehouse_label','supplier_label','state','assigned_date'].some(field=>members.some(row=>row[field]!==summary[field])))throw new Error('El grupo no conserva las etiquetas, estado o fecha asignada del detalle.');
      }
    };
    check('groups',['import_id','warehouse_id','supplier_id'],null);check('suppliers',['supplier_id'],'supplier');check('articles',['article_id'],'article');
  }
  function readyForView(context, mode, filters) {
    try { return mode === contextMode(context) && assertScope(context, filters?.scope) && assertResponseIdentity(context,filters); } catch { return false; }
  }
  function totalsFor(rows) {
    return {COP: rows.length ? sumMoney(rows,'COP') : null, USD: rows.length ? sumMoney(rows,'USD') : null};
  }
  function validateView(context, data) {
    assertResponseIdentity(context,data);
    assertScope(context, data?.scope);
    if (!data.counts || !data.totals || !['movements','groups','suppliers','articles'].every(key => Array.isArray(data[key]))) throw new Error('El resultado no cumple el contrato de la aplicación.');
    const ids = new Set();
    for (const row of data.movements) {
      if (!['id','import_id','supplier_id','warehouse_id','article_id'].every(key => Number.isSafeInteger(row[key]) && row[key] > 0) || ids.has(row.id)) throw new Error('El detalle contiene identificadores inválidos o movimientos duplicados.');
      if (typeof row.assigned_date !== 'string' || !row.assigned_date.startsWith(context.period + '-')) throw new Error('La fecha asignada está fuera del periodo admitido.');
      for (const key of ['COP','USD','quantity_base','factor']) units(row[key]);
      if (Object.hasOwn(row,'purchase_rate') && row.purchase_rate !== null) units(row.purchase_rate);
      if (Object.hasOwn(row,'article_reference') && row.article_reference !== null && typeof row.article_reference !== 'string') throw new Error('Referencia de artículo no válida.');
      ids.add(row.id);
    }
    const counts = {movements: data.movements.length};
    for (const [kind,key] of [['imports','import_id'],['suppliers','supplier_id'],['warehouses','warehouse_id'],['articles','article_id']]) counts[kind] = new Set(data.movements.map(row => row[key])).size;
    if (Object.keys(counts).some(key => counts[key] !== data.counts[key])) throw new Error('Los recuentos no concuerdan con los movimientos.');
    const totals = totalsFor(data.movements);
    if (['COP','USD'].some(key => totals[key] !== data.totals[key])) throw new Error('Los importes no concuerdan con los movimientos.');
    reconcileSummaries(data);
    return data;
  }
  function orderedRows(rows, key, asc = true) {
    return [...rows].sort((a,b) => compareRows(a,b,key,asc) || compareRows(a,b,'id',true));
  }
  function pageRows(rows, page = 1, size = 20) {
    if (![10,20,50].includes(size) || !Number.isSafeInteger(page)) throw new Error('Paginación no válida.');
    const pages = Math.max(1,Math.ceil(rows.length / size));
    const current = Math.min(pages,Math.max(1,page)), offset = (current - 1) * size;
    return {rows: rows.slice(offset,offset+size), page:current, pages, size, total:rows.length, first:rows.length ? offset+1 : 0, last:Math.min(offset+size,rows.length)};
  }
  function detailGroups(rows) {
    const groups = new Map();
    for (const row of rows) {
      const key = JSON.stringify([row.import_id,row.warehouse_id,row.assigned_date,row.supplier_id]);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row);
    }
    return [...groups.values()].map(members => ({...members[0], rows:members, movements:members.length, ...totalsFor(members)}))
      .sort((a,b) => compareRows(a,b,'assigned_date') || compareRows(a,b,'warehouse_label') || compareRows(a,b,'supplier_label'));
  }
  function assignedDatesLabel(rows) {
    const dates = [...new Set(rows.map(row => row.assigned_date))].sort();
    return dates.length === 1 ? date(dates[0]) : dates.length ? `${dates.length} fechas asignadas · ver detalle` : 'No informado';
  }
  function buildMatrix(rows) {
    const suppliers = new Map(), warehouses = new Map(), cells = new Map(), ids = new Set();
    for (const row of rows) {
      if (ids.has(row.id)) throw new Error('Movimiento duplicado en la matriz.');
      ids.add(row.id);
      if (!suppliers.has(row.supplier_id)) suppliers.set(row.supplier_id,{id:row.supplier_id,label:row.supplier_label,rows:[]});
      if (!warehouses.has(row.warehouse_id)) warehouses.set(row.warehouse_id,{id:row.warehouse_id,label:row.warehouse_label,rows:[]});
      suppliers.get(row.supplier_id).rows.push(row); warehouses.get(row.warehouse_id).rows.push(row);
      const key = `${row.supplier_id}:${row.warehouse_id}`;
      if (!cells.has(key)) cells.set(key,[]);
      cells.get(key).push(row);
    }
    const enrich = item => ({...item, ...totalsFor(item.rows), movements:item.rows.length});
    return {suppliers:[...suppliers.values()].map(enrich).sort((a,b)=>compareRows(a,b,'label')), warehouses:[...warehouses.values()].map(enrich).sort((a,b)=>compareRows(a,b,'label')),
      cells:Object.fromEntries([...cells].map(([key,members]) => [key,{...totalsFor(members),movements:members.length}])), totals:totalsFor(rows), movements:rows.length};
  }
  // Participation is signed net cost / current filtered net cost, never gross spend.
  function netShare(value, total) {
    if (total === null) return 'No aplica: sin registros';
    const denominator = units(total);
    if (denominator === 0n) return 'No aplica: neto cero';
    if (denominator < 0n) return 'No aplica: neto negativo';
    const numerator = units(value), negative = numerator < 0n;
    const basis = ((negative ? -numerator : numerator) * 10000n + denominator / 2n) / denominator;
    return (negative && basis ? '-' : '') + (basis / 100n).toString() + ',' + (basis % 100n).toString().padStart(2,'0') + ' %';
  }
  function rankMovements(rows, kind, currency = 'COP') {
    if (!['suppliers','articles','cross'].includes(kind) || !['COP','USD'].includes(currency)) throw new Error('Ranking no admitido.');
    const groups = new Map(), ids = new Set();
    for (const row of rows) {
      if (ids.has(row.id)) throw new Error('Movimiento duplicado en el ranking.');
      ids.add(row.id);
      const key = kind === 'suppliers' ? row.supplier_id : kind === 'articles' ? row.article_id : `${row.supplier_id}:${row.article_id}`;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row);
    }
    return [...groups.values()].map(members => ({supplier_id:kind === 'articles' ? null : members[0].supplier_id, supplier_label:kind === 'articles' ? null : members[0].supplier_label,
      article_id:kind === 'suppliers' ? null : members[0].article_id, article_code:kind === 'suppliers' ? null : members[0].article_code, article_label:kind === 'suppliers' ? null : members[0].article_label,
      movements:members.length, imports:new Set(members.map(row=>row.import_id)).size, ...totalsFor(members)}))
      .sort((a,b)=>compareRows(a,b,currency,false) || (kind !== 'articles' ? compareRows(a,b,'supplier_id') : 0) || compareRows(a,b,'article_id'));
  }
  function rankingFilters(applied, kind, supplier, article) {
    if (!['suppliers','articles','cross'].includes(kind)) throw new Error('Detalle no admitido.');
    const filters = {...applied};
    if (kind !== 'articles') filters.supplier_id = String(supplier);
    if (kind !== 'suppliers') filters.article_id = String(article);
    return filters;
  }
  function originField(row, key) {
    if (!Object.hasOwn(row,key)) return 'No disponible en esta instancia; pendiente del siguiente arranque';
    if (row[key] === null || row[key] === '') return 'No informado en origen';
    return key === 'purchase_rate' ? money(row[key],4) : String(row[key]).trim() || 'No informado en origen';
  }
  function originCSV(row, key) {
    if (!Object.hasOwn(row,key)) return 'No disponible en esta instancia';
    return row[key] === null || row[key] === '' ? 'No informado en origen' : row[key];
  }
  function exportFilename(context, kind = 'movements') {
    scopePresentation(context);
    const source = contextMode(context) === 'dwh' ? 'lectura_DWH' : 'captura';
    const label = {movements:'movimientos',summary:'resumen',matrix:'matriz',suppliers:'ranking_proveedores',articles:'ranking_articulos',cross:'proveedor_articulo'}[kind];
    if (!label) throw new Error('Exportación no admitida.');
    return `Pacific_${source}_provisional_C${context.company}_${context.period}_${label}.csv`;
  }
  function csvDocument(context, data, filters, kind = 'movements', currency = 'COP', sortKey = 'id', asc = true) {
    validateView(context,data);
    const dwh = contextMode(context) === 'dwh';
    if (!['movements','summary','matrix','suppliers','articles','cross'].includes(kind) || !['COP','USD'].includes(currency)) throw new Error('Exportación no admitida.');
    const lines = [['PACIFIC',(dwh ? 'LECTURA DWH PROVISIONAL EN MEMORIA' : 'CAPTURA RETENIDA PROVISIONAL') + '; COBERTURA MENSUAL Y CORTE NO ACREDITADOS'],
      ['Compania',context.company,'Periodo',context.period,'Modo',context.source_mode],['Origen',context.origin_id,'Lote',context.batch_id],
      ['Captura inicio UTC',context.capture_window?.started_utc ?? 'No disponible','Captura fin UTC',context.capture_window?.finished_utc ?? 'No disponible'],
      ...(dwh ? [['Lectura DWH UTC',context.read_finished_utc,'TLS',context.tls.trust_server_certificate ? 'Certificado e identidad TLS no validados' : 'Certificado validado','Refresco','Solo al iniciar; SQL cerrado']] : []),
      ['Filtros',JSON.stringify(filters)],['Exportacion','Seleccion filtrada completa; no solo la pagina visible','Vista',kind],
      ['Movimientos seleccionados',data.counts.movements,'COP',data.totals.COP ?? 'Sin registros','USD',data.totals.USD ?? 'Sin registros']];
    if (['suppliers','articles','cross'].includes(kind)) {
      lines.push(['Moneda del ranking',currency,'Orden','Costo neto descendente; desempate por identificadores nativos'],
        ['Denominador de participacion',data.totals[currency] ?? 'Sin registros','Definicion','Costo neto proveedor de todos los movimientos con los filtros activos; no CIF ni FOB'],
        ['Participacion','Neto de fila / denominador positivo; dos decimales; cero o negativo: no aplica'],
        ['Proveedor ID','Proveedor','Articulo ID','Articulo','Descripcion','Movimientos','Importaciones unicas','COP','USD','Participacion']);
      lines.push(...rankMovements(data.movements,kind,currency).map(row=>[kind === 'articles' ? '' : row.supplier_id,kind === 'articles' ? '' : row.supplier_label,kind === 'suppliers' ? '' : row.article_id,kind === 'suppliers' ? '' : row.article_code,kind === 'suppliers' ? '' : row.article_label,row.movements,row.imports,row.COP,row.USD,netShare(row[currency],data.totals[currency])]));
    } else if (kind === 'movements') {
      lines.push(['Movimiento','Importacion','Proveedor','Bodega','Factura proveedor','Fecha factura','Fecha asignada','Articulo','Descripcion','Cantidad base','Unidad movimiento','Unidad inventario','Factor','COP','USD','Referencia de articulo','Compra ID','Tasa registrada de compra','Moneda documento compra','Moneda conversion compra']);
      lines.push(...orderedRows(data.movements,sortKey,asc).map(row=>[row.id,row.import_label,row.supplier_label,row.warehouse_label,row.invoice,row.invoice_date,row.assigned_date,row.article_code,row.article_label,row.quantity_base,row.unit_movement,row.unit_inventory,row.factor,row.COP,row.USD,...['article_reference','purchase_id','purchase_rate','purchase_document_currency','purchase_conversion_currency'].map(key=>originCSV(row,key))]));
    } else if (kind === 'summary') {
      lines.push(['Importacion','Proveedor','Bodega','Fecha asignada','Estado DIM','Movimientos','COP','USD']);
      lines.push(...orderedRows(data.groups,sortKey,asc).map(row=>[row.import_label,row.supplier_label,row.warehouse_label,row.assigned_date,row.state,row.movements,row.COP,row.USD]));
    } else {
      const matrix = buildMatrix(data.movements);
      lines.push(['Moneda de la matriz',currency,'Celdas vacias','Sin registros, no costo cero'],['Proveedor',...matrix.warehouses.map(row=>row.label),'Total '+currency]);
      for (const supplier of matrix.suppliers) lines.push([supplier.label,...matrix.warehouses.map(warehouse=>matrix.cells[`${supplier.id}:${warehouse.id}`]?.[currency] ?? 'Sin registros'),supplier[currency]]);
      lines.push(['Total '+currency,...matrix.warehouses.map(row=>row[currency]),matrix.totals[currency] ?? 'Sin registros']);
    }
    return '\uFEFF' + lines.map(row=>row.map(csvCell).join(';')).join('\r\n');
  }

  function validateCoverage(data, context) {
    const fail=()=>{throw new Error('La cobertura no cumple su contrato independiente de origen, claves o recuentos.');};
    const c=data?.source_context;
    if(data?.schema_version!=='pacific.coverage/1'||data.available!==true||!c)fail();
    const core=validateContextIdentity(context);
    if(data.api_instance?.api_contract!=='pacific.api/2'||!uuid4(data.api_instance?.instance_id))throw identityError(restartMessage);
    if(data.api_instance.instance_id!==core.instance_id)throw identityError(reloadMessage,'reload');
    if(!validScope({...c,batch_id:c.capture_id})||c.source_mode!=='capture_retained'||c.data_kind!=='REAL'||c.database_connected!==false||c.database_read_verified!==false||c.integrity_verified!==true||c.amounts_included!==false||c.provisional!==true||c.scope_type!=='RETAINED_INVOICE_SEEDS_AND_PURCHASE_HEADERS'||c.date_basis!=='PROVIDER_INVOICE_DATE_NOT_ASSIGNED_FIRSTDATE'||c.grain!=='ORIGIN_CAPTURE_COMPANY_PURCHASE_NATIVE_ID'||c.invoice_grain!=='ORIGIN_CAPTURE_COMPANY_INVOICE_NATIVE_ID'||c.refresh_policy!=='startup_only'||c.monthly_coverage_certified!==false||c.common_snapshot_verified!==false||c.currentness_verified!==false||c.publishable!==false||c.consumable!==false||c.publication!=='NOT_EXECUTED')fail();
    const nextMonth=Number(c.period.slice(5))===12?`${Number(c.period.slice(0,4))+1}-01`:`${c.period.slice(0,4)}-${String(Number(c.period.slice(5))+1).padStart(2,'0')}`;
    if(c.period_start!==c.period+'-01'||c.period_end_exclusive!==nextMonth+'-01')fail();
    for(const window of [c.header_capture_window,c.source_files_window])if(!window||!Number.isFinite(Date.parse(window.started_utc))||!Number.isFinite(Date.parse(window.finished_utc))||Date.parse(window.finished_utc)<Date.parse(window.started_utc))fail();
    if(!Array.isArray(data.purchase_headers)||!Array.isArray(data.invoice_seeds)||!Array.isArray(data.classification)||!Array.isArray(data.limitations)||data.limitations.some(item=>typeof item!=='string'))fail();
    const prefix=`${c.origin_id}:${c.capture_id}:${c.company}:`,purchases=new Map(),invoices=new Map(),isId=value=>Number.isSafeInteger(value)&&value>0;
    for(const row of data.invoice_seeds){if(!isId(row.invoice_id)||row.id!==prefix+'invoice:'+row.invoice_id||invoices.has(row.invoice_id)||typeof row.provider_invoice_date!=='string'||!row.provider_invoice_date.startsWith(c.period+'-')||!Array.isArray(row.purchase_ids))fail();invoices.set(row.invoice_id,row);}
    for(const row of data.purchase_headers){
      if(!isId(row.purchase_id)||row.id!==prefix+'purchase:'+row.purchase_id||purchases.has(row.purchase_id)||!invoices.has(row.invoice_id)||!isId(row.supplier_id)||!(row.import_id===null||isId(row.import_id))||![1,2,3,4,null].includes(row.concept_type)||!(row.concept_id===null||isId(row.concept_id)))fail();
      if(row.provider_invoice_date!==invoices.get(row.invoice_id).provider_invoice_date||row.category!==(row.concept_type===1?'provider':row.concept_type===null?'unclassified':'other_concept'))fail();
      if((row.concept_id===null)!==(row.concept_type===null)||(row.import_id===null&&row.import_header_captured))fail();
      for(const [flag,label] of [['import_header_captured','import_label'],['supplier_label_captured','supplier_label']])if(typeof row[flag]!=='boolean'||(row[flag]?(typeof row[label]!=='string'||!row[label].length):row[label]!==null))fail();
      if(typeof row.in_retained_provider_subset!=='boolean'||['COP','USD','amount','neto_movimiento_local'].some(key=>Object.hasOwn(row,key)))fail();
      purchases.set(row.purchase_id,row);
    }
    for(const row of data.invoice_seeds){const expected=data.purchase_headers.filter(p=>p.invoice_id===row.invoice_id).map(p=>p.purchase_id).sort((a,b)=>a-b),actual=[...row.purchase_ids].sort((a,b)=>a-b);if(row.observed_purchase_count!==expected.length||JSON.stringify(expected)!==JSON.stringify(actual))fail();}
    const rows=data.purchase_headers,seeds=data.invoice_seeds,count=data.counts;
    const observed=seeds.filter(row=>row.observed_purchase_count>0).length;
    const counts={invoice_seeds:seeds.length,requested_invoice_keys:seeds.length,purchase_headers:rows.length,invoice_seeds_with_purchases:observed,invoice_seeds_without_observed_purchase:seeds.length-observed,invoices_with_multiple_purchases:seeds.filter(row=>row.observed_purchase_count>1).length,max_purchases_per_invoice:Math.max(0,...seeds.map(row=>row.observed_purchase_count)),provider_purchases:rows.filter(row=>row.category==='provider').length,other_concept_purchases:rows.filter(row=>row.category==='other_concept').length,purchases_without_concept:rows.filter(row=>row.category==='unclassified').length,purchases_with_import_reference:rows.filter(row=>row.import_id!==null).length,distinct_import_references:new Set(rows.filter(row=>row.import_id!==null).map(row=>row.import_id)).size,captured_import_headers:new Set(rows.filter(row=>row.import_header_captured).map(row=>row.import_id)).size,distinct_supplier_references:new Set(rows.map(row=>row.supplier_id)).size,captured_supplier_labels:new Set(rows.filter(row=>row.supplier_label_captured).map(row=>row.supplier_id)).size};
    if(!count||Object.keys(counts).some(key=>count[key]!==counts[key]))fail();
    const types=new Set();for(const item of data.classification){if(types.has(item.concept_type)||![1,2,3,4,null].includes(item.concept_type)||item.purchases!==rows.filter(row=>row.concept_type===item.concept_type).length)fail();types.add(item.concept_type);}if(types.size!==5)fail();
    const subset=data.retained_provider_subset,subsetIds=rows.filter(row=>row.in_retained_provider_subset).map(row=>row.purchase_id).sort((a,b)=>a-b);
    if(!subset||!Array.isArray(subset.purchase_ids)||subset.basis!=='RETAINED_LOAD_INPUT_NOT_NEW_DWH_READ'||subset.origin_id!==c.origin_id||subset.batch_id!==c.capture_id||subset.exact_purchase_key_match!==true||subset.purchases!==subsetIds.length||subset.other_purchase_headers!==rows.length-subsetIds.length||JSON.stringify([...subset.purchase_ids].sort((a,b)=>a-b))!==JSON.stringify(subsetIds)||!Number.isSafeInteger(subset.movements)||subset.movements<0||subset.imports!==new Set(rows.filter(row=>row.in_retained_provider_subset).map(row=>row.import_id)).size)fail();
    if(!data.checks||['all_seed_keys_requested_once','purchase_keys_unique','purchase_invoice_links_resolved','nonnull_concepts_resolved','receipt_counts_match','no_observed_truncation_or_sentinel'].some(key=>data.checks[key]!==true))fail();
    return data;
  }
  // Labels derive only from validated native codes, including with the previous API.
  const coverageFamily = value => value===null?'Sin concepto informado':({1:'Proveedor',2:'Origen',3:'Nacionalización',4:'Destino'})[value];
  const coverageConcept = value => value===null?coverageFamily(value):coverageFamily(value)+' (tipo '+value+')';
  const coverageDefinition = "Definición documental del hito 91: tipo 2 = Origen, 3 = Nacionalización y 4 = Destino. Solo familia por concepto de cabecera; elegibilidad de costos no comprobada. Nacionalización requiere neto de movimiento distinto de cero (admite negativos) y factura contable enlazada; estas cabeceras no acreditan esas condiciones. Sin importes, nueva carga ni paridad de métricas. Un concepto nulo no demuestra un error.";
  // Presentation-only compatibility: replace this exact obsolete warning, never unknown notices.
  const coverageLegacyDefinition = 'Tipos 2, 3 y 4 son clasificaciones nativas; no se atribuyen a costos particulares. Un concepto nulo no demuestra un error.';
  function coverageRows(data, filters) {
    const query=String(filters.search??'').trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
    return data.purchase_headers.filter(row=>(!filters.concept||(filters.concept==='none'?row.concept_type===null:String(row.concept_type)===filters.concept))&&(!filters.subset||(filters.subset==='retained'?row.in_retained_provider_subset:!row.in_retained_provider_subset))&&(!query||[row.purchase_id,row.invoice_id,row.supplier_id,row.supplier_label,row.import_id,row.import_label,row.provider_invoice_date,coverageConcept(row.concept_type)].join(' ').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es').includes(query)));
  }
  function coverageSorted(rows,key,asc) {
    return [...rows].sort((a,b)=>{
      if(a[key]===null&&b[key]!==null)return 1;if(b[key]===null&&a[key]!==null)return -1;
      return compareRows(a,b,key,asc)||a.purchase_id-b.purchase_id;
    });
  }
  function coverageCSV(data, context, filters, sort='purchase_id',asc=true) {
    validateCoverage(data,context);
    const c=data.source_context,rows=coverageSorted(coverageRows(data,filters),sort,asc);
    const lines=[['PACIFIC','COBERTURA DE COMPRAS · CAPTURA RETENIDA PROVISIONAL'],['Origen',c.origin_id,'Captura',c.capture_id,'Compania',c.company,'Periodo',c.period],['Modo',c.source_mode,'Fecha base',c.date_basis],['Grano','Cabecera de compra unica; no movimientos ni importes'],['Captura cabeceras inicio UTC',c.header_capture_window.started_utc,'Fin UTC',c.header_capture_window.finished_utc],['Filtros propios de cobertura',JSON.stringify(filters),'Filtros DIM','No aplican'],['Cabeceras filtradas',rows.length,'Cabeceras de toda la captura',data.counts.purchase_headers],['Limites','Universo mensual, corte y actualidad no acreditados. La ausencia en estos acuses no demuestra inexistencia.'],['Definición y elegibilidad',coverageDefinition],['Compra ID','Factura ID','Fecha factura proveedor','Proveedor ID','Nombre capturado','Importacion ID','Documento capturado','Tipo concepto nativo','Familia por concepto de cabecera','Concepto ID','En subconjunto proveedor retenido'],...rows.map(row=>[row.purchase_id,row.invoice_id,row.provider_invoice_date,row.supplier_id,row.supplier_label??'Nombre no capturado',row.import_id??'Sin referencia informada',row.import_label??'Cabecera no capturada',row.concept_type??'NULL',coverageFamily(row.concept_type),row.concept_id??'No informado',row.in_retained_provider_subset?'Si':'No'])];
    return '\uFEFF'+lines.map(row=>row.map(csvCell).join(';')).join('\r\n');
  }
  if (typeof document === 'undefined') { module.exports = {netShare, rankMovements, rankingFilters, originField, originCSV, units, decimal, money, sumMoney, date, csvCell, escapeHTML, compareRows, buildQuery, contextMode, readyForView, assertScope, validScope, scopePresentation, validateContextIdentity, assertResponseIdentity, validateCoverage, coverageRows, coverageSorted, coverageCSV, validateView, orderedRows, pageRows, detailGroups, assignedDatesLabel, buildMatrix, exportFilename, csvDocument}; return; }

  const $ = selector => document.querySelector(selector);
  const icons = {
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    trend:'<path d="m3 16 6-6 5 4 7-9M15 5h6v6"/>', wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8h18M15 12h6v5h-6zM16 14.5h1"/>',
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/>',
    reset:'<path d="M3 10a9 9 0 1 1 1 8M3 3v7h7"/>', arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    sliders:'<path d="M3 7h5m4 0h9M3 17h11m4 0h3"/><circle cx="10" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
    download:'<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>', menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'
  };
  const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.info}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
  const filterNames = ['state', 'import_id', 'warehouse_id', 'supplier_id', 'article_id', 'center', 'search'];
  const viewNames = ['overview', 'documents', 'suppliers', 'articles', 'tracking'];
  const state = {context:null, filters:null, data:null, view:viewNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview', sort:'import_label', asc:true, currency:'COP', rankingMode:'ranking', request:0, controller:null, lastFocus:null, busy:false, applied:{}, mode:null, documentMode:'summary', movementSort:'id', movementAsc:true, page:1, pageSize:20, matrixCurrency:'COP', trackingMode:'documents', coverage:{status:'idle',data:null,error:null,request:0,controller:null,search:'',concept:'',subset:'',page:1,size:20,sort:'purchase_id',asc:true}};
  const sourceLabel = () => state.mode === 'dwh' ? 'Lectura DWH en memoria' : state.mode === 'capture' ? 'Captura retenida' : 'Origen por comprobar';
  const tlsDescription = () => state.context?.tls?.trust_server_certificate ? 'Conexión cifrada con excepción temporal: certificado e identidad TLS no validados.' : 'Conexión cifrada con certificado validado.';
  function applySourceUI() {
    const dwh = state.mode === 'dwh', c = state.context, scope = scopePresentation(c);
    $('#scopeSubtitle').textContent = scope.label + ' · Costo neto de proveedor.';
    $('#companyAvatar').textContent = 'C' + scope.company; $('#companyAvatar').setAttribute('aria-label','Compañía ' + scope.company);
    $('#year').replaceChildren(new Option(scope.year,scope.year)); $('#month').replaceChildren(new Option(scope.month,scope.month));
    $('#periodHint').textContent = 'Fecha de referencia: Fecha_proveedor · Único periodo disponible en esta lectura: ' + scope.periodLabel;
    $('#searchLabel').textContent = dwh ? 'Buscar en la lectura DWH' : 'Buscar en la captura retenida';
    $('#sourceBadge').innerHTML = '<span class="dot"></span>' + (dwh ? 'LECTURA DWH' : 'CAPTURA RETENIDA');
    $('#sourceNotice').innerHTML = dwh
      ? `<strong>Datos leídos del DWH al iniciar.</strong> Lectura terminada: ${escapeHTML(c.read_finished_utc)} (UTC). La conexión SQL está cerrada; filtrar o recargar la vista no vuelve a consultar. ${escapeHTML(tlsDescription())} Cobertura mensual y corte común no acreditados.`
      : '<strong>Datos reales retenidos, para revisión privada.</strong> La API lee archivos locales; no está conectada al DWH. Cobertura mensual y corte común no acreditados.';
    $('#sidebarSource').innerHTML = 'Primera versión · Solo lectura<br>' + (dwh ? 'Lectura DWH · Sin refresco automático' : 'Captura retenida · Sin conexión DWH');
    $('#footerSource').textContent = 'PACIFIC · Primera versión local · ' + (dwh ? 'Lectura DWH al iniciar · No es conexión en vivo' : 'Captura retenida · Sin conexión DWH') + ' · No publicado';
    $('#reloadView').title = 'Recarga la vista sobre el mismo conjunto local. No abre una conexión SQL.';
  }
  let searchTimer, initializing = false;
  const coverageActive = () => state.view === 'tracking' && state.trackingMode === 'coverage';
  const selected = () => Object.fromEntries(filterNames.map(key => [key, $('#' + key).value.trim()]));
  function statusTag(value) { return `<span class="status${value === 'En elaboración' ? ' work' : ''}"><span class="dot"></span>${escapeHTML(value || 'No informado')}</span>`; }
  function unavailable() { return '<div class="empty">No hay resultados para estos filtros.<br><span class="small">Una selección vacía no equivale a un costo de cero.</span><br><button class="btn ghost" data-reset>Restablecer filtros</button></div>'; }
  function card(title, value, footer, key, extra = '') {
    return `<article class="kpi"><div class="kpi-head"><span>${title}</span><button class="info-btn" data-kpi="${key}" aria-label="Definición de ${title}">i</button></div><div class="kpi-value ${extra}">${value}</div><div class="kpi-foot"><span class="tiny-dot"></span>${footer}</div></article>`;
  }
  function cards(data) {
    return `<div class="kpis">${card('Costo proveedor · COP', money(data.totals.COP), 'Prov $ / Valor COP · selección actual', 'cop')}${card('Costo proveedor · USD', money(data.totals.USD), 'Valor alternativo · no conversión web', 'usd')}${card('Documentos DIM', String(data.counts.imports), '<span class="proposal">Contador propuesto · equivalencia pendiente</span>', 'docs')}${card('Peso consolidado · kg', '—', '<span class="proposal">Conversión por validar</span>', 'kg', 'unavailable')}</div>`;
  }
  function rankedSuppliers(data) {
    const currency = state.currency;
    const rows = orderedRows(data.suppliers,currency,false);
    const max = rows.reduce((a, b) => { let n = units(b[currency]); if (n < 0n) n = -n; return n > a ? n : a; }, 0n);
    return `<section class="panel"><div class="panel-head"><div><h2>Costo por proveedor</h2><p>Distribución del neto de los movimientos visibles</p></div><label class="screen-reader-only" for="rankCurrency">Moneda del gráfico</label><select class="currency-control" id="rankCurrency"><option${currency === 'COP' ? ' selected' : ''}>COP</option><option${currency === 'USD' ? ' selected' : ''}>USD</option></select></div>${rows.length ? `<div class="rank-list">${rows.map(row => {
      const amount = units(row[currency]), absolute = amount < 0n ? -amount : amount;
      const width = max > 0n ? Number(absolute * 10000n / max) / 100 : 0;
      return `<div class="rank-row"><button class="rank-name" data-provider="${row.id}" title="Filtrar por ${escapeHTML(row.label)}">${escapeHTML(row.label)}</button><div class="rank-track" aria-hidden="true"><div class="rank-fill" style="width:${width}%;${amount < 0n ? 'background:#ad5362' : ''}"></div></div><span class="rank-amount">${money(row[currency], 0)}</span></div>`;
    }).join('')}</div>` : unavailable()}<div class="chart-caption"><span>${currency} · agrupación de la lectura disponible</span><span>No es un comparativo mensual</span></div></section>`;
  }
  function documentStates(data) {
    const imports = new Map(data.groups.map(row => [row.import_id, row.state]));
    const complete = [...imports.values()].filter(value => value === 'Cumplido').length;
    const pending = [...imports.values()].filter(value => value === 'En elaboración').length;
    const total = imports.size;
    const percent = total ? complete / total * 100 : 0;
    return `<section class="panel"><div class="panel-head"><div><h2>Estado documental DIM</h2><p>Importaciones únicas de la selección</p></div></div><div class="donut-content"><div class="donut" role="img" aria-label="${complete} cumplidas y ${pending} en elaboración" style="background:${total ? `conic-gradient(var(--navy) 0 ${percent}%,var(--orange) ${percent}% 100%)` : '#e9eef3'}"><div class="donut-inner"><strong>${total}</strong><span>documentos DIM</span></div></div><div class="legend-list"><div class="legend-item"><i></i><div>Cumplido<b>${complete}<small> documentos</small></b></div></div><div class="legend-item orange"><i></i><div>En elaboración<b>${pending}<small> documentos</small></b></div></div></div></div><div class="chart-caption">No representa etapas logísticas ni cobertura total del mes.</div></section>`;
  }
  function th(label, key, numeric = false, movements = false) {
    const active = (movements ? state.movementSort : state.sort) === key;
    const ascending = movements ? state.movementAsc : state.asc;
    return `<th scope="col"${numeric ? ' class="numeric"' : ''}${active ? ` aria-sort="${ascending ? 'ascending' : 'descending'}"` : ''}><button class="sort-btn" ${movements ? 'data-movement-sort' : 'data-sort'}="${key}" aria-label="Ordenar por ${label}${active ? (ascending ? ', ascendente; cambiar a descendente' : ', descendente; cambiar a ascendente') : ''}">${label}${active ? `<span class="sort-marker" aria-hidden="true">${ascending ? '↑' : '↓'}</span>` : ''}</button></th>`;
  }
  function documents(data, full = false) {
    if (full) return explorer(data);
    const rows = [...data.groups].sort((a, b) => compareRows(a, b, state.sort, state.asc));
    const visible = full ? rows : rows.slice(0, 5);
    return `<section class="panel"><div class="panel-head"><div><h2>${full ? 'Documentos de importación DIM' : 'Importaciones de la selección'}</h2><p>Resumen por importación, bodega y proveedor</p></div><div class="panel-actions">${full ? '<button class="text-btn" id="exportBtn">' + icon('download') + ' Exportar detalle</button>' : '<button class="text-btn" data-view="documents">Ver documentos ' + icon('arrow') + '</button>'}</div></div><div class="table-wrap"><table><thead><tr>${th('Documento DIM','import_label')}${th('Proveedor','supplier_label')}${full ? th('Bodega','warehouse_label') : ''}${th('Fecha asignada','assigned_date')}${th('Valor COP','COP',true)}${full ? th('Costo USD','USD',true) : ''}${th('Estado','state')}<th><span class="screen-reader-only">Abrir detalle</span></th></tr></thead><tbody>${visible.map(row => `<tr><td><button class="dim-link" data-detail="${row.import_id}">${escapeHTML(row.import_label)}</button><span class="subcell">${row.movements} movimientos${full ? '' : ' · ' + escapeHTML(row.warehouse_label.trim())}</span></td><td class="wrap">${escapeHTML(row.supplier_label)}</td>${full ? `<td>${escapeHTML(row.warehouse_label.trim())}</td>` : ''}<td>${date(row.assigned_date)}</td><td class="numeric">${money(row.COP)}</td>${full ? `<td class="numeric">${money(row.USD)}</td>` : ''}<td>${statusTag(row.state)}</td><td><button class="arrow-btn" data-detail="${row.import_id}" aria-label="Abrir ${escapeHTML(row.import_label)}">${icon('arrow')}</button></td></tr>`).join('')}${!visible.length ? `<tr><td colspan="${full ? 8 : 6}">${unavailable()}</td></tr>` : ''}</tbody></table></div><div class="table-bottom"><span>${visible.length} de ${rows.length} combinaciones · ${data.counts.imports} importaciones únicas</span><span>${sourceLabel()}</span></div></section>`;
  }

  function explorer(data) {
    const kind = state.documentMode;
    const modes = [['summary','Resumen por documento'],['movements','Movimientos y facturas'],['matrix','Proveedor × bodega']];
    const controls = `<div class="explorer-toolbar"><div class="view-switch" role="group" aria-label="Presentación de documentos">${modes.map(([value,label])=>`<button type="button" data-document-mode="${value}" aria-pressed="${kind === value}">${label}</button>`).join('')}</div><button class="btn ghost export-selection" id="exportBtn">${icon('download')} Exportar ${kind === 'summary' ? 'resumen' : kind === 'matrix' ? 'matriz' : 'movimientos'}</button></div>`;
    const summary = `<div class="selection-summary" aria-label="Totales de toda la selección"><span><strong>${data.counts.movements}</strong> movimientos · <strong>${data.counts.imports}</strong> importaciones</span><span>COP <strong>${money(data.totals.COP,4)}</strong></span><span>USD <strong>${money(data.totals.USD,4)}</strong></span></div>`;
    return `<section class="panel explorer-panel" aria-labelledby="explorerHeading"><div class="panel-head"><div><h2 id="explorerHeading">Documentos y movimientos de importación</h2><p>Explora la selección actual. Las fechas asignadas y los importes conservan su regla de origen.</p></div></div>${controls}${summary}${kind === 'summary' ? summaryTable(data) : kind === 'movements' ? movementExplorer(data) : matrixExplorer(data)}<p class="export-note">La exportación incluye toda la selección filtrada, con cuatro decimales, contexto de origen y filtros. No se limita a la página visible.</p></section>`;
  }
  function summaryTable(data) {
    const rows = orderedRows(data.groups,state.sort,state.asc);
    return `<div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Resumen de documentos, tabla desplazable"><table><caption class="screen-reader-only">Resumen por importación, bodega, proveedor y fecha asignada. COP y USD separados.</caption><thead><tr>${th('Documento DIM','import_label')}${th('Proveedor','supplier_label')}${th('Bodega','warehouse_label')}${th('Fecha asignada','assigned_date')}${th('Movimientos','movements',true)}${th('Valor COP','COP',true)}${th('Costo USD','USD',true)}${th('Estado','state')}<th scope="col"><span class="screen-reader-only">Detalle</span></th></tr></thead><tbody>${rows.map(row=>`<tr><td><button class="dim-link" data-detail="${row.import_id}">${escapeHTML(row.import_label)}</button></td><td class="wrap">${escapeHTML(row.supplier_label)}</td><td>${escapeHTML(row.warehouse_label.trim())}</td><td>${date(row.assigned_date)}</td><td class="numeric">${row.movements}</td><td class="numeric">${money(row.COP)}</td><td class="numeric">${money(row.USD)}</td><td>${statusTag(row.state)}</td><td><button class="arrow-btn" data-detail="${row.import_id}" aria-label="Ver grupos y movimientos de ${escapeHTML(row.import_label)}">${icon('arrow')}</button></td></tr>`).join('')}${!rows.length ? `<tr><td colspan="9">${unavailable()}</td></tr>` : ''}</tbody></table></div><div class="table-bottom"><span>${rows.length} combinaciones · ${data.counts.imports} importaciones únicas</span><span>Importes a dos decimales · detalle y CSV a cuatro</span></div>`;
  }
  function movementExplorer(data) {
    const page = pageRows(orderedRows(data.movements,state.movementSort,state.movementAsc),state.page,state.pageSize);
    state.page = page.page;
    const heading = (label,key,numeric=false)=>th(label,key,numeric,true);
    return `<div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Movimientos y facturas, tabla desplazable"><table class="movements-table"><caption class="screen-reader-only">Movimientos de toda la selección, paginados. Cantidades sin conversión ni suma entre unidades.</caption><thead><tr>${heading('Movimiento','id')}${heading('Importación','import_label')}${heading('Proveedor','supplier_label')}${heading('Bodega','warehouse_label')}${heading('Factura proveedor','invoice')}${heading('Fecha factura','invoice_date')}${heading('Fecha asignada','assigned_date')}${heading('Artículo','article_code')}${heading('Cantidad base','quantity_base',true)}${heading('Factor','factor',true)}${heading('Valor COP','COP',true)}${heading('Costo USD','USD',true)}</tr></thead><tbody>${page.rows.map(row=>`<tr><td>${row.id}</td><td><button class="dim-link" data-detail="${row.import_id}" aria-label="Ver importación ${escapeHTML(row.import_label)}, movimiento ${row.id}">${escapeHTML(row.import_label)}</button></td><td class="wrap">${escapeHTML(row.supplier_label)}</td><td>${escapeHTML(row.warehouse_label.trim())}</td><td>${escapeHTML(row.invoice || 'No informado')}</td><td>${date(row.invoice_date)}</td><td>${date(row.assigned_date)}</td><td class="wrap"><button class="dim-link" data-article="${row.article_id}">${escapeHTML(row.article_code)}</button><span class="subcell">${escapeHTML(row.article_label)}</span></td><td class="numeric">${money(row.quantity_base,4)}<span class="subcell">Mov.: ${escapeHTML(row.unit_movement?.trim() || 'No informado')}</span></td><td class="numeric">${money(row.factor,4)}<span class="subcell">Inv.: ${escapeHTML(row.unit_inventory?.trim() || 'No informado')}</span></td><td class="numeric">${money(row.COP,4)}</td><td class="numeric">${money(row.USD,4)}</td></tr>`).join('')}${!page.rows.length ? `<tr><td colspan="12">${unavailable()}</td></tr>` : ''}</tbody></table></div><div class="pagination"><label for="pageSize">Filas por página <select id="pageSize">${[10,20,50].map(size=>`<option value="${size}"${size === state.pageSize ? ' selected' : ''}>${size}</option>`).join('')}</select></label><span id="pageStatus" role="status" aria-live="polite">${page.first}–${page.last} de ${page.total} movimientos · Página ${page.page} de ${page.pages}</span><nav aria-label="Páginas de movimientos"><button class="btn ghost" data-page="${page.page-1}"${page.page === 1 ? ' disabled' : ''} aria-label="Página anterior de movimientos">Anterior</button><button class="btn ghost" data-page="${page.page+1}"${page.page === page.pages ? ' disabled' : ''} aria-label="Página siguiente de movimientos">Siguiente</button></nav></div><p class="detail-note explorer-footnote">Una fila por movimiento nativo. Facturas repetidas pueden tener varios movimientos; no se suman cabeceras de factura ni se calcula un peso consolidado.</p>`;
  }
  function matrixExplorer(data) {
    const matrix = buildMatrix(data.movements), currency = state.matrixCurrency;
    return `<div class="matrix-toolbar"><p>Distribución del costo neto proveedor de la selección. Elige un importe para ver sus movimientos.</p><label for="matrixCurrency">Moneda <select id="matrixCurrency"><option${currency === 'COP' ? ' selected' : ''}>COP</option><option${currency === 'USD' ? ' selected' : ''}>USD</option></select></label></div>${!matrix.movements ? unavailable() : `<div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Matriz proveedor por bodega de movimiento, tabla desplazable"><table class="matrix-table"><caption class="screen-reader-only">Costo neto proveedor en ${currency}, por proveedor y bodega de movimiento. Sin registros no significa cero.</caption><thead><tr><th scope="col">Proveedor</th>${matrix.warehouses.map(row=>`<th scope="col" class="numeric">${escapeHTML(row.label.trim())}</th>`).join('')}<th scope="col" class="numeric">Total ${currency}</th></tr></thead><tbody>${matrix.suppliers.map(supplier=>`<tr><th scope="row" class="wrap">${escapeHTML(supplier.label)}</th>${matrix.warehouses.map(warehouse=>{
      const cell = matrix.cells[`${supplier.id}:${warehouse.id}`];
      return `<td class="numeric">${cell ? `<button class="matrix-cell" data-matrix-supplier="${supplier.id}" data-matrix-warehouse="${warehouse.id}" aria-label="Ver ${cell.movements} movimientos de ${escapeHTML(supplier.label)}, bodega ${escapeHTML(warehouse.label.trim())}, ${money(cell[currency],4)} ${currency}">${money(cell[currency],4)}<span class="subcell">${cell.movements} movimientos</span></button>` : '<span class="matrix-empty">Sin registros</span>'}</td>`;
    }).join('')}<td class="numeric matrix-total">${money(supplier[currency],4)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total ${currency}</th>${matrix.warehouses.map(row=>`<td class="numeric">${money(row[currency],4)}</td>`).join('')}<td class="numeric">${money(matrix.totals[currency],4)}</td></tr></tfoot></table></div>`}<p class="detail-note explorer-footnote">Agrupación nueva de los movimientos disponibles, no réplica acreditada de un visual Power BI. Bodega de movimiento no sustituye el filtro Bod/DIM original.</p>`;
  }
  function rankingPanel(data, baseKind) {
    const kind = state.rankingMode === 'cross' ? 'cross' : baseKind, currency = state.currency;
    const rows = rankMovements(data.movements,kind,currency);
    const label = baseKind === 'suppliers' ? 'proveedor' : 'artículo';
    const showSupplier = kind !== 'articles', showArticle = kind !== 'suppliers';
    return `<section class="panel explorer-panel ranking-panel"><div class="panel-head"><div><h2>${kind === 'cross' ? 'Cruce proveedor × artículo' : 'Ranking por ' + label}</h2><p>Costo neto proveedor · ${currency} de mayor a menor · desempate por identificadores nativos</p></div></div>
      <div class="explorer-toolbar"><div class="view-switch" role="group" aria-label="Presentación del ranking"><button data-ranking-mode="ranking" aria-pressed="${state.rankingMode !== 'cross'}">Ranking por ${label}</button><button data-ranking-mode="cross" aria-pressed="${state.rankingMode === 'cross'}">Proveedor × artículo</button></div><label for="rankCurrency">Moneda <select id="rankCurrency" class="currency-control"><option${currency === 'COP' ? ' selected' : ''}>COP</option><option${currency === 'USD' ? ' selected' : ''}>USD</option></select></label><button class="btn ghost export-selection" data-export-ranking="${kind}">Exportar ranking</button></div>
      <div class="selection-summary"><span>Denominador exacto: <strong>${money(data.totals[currency],4)} ${currency}</strong></span><span>${data.counts.movements} movimientos con todos los filtros activos</span></div>
      <p class="export-note">Participación = neto de la fila / costo neto proveedor de la selección actual, incluido el filtro de proveedor si está activo. Con neto total cero o negativo no se calcula. Con total positivo se conservan participaciones negativas o superiores a 100 %. Porcentajes redondeados a dos decimales; pueden no sumar 100 %. No es CIF ni FOB.</p>
      <div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Ranking de costo neto, tabla desplazable"><table><caption class="screen-reader-only">${kind === 'cross' ? 'Combinaciones proveedor y artículo con movimientos' : 'Ranking por ' + label}, ${currency}. Cada movimiento se cuenta una vez.</caption><thead><tr><th scope="col">Posición</th>${showSupplier ? '<th scope="col">Proveedor</th>' : ''}${showArticle ? '<th scope="col">Artículo</th>' : ''}<th scope="col" class="numeric" aria-sort="descending">Costo neto ${currency}</th><th scope="col" class="numeric">Participación</th><th scope="col" class="numeric">Movimientos / DIM únicos</th><th scope="col">Detalle</th></tr></thead><tbody>${rows.map((row,index)=>`<tr><td>${index+1}</td>${showSupplier ? `<td class="wrap">${escapeHTML(row.supplier_label)}</td>` : ''}${showArticle ? `<td class="wrap"><button class="dim-link" data-article="${row.article_id}">${escapeHTML(row.article_code)}</button><span class="subcell">${escapeHTML(row.article_label)}</span></td>` : ''}<td class="numeric">${money(row[currency],4)}</td><td class="numeric">${netShare(row[currency],data.totals[currency])}</td><td class="numeric">${row.movements} / ${row.imports}</td><td><button class="text-btn rank-drill" data-ranking-detail="${kind}" data-rank-supplier="${row.supplier_id}" data-rank-article="${row.article_id}" aria-label="Ver movimientos: ${escapeHTML((showSupplier ? row.supplier_label : '') + (showArticle ? ' ' + row.article_code : ''))}">Ver movimientos</button></td></tr>`).join('')}${!rows.length ? `<tr><td colspan="${5 + Number(showSupplier) + Number(showArticle)}">${unavailable()}</td></tr>` : ''}</tbody></table></div>
      <div class="table-bottom"><span>${rows.length} ${kind === 'cross' ? 'combinaciones observadas; las ausentes no son costo cero' : 'resultados'} · selección completa</span><span>${sourceLabel()}</span></div><p class="export-note">Ver movimientos conserva los filtros y añade las claves de la fila. La exportación incluye todas las filas del ranking, importes COP y USD a cuatro decimales y el denominador. Cantidades y factor no se convierten ni agregan como peso.</p></section>`;
  }
  function suppliers(data) { return cards(data) + rankingPanel(data,'suppliers'); }
  function articles(data) { return `<div class="section-note">Código y descripción de artículo del origen, sin equipararlos al filtro Ref de Power BI. El ranking usa costo neto de los movimientos disponibles.</div>` + rankingPanel(data,'articles'); }
  function trackingBoard(data) {
    const grouped = new Map();
    for (const row of data.groups) { if (!grouped.has(row.import_id)) grouped.set(row.import_id, []); grouped.get(row.import_id).push(row); }
    return `<div class="section-note"><strong>Seguimiento documental de la selección.</strong> Este tablero organiza estados DIM retenidos. No acredita fechas de llegada, etapas logísticas, duración o equivalencia con Status Carga Importaciones.</div><div class="board">${['En elaboración','Cumplido'].map(status => {
      const rows = [...grouped.values()].filter(group => group[0].state === status);
      return `<section class="board-col"><div class="board-title">${statusTag(status)}<span>${rows.length} documentos</span></div>${rows.length ? rows.map(group => `<button class="board-card" data-detail="${group[0].import_id}"><div class="board-card-head"><h3>${escapeHTML(group[0].import_label)}</h3>${icon('arrow')}</div><p>${escapeHTML([...new Set(group.map(row => row.supplier_label))].join(' · '))}</p><div class="board-card-footer"><span>${escapeHTML(assignedDatesLabel(group))}</span><span>${money(sumMoney(group,'COP'))} COP</span></div></button>`).join('') : '<div class="empty">Sin documentos en esta selección.<br><span class="small">No demuestra ausencia en todo el ERP.</span></div>'}</section>`;
    }).join('')}</div>`;
  }

  function tracking(data) {
    const controls=`<div class="tracking-switch view-switch" role="group" aria-label="Tipo de seguimiento"><button type="button" data-tracking-mode="documents" aria-pressed="${state.trackingMode==='documents'}">Estado documental DIM</button><button type="button" data-tracking-mode="coverage" aria-pressed="${state.trackingMode==='coverage'}">Cobertura de compras</button></div>`;
    return controls+(state.trackingMode==='coverage'?coveragePanel():trackingBoard(data));
  }
  function applyVisibleSource() {
    const active=coverageActive();
    $('#filterForm').hidden=active;$('#coreFilterMeta').hidden=active;$('#filterChips').hidden=active;
    if(!active){if(state.context)applySourceUI();return;}
    const c=state.coverage.data?.source_context,ready=state.coverage.status==='ready'&&c;
    $('#sourceBadge').textContent=ready?'COBERTURA · CAPTURA RETENIDA':'COBERTURA POR COMPROBAR';
    $('#sourceNotice').textContent=ready?'Cabeceras históricas retenidas, no lectura DWH de costos. Fecha base: factura individual del proveedor. Los filtros DIM no aplican. Universo mensual, corte común y actualidad no acreditados.':'Cobertura de compras: fuente independiente por comprobar. No se sustituyen sus datos con movimientos o costos del DWH.';
    $('#scopeSubtitle').textContent=ready?`Cobertura de compras · Compañía ${c.company} · ${scopePresentation({...c,batch_id:c.capture_id}).periodLabel} · Fecha individual de factura.`:'Cobertura de compras · Captura independiente por comprobar.';
    $('#companyAvatar').textContent=ready?'C'+c.company:'—';$('#companyAvatar').setAttribute('aria-label',ready?'Compañía '+c.company:'Compañía de cobertura por comprobar');
    $('#sidebarSource').innerHTML='Solo lectura<br>Cobertura retenida · Sin importes';
    $('#footerSource').textContent='PACIFIC · Cobertura de compras retenida · No es una nueva lectura DWH · No publicado';
    $('#reloadView').title='Vuelve a pedir la cobertura retenida a esta API local. No abre SQL ni actualiza la captura.';
  }
  function coveragePanel() {
    const current=state.coverage;
    const separation='<div class="section-note coverage-separation"><strong>Esta vista tiene fuente, fecha y filtros propios.</strong> Usa cabeceras retenidas seleccionadas por fecha individual de factura del proveedor, no por FIRSTDATE asignada al grupo. Los filtros de Documentos DIM están ocultos y se conservarán al volver. No se suman estos recuentos a los movimientos del costo proveedor.</div>';
    if(current.status==='idle'||current.status==='loading')return separation+'<div class="loading-state" role="status" aria-live="polite"><span class="loading-dot"></span>Comprobando cobertura retenida…</div>';
    if(current.status!=='ready'||!current.data)return separation+`<section class="coverage-error error-box" role="alert"><h2>Cobertura no disponible</h2><p>${escapeHTML(current.error||'No se pudo comprobar esta fuente.')}</p><p>No significa cero compras ni ausencia de datos. No se usan los movimientos DWH como reemplazo.</p><button type="button" class="btn ghost" id="retryCoverage">Reintentar cobertura local</button></section>`;
    const data=current.data,c=data.source_context,counts=data.counts;
    const rows=coverageSorted(coverageRows(data,current),current.sort,current.asc),page=pageRows(rows,current.page,current.size);current.page=page.page;
    const stat=(label,value,note)=>`<article class="kpi coverage-kpi"><div class="kpi-head">${label}</div><div class="kpi-value">${value}</div><p class="kpi-foot">${note}</p></article>`;
    const headings=[['Compra ID','purchase_id'],['Factura ID','invoice_id'],['Fecha factura','provider_invoice_date'],['Proveedor','supplier_id'],['Referencia importación','import_id'],['Familia / tipo nativo','concept_type']];
    return separation+`<div class="coverage-source-meta"><strong>Captura retenida verificada · sin importes</strong><span>Compañía ${c.company} · ${escapeHTML(scopePresentation({...c,batch_id:c.capture_id}).periodLabel)}</span><span>Cabeceras capturadas: ${escapeHTML(c.header_capture_window.started_utc)} → ${escapeHTML(c.header_capture_window.finished_utc)} (UTC)</span></div><p class="coverage-caption">Recuentos de toda la captura. Los filtros de la tabla no cambian estas cifras.</p><div class="kpis">${stat('Cabeceras de compra únicas',counts.purchase_headers,'No son movimientos ni importaciones')}${stat('Facturas de partida',counts.invoice_seeds,'Claves solicitadas una vez en los acuses')}${stat('En subconjunto proveedor',data.retained_provider_subset.purchases,'Relación con la carga retenida, no nueva lectura SQL')}${stat('Otras cabeceras retenidas',data.retained_provider_subset.other_purchase_headers,'No se infiere que estén cargadas en el DWH')}</div><section class="panel coverage-audit"><div class="panel-head"><div><h2>Qué se comprobó y qué falta</h2></div></div><ul><li><strong>${counts.invoice_seeds_with_purchases}</strong> facturas con compras observadas y <strong>${counts.invoice_seeds_without_observed_purchase}</strong> sin compra devuelta en estos acuses. No demuestra inexistencia.</li><li><strong>${counts.distinct_supplier_references}</strong> IDs distintos de proveedor; solo <strong>${counts.captured_supplier_labels}</strong> con nombre capturado.</li><li><strong>${counts.distinct_import_references}</strong> referencias distintas de importación; solo <strong>${counts.captured_import_headers}</strong> con cabecera capturada.</li><li>El subconjunto documentado relaciona <strong>${data.retained_provider_subset.purchases}</strong> compras con <strong>${data.retained_provider_subset.movements}</strong> movimientos retenidos. No son dos recuentos sumables.</li></ul><details><summary>Facturas sin compra observada en estos acuses</summary><p class="detail-note">Estas ${counts.invoice_seeds_without_observed_purchase} claves no tuvieron una compra devuelta. No se afirma que no exista en el ERP.</p><div class="coverage-keys">${data.invoice_seeds.filter(row=>row.observed_purchase_count===0).map(row=>`<span>Factura ID ${row.invoice_id} · ${date(row.provider_invoice_date)}</span>`).join('')}</div></details></section><section class="panel coverage-table-panel"><div class="panel-head"><div><h2>Cabeceras de compra retenidas</h2><p>Una fila por compra nativa. Los IDs sin nombre o documento se mantienen explícitos.</p><p>Familias por concepto de cabecera, no costos calculados. Elegibilidad pendiente.</p></div><button type="button" class="btn ghost" id="exportCoverage">${icon('download')} Exportar cabeceras</button></div><form id="coverageFilters" class="coverage-filters"><div class="filter"><label for="coverageSearch">Buscar solo en cobertura</label><input id="coverageSearch" type="search" maxlength="120" value="${escapeHTML(current.search)}" placeholder="Compra, factura, proveedor, importación o familia" autocomplete="off"></div><div class="filter"><label for="coverageConcept">Familia / tipo nativo</label><select id="coverageConcept"><option value="">Todos los conceptos</option>${data.classification.map(item=>`<option value="${item.concept_type===null?'none':item.concept_type}"${current.concept===(item.concept_type===null?'none':String(item.concept_type))?' selected':''}>${escapeHTML(coverageConcept(item.concept_type))} · ${item.purchases}</option>`).join('')}</select></div><div class="filter"><label for="coverageSubset">Relación con el lote proveedor retenido</label><select id="coverageSubset"><option value="">Todas las cabeceras</option><option value="retained"${current.subset==='retained'?' selected':''}>Incluidas en el subconjunto</option><option value="other"${current.subset==='other'?' selected':''}>Otras cabeceras</option></select></div><button type="submit" class="btn primary" id="applyCoverageFilters">Aplicar filtros de cobertura</button><button type="button" class="text-btn" id="resetCoverageFilters">Restablecer cobertura</button></form><p class="coverage-caption" role="status" aria-live="polite">${rows.length} de ${counts.purchase_headers} cabeceras cumplen los filtros propios. Búsqueda aplicada: ${escapeHTML(current.search||'ninguna')}.</p><div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Cabeceras de compra retenidas, tabla desplazable"><table class="coverage-table"><caption class="screen-reader-only">Cabeceras retenidas, sin importes, filtradas y paginadas con contexto independiente de DIM.</caption><thead><tr>${headings.map(([label,key])=>`<th scope="col"${current.sort===key?` aria-sort="${current.asc?'ascending':'descending'}"`:''}><button class="sort-btn" data-coverage-sort="${key}" aria-label="Ordenar cobertura por ${label}">${label}${current.sort===key?` <span aria-hidden="true">${current.asc?'↑':'↓'}</span>`:''}</button></th>`).join('')}<th scope="col">Subconjunto proveedor retenido</th></tr></thead><tbody>${page.rows.map(row=>`<tr><td>${row.purchase_id}</td><td>${row.invoice_id}</td><td>${date(row.provider_invoice_date)}</td><td class="wrap">ID ${row.supplier_id}<span class="subcell">${escapeHTML(row.supplier_label??'Nombre no capturado')}</span></td><td class="wrap">${row.import_id===null?'Sin referencia informada':'ID '+row.import_id}<span class="subcell">${escapeHTML(row.import_label??(row.import_id===null?'No se infiere importación':'Cabecera no capturada'))}</span></td><td>${escapeHTML(coverageConcept(row.concept_type))}<span class="subcell">Concepto ID: ${row.concept_id??'No informado'}</span></td><td>${row.in_retained_provider_subset?'Incluida':'Fuera del subconjunto'}</td></tr>`).join('')}${!page.rows.length?'<tr><td colspan="7"><div class="empty">No hay cabeceras que coincidan con estos filtros propios.<br>No demuestra ausencia de compras en el ERP.</div></td></tr>':''}</tbody></table></div><div class="pagination"><label for="coveragePageSize">Filas por página <select id="coveragePageSize">${[10,20,50].map(size=>`<option value="${size}"${size===current.size?' selected':''}>${size}</option>`).join('')}</select></label><span id="coveragePageStatus" role="status" aria-live="polite">${page.first}–${page.last} de ${page.total} cabeceras · Página ${page.page} de ${page.pages}</span><nav aria-label="Páginas de cobertura"><button type="button" class="btn ghost" data-coverage-page="${page.page-1}"${page.page===1?' disabled':''}>Anterior</button><button type="button" class="btn ghost" data-coverage-page="${page.page+1}"${page.page===page.pages?' disabled':''}>Siguiente</button></nav></div><p class="export-note">Exporta todas las cabeceras de esta selección, no solo la página. Fuente y filtros propios; sin importes.</p><details><summary>Qué significa esta clasificación</summary><p class="detail-note">${escapeHTML(coverageDefinition)}</p></details></section>`;
  }
  async function loadCoverage() {
    const request=++state.coverage.request;
    state.coverage.controller?.abort();state.coverage.controller=new AbortController();
    const controller=state.coverage.controller;
    state.coverage.status='loading';state.coverage.data=null;state.coverage.error=null;render();
    try {
      const response=await fetch('/api/v1/coverage',{signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'}});
      if(!response.ok)throw new Error(response.status===404?'Esta API todavía no incluye la cobertura. '+restartMessage:response.status===503?'No se pudo verificar la captura retenida de cobertura. La API no devuelve datos parciales.':`La API local no pudo entregar la cobertura (${response.status}).`);
      if(!(response.headers.get('content-type')||'').includes('application/json'))throw new Error('La cobertura devolvió un formato inesperado.');
      const data=await response.json();
      if(request!==state.coverage.request)return;
      validateCoverage(data,state.context);state.coverage.data=data;state.coverage.status='ready';state.coverage.page=1;
    }catch(error){if(request!==state.coverage.request)return;state.coverage.status='error';state.coverage.data=null;state.coverage.error=error.message;if(error.code==='API_IDENTITY')invalidateSource(error);}
    if(coverageActive())render();
  }
  function applyCoverageFilters() {
    const current=state.coverage;
    current.search=$('#coverageSearch').value.trim().slice(0,120);current.concept=$('#coverageConcept').value;current.subset=$('#coverageSubset').value;current.page=1;render();$('#applyCoverageFilters')?.focus();
  }
  function exportCoverage() {
    if(state.coverage.status!=='ready'||!state.coverage.data)return;
    try{const s=state.coverage,data=s.data,c=data.source_context,text=coverageCSV(data,state.context,{search:s.search,concept:s.concept,subset:s.subset},s.sort,s.asc),url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),anchor=document.createElement('a');anchor.href=url;anchor.download=`Pacific_cobertura_captura_C${c.company}_${c.period}_cabeceras.csv`;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(error){state.coverage.status='error';state.coverage.data=null;state.coverage.error=error.message;render();}
  }
  function coverageReview() {
    if(state.coverage.status!=='ready'||!state.coverage.data){openDrawer('Cobertura por comprobar','Fuente independiente','No se muestran recuentos sin verificar la captura',`<p>${escapeHTML(state.coverage.error||'La cobertura todavía no está disponible.')}</p>`);return;}
    const data=state.coverage.data,c=data.source_context;
    openDrawer('Origen de cobertura','Captura retenida · sin importes',`Compañía ${c.company} · ${c.period}`,`<div class="notice">No es la lectura DWH de costo proveedor. Fecha base: factura individual del proveedor, no FIRSTDATE asignada al grupo. Los filtros DIM no aplican.</div><dl class="detail-grid"><div><dt>Origen / captura</dt><dd>${c.origin_id} / ${escapeHTML(c.capture_id)}</dd></div><div><dt>Grano</dt><dd>Cabecera de compra nativa</dd></div><div><dt>Ventana cabeceras UTC</dt><dd>${escapeHTML(c.header_capture_window.started_utc)} → ${escapeHTML(c.header_capture_window.finished_utc)}</dd></div><div><dt>Ventana de archivos UTC</dt><dd>${escapeHTML(c.source_files_window.started_utc)} → ${escapeHTML(c.source_files_window.finished_utc)}</dd></div></dl><ul class="definition-list">${data.limitations.map(item=>`<li>${escapeHTML(item===coverageLegacyDefinition?coverageDefinition:item)}</li>`).join('')}</ul>`);
  }
  function render() {
    applyVisibleSource();
    if (!readyForView(state.context,state.mode,state.filters)) { $('#view').hidden = true; return; }
    if (state.data) { try { assertScope(state.context,state.data.scope); } catch { $('#view').hidden = true; return; } }
    const data = state.data;
    if (!data) return;
    document.querySelectorAll('.tab').forEach(button => { const active = button.dataset.view === state.view; button.classList.toggle('active',active); if (active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current'); });
    if (state.busy) return;
    $('#view').innerHTML = state.view === 'overview' ? cards(data) + '<div class="chart-grid">' + rankedSuppliers(data) + documentStates(data) + '</div>' + documents(data) : state.view === 'documents' ? documents(data,true) : state.view === 'suppliers' ? suppliers(data) : state.view === 'articles' ? articles(data) : tracking(data);
    $('#countBadge').textContent = data.counts.imports;
    $('#resultMeta').textContent = `${data.counts.imports} importaciones · ${data.counts.movements} movimientos · ${data.counts.articles} artículos`;
    $('#view').setAttribute('aria-busy',String(state.busy));
    renderChips();
    applyVisibleSource();
  }
  function invalidateSource(error) {
    state.data=null;state.filters=null;state.context=null;state.mode=null;
    state.coverage.data=null;state.coverage.status='error';state.coverage.error=error.message;
    $('#view').hidden=true;$('#sourceBadge').textContent='ORIGEN NO DISPONIBLE';$('#sourceNotice').textContent=error.message;
    $('#scopeSubtitle').textContent='La identidad de la API debe comprobarse de nuevo.';
    $('#errorBox').hidden=false;$('#errorBox').innerHTML=`<strong>${error.recovery==='reload'?'La fuente o instancia cambió.':'La API necesita esta versión.'}</strong><p>${escapeHTML(error.message)}</p><button class="btn ghost" data-retry>${error.recovery==='reload'?'Recargar contexto de la página':'Comprobar después de reiniciar'}</button>`;
  }
  function renderChips() {
    const labels = {state:'Estado',import_id:'Importación',warehouse_id:'Bodega',supplier_id:'Proveedor',article_id:'Artículo',center:'Centro',search:'Búsqueda'};
    const values = state.applied, active = Object.keys(values).filter(key => values[key]);
    $('#activeFilterCount').textContent = active.length ? `· ${active.length} activos` : '';
    $('#filterChips').innerHTML = active.map(key => { const element = $('#' + key), label = element.tagName === 'SELECT' ? [...element.options].find(option => option.value === values[key])?.textContent : values[key]; return `<button class="filter-chip" data-clear="${key}" aria-label="Quitar filtro ${labels[key]}">${labels[key]}: ${escapeHTML(label)}<span aria-hidden="true">×</span></button>`; }).join('');
  }
  async function json(url, signal) {
    const response = await fetch(url, {signal, cache:'no-store', credentials:'same-origin', headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error(`La API local no pudo completar la consulta (${response.status}).`);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) throw new Error('La API devolvió un formato inesperado.');
    return response.json();
  }
  function pendingView() {
    state.busy = true;
    ++state.request; state.controller?.abort();
    $('#view').hidden = true;
    $('#view').setAttribute('aria-busy','true');
    $('#resultMeta').textContent = 'Consultando los datos locales…';
  }
  async function loadView() {
    if (!readyForView(state.context,state.mode,state.filters)) return initialize();
    clearTimeout(searchTimer);
    pendingView();
    const values = selected();
    const request = ++state.request;
    state.controller?.abort();
    state.controller = new AbortController();
    state.busy = true;
    $('#view').setAttribute('aria-busy','true');
    $('#resultMeta').textContent = 'Consultando los datos locales…';
    $('#errorBox').hidden = true;
    try {
      const data = await json('/api/v1/view?' + buildQuery(values), state.controller.signal);
      if (request !== state.request) return;
      validateView(state.context,data);
      state.data = data; state.applied = {...values}; state.busy = false; state.page = 1;
      $('#view').hidden = false;
      render();
    } catch (error) {
      if (error.name === 'AbortError' || request !== state.request) return;
      if (error.code === 'API_IDENTITY') { invalidateSource(error); return; }
      state.data = null;
      $('#view').hidden = true;
      $('#errorBox').hidden = false;
      $('#errorBox').innerHTML = `<strong>No se pudo consultar la API local.</strong><p>${escapeHTML(error.message)} No se muestran importes anteriores como si fueran un resultado nuevo.</p><button class="btn ghost" data-retry>Reintentar vista</button>`;
      $('#resultMeta').textContent = 'Consulta no disponible';
    } finally { if (request === state.request) { state.busy = false; $('#view').setAttribute('aria-busy','false'); } }
  }
  function setView(view, push = true) {
    if (!viewNames.includes(view)) return;
    state.view = view;
    if (push && location.hash !== '#' + view) history.pushState({view},'', '#' + view);
    closeDrawer(); closeMenu(); render();
  }
  function fillSelect(id, values, labelFunction) {
    const element = $('#' + id);
    for (const row of values) { const option = document.createElement('option'); option.value = row.id ?? row; option.textContent = labelFunction ? labelFunction(row) : row.label ?? row; element.append(option); }
  }
  function openDrawer(title, kicker, subtitle, body) {
    if (!$('#overlay').classList.contains('open')) state.lastFocus = document.activeElement;
    closeMenu();
    $('#drawerContent').innerHTML = `<div class="drawer-head"><div class="eyebrow">${escapeHTML(kicker)}</div><h2 id="drawerTitle">${escapeHTML(title)}</h2><p>${escapeHTML(subtitle)}</p><button class="close" id="closeDrawer" aria-label="Cerrar detalle">×</button></div><div class="drawer-body">${body}</div>`;
    $('#overlay').classList.add('open');
    $('#appMain').inert = true; $('#sidebar').inert = true;
    document.body.style.overflow = 'hidden'; $('#closeDrawer').focus();
  }
  function closeDrawer() {
    if (!$('#overlay').classList.contains('open')) return;
    $('#overlay').classList.remove('open');
    $('#appMain').inert = false; $('#sidebar').inert = matchMedia('(max-width:650px)').matches;
    document.body.style.overflow = '';
    if (state.lastFocus?.isConnected) {
      if ($('#sidebar').contains(state.lastFocus) && matchMedia('(max-width:650px)').matches) $('#menuBtn').focus();
      else state.lastFocus.focus();
    }
  }
  function movementTable(rows) {
    const rateNote = '<p class="detail-note">La tasa registrada pertenece a la cabecera de compra y puede repetirse en varios movimientos. Se muestra con su compra y monedas de origen; no es TRM ni promedio y no se utiliza para convertir los costos.</p>';
    return rateNote + `<div class="table-wrap focus-scroll" tabindex="0" role="region" aria-label="Detalle de movimientos, tabla desplazable"><table><caption class="screen-reader-only">Movimientos, facturas, proveedor, bodega, fechas, unidades e importes exactos. La tasa pertenece a la compra y puede repetirse por movimiento; no es TRM ni promedio.</caption><thead><tr><th scope="col">Movimiento / factura</th><th scope="col">Proveedor / bodega</th><th scope="col">Artículo</th><th scope="col">Cantidad base / unidad mov.</th><th scope="col" class="numeric">COP</th><th scope="col" class="numeric">USD</th></tr></thead><tbody>${rows.map(row => `<tr><td>${row.id}<span class="subcell">${escapeHTML(row.invoice || 'No informado')}</span><span class="subcell">Factura: ${date(row.invoice_date)}</span><span class="subcell">Asignada: ${date(row.assigned_date)}</span></td><td class="wrap">${escapeHTML(row.supplier_label)}<span class="subcell">${escapeHTML(row.warehouse_label.trim())}</span></td><td class="wrap">${escapeHTML(row.article_code)}<span class="subcell">${escapeHTML(row.article_label)}</span><span class="subcell">Referencia de artículo: ${escapeHTML(originField(row,'article_reference'))}</span></td><td>${money(row.quantity_base,4)} / ${escapeHTML(row.unit_movement?.trim())}<span class="subcell">Inv.: ${escapeHTML(row.unit_inventory?.trim())} · factor ${money(row.factor,4)}</span><span class="subcell">Tasa registrada de compra: ${escapeHTML(originField(row,'purchase_rate'))}</span><span class="subcell">Compra: ${escapeHTML(originField(row,'purchase_id'))}</span><span class="subcell">Moneda documento: ${escapeHTML(originField(row,'purchase_document_currency'))} / conversión: ${escapeHTML(originField(row,'purchase_conversion_currency'))}</span></td><td class="numeric">${money(row.COP,4)}</td><td class="numeric">${money(row.USD,4)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function detail(id) {
    if (!state.data || state.busy) return;
    const rows = state.data.movements.filter(row => row.import_id === id);
    if (!rows.length) return;
    const first = rows[0], suppliersText = [...new Set(rows.map(row => row.supplier_label))].join(' · '), warehouses = [...new Set(rows.map(row => row.warehouse_label.trim()))].join(' · ');
    const groups = detailGroups(rows);
    const groupHTML = groups.map(group=>`<section class="detail-section"><h3>${escapeHTML(group.warehouse_label.trim())} · ${date(group.assigned_date)}</h3><p class="detail-note">${escapeHTML(group.supplier_label)} · ${group.movements} movimientos</p><div class="group-amounts"><span>${money(group.COP,4)} COP</span><span>${money(group.USD,4)} USD</span></div>${movementTable(group.rows)}</section>`).join('');
    openDrawer(first.import_label, 'Documento de importación', 'Detalle de la selección · ' + sourceLabel(), `<div class="notice">${state.mode === 'dwh' ? 'Información provisional leída del DWH al iniciar.' : 'Información provisional del lote retenido.'} No es una conexión en vivo ni una validación de cierre contable.</div>${statusTag(first.state)}<dl class="detail-grid"><div><dt>Proveedor</dt><dd>${escapeHTML(suppliersText)}</dd></div><div><dt>Fechas asignadas</dt><dd>${escapeHTML(assignedDatesLabel(rows))}</dd></div><div><dt>Bodega de movimiento</dt><dd>${escapeHTML(warehouses)}</dd></div><div><dt>Centro</dt><dd>${escapeHTML([...new Set(rows.map(row=>row.center))].join(' · '))}</dd></div></dl><section class="detail-section"><h3>Costos del proveedor · toda la selección</h3><div class="amount-row"><span>Valor COP</span><strong>${money(sumMoney(rows,'COP'),4)} <small class="small">COP</small></strong></div><div class="amount-row"><span>Valor alternativo</span><strong>${money(sumMoney(rows,'USD'),4)} <small class="small">USD</small></strong></div><p class="detail-note">${rows.length} movimientos, contados una sola vez. ${groups.length} grupos por bodega, fecha asignada y proveedor; monedas separadas.</p></section>${groupHTML}<div class="mapping"><strong>Regla de fecha</strong>La fecha asignada de cada grupo se obtuvo antes del filtro mensual. No cambia al filtrar proveedor, documento o artículo. La fecha individual de factura se muestra por movimiento.</div><p class="detail-note explorer-footnote">Cantidad base, unidad de movimiento, unidad de inventario y factor se conservan sin inferir conversiones ni peso total.</p><div class="pending-metric">OC, Ref y Bod/DIM originales: mapeo funcional pendiente. No se inventan valores ni se sustituyen por identificadores similares.</div>`);
  }
  function articleDetail(id) {
    const article = state.data?.articles.find(row => row.id === id);
    if (!article) return;
    const rows = state.data.movements.filter(row => row.article_id === id);
    openDrawer(String(article.code), 'Artículo de la selección', article.label, `<div class="notice">El código de artículo no acredita por sí solo el significado del filtro Ref del reporte original.</div><h3>${escapeHTML(article.label)}</h3><section class="detail-section"><div class="amount-row"><span>Valor COP</span><strong>${money(article.COP,4)} <small class="small">COP</small></strong></div><div class="amount-row"><span>Costo USD</span><strong>${money(article.USD,4)} <small class="small">USD</small></strong></div></section>${movementTable(rows)}<div class="pending-metric">No se suman cantidades de unidades incompatibles ni se calcula un costo por kilo. La conversión de cantidad/factor requiere validación propia.</div><div class="detail-actions"><button class="btn primary" data-filter-article="${id}">Filtrar por este artículo</button></div>`);
  }
  const definitions = {
    cop:['Costo proveedor · COP','Suma del neto local de cada movimiento nativo visible, una sola vez. La referencia histórica documentada es Prov $ / C_PROVEEDOR → Valor COP. El periodo se asigna por la primera fecha de proveedor del grupo antes del filtro mensual.','No representa costo nacionalizado, costo CIF/FOB o cierre contable.'],
    usd:['Costo proveedor · USD','Suma del neto alternativo USD conservado para cada movimiento visible. Es un valor del origen, no una conversión calculada por esta web.','La equivalencia completa con los demás indicadores de Power BI sigue pendiente.'],
    docs:['Documentos DIM','Cuenta importaciones únicas por su identificador nativo dentro del mismo origen y lote. Una importación con varios movimientos se cuenta una vez.','Este contador de la web no certifica el universo mensual completo ni una medida idéntica en todas las páginas de Power BI.'],
    kg:['Peso consolidado · kg','Este indicador del mockup no tiene todavía una definición acreditada para la carga real. Existen cantidades base, unidades KG/CJ/UND y factores, pero no se ha validado una conversión homogénea.','Por eso se muestra pendiente, no cero. El detalle conserva los campos originales sin inferir conversiones.']
  };
  function definition(key) {
    const info = definitions[key]; if (!info) return;
    openDrawer(info[0], 'Definición y alcance', 'Indicador de la primera versión local', `<p class="definition-text">${escapeHTML(info[1])}</p><div class="pending-metric">${escapeHTML(info[2])}</div><section class="detail-section"><h3>Presentación de importes</h3><p class="detail-note">Tarjetas y tablas principales muestran dos decimales redondeados para lectura. El detalle y la exportación conservan cuatro decimales. La aritmética monetaria no usa punto flotante binario.</p></section>`);
  }
  function review() {
    if (coverageActive()) return coverageReview();
    if (!readyForView(state.context,state.mode,state.filters)) { openDrawer('Origen por comprobar','Pacific · revisión local','No se muestran datos sin validar su fuente','<div class="notice">El contexto de origen todavía no está disponible. Reintenta la carga antes de consultar cifras.</div><button class="btn ghost" data-retry>Reintentar</button>'); return; }
    const c = state.context, dwh = state.mode === 'dwh';
    const batch = c?.batch_id || 'No disponible', window = c?.capture_window;
    const originNotice = dwh
      ? '<strong>Lectura real del DWH, conservada solo en memoria.</strong> Se comprobó el lote al iniciar y se cerró SQL antes de abrir la web. No hay conexión en vivo ni consultas nuevas al filtrar.'
      : '<strong>Sin conexión activa al DWH.</strong> La API local lee la captura conservada de la primera carga. No actualiza el ERP ni consulta fuentes productivas.';
    const connection = dwh
      ? `<h3>Lectura DWH y seguridad</h3><p>${escapeHTML(tlsDescription())}</p><p>La excepción, cuando está activa, impide verificar criptográficamente que el servidor sea el esperado. Una suplantación podría exponer contraseña y datos. La comprobación de identidad SQL no sustituye esa garantía.</p><p>Para volver a leer, detener la aplicación y ejecutar el lanzador DWH. La hora de lectura DWH no cambia la ventana original de captura ni certifica actualidad del ERP.</p>`
      : '<h3>Modo captura retenida</h3><p>Este arranque usa los archivos de la captura. Para leer del DWH, ejecutar su lanzador.</p>';
    const readRows = dwh ? `<tr><td>Inicio de lectura DWH UTC</td><td>${escapeHTML(c.read_started_utc)}</td></tr><tr><td>Fin de lectura DWH UTC</td><td>${escapeHTML(c.read_finished_utc)}</td></tr><tr><td>Actualización SQL</td><td>Solo al iniciar el lector. Conexión cerrada.</td></tr><tr><td>TLS de esa lectura</td><td>${escapeHTML(tlsDescription())}</td></tr>` : '';
    openDrawer('Origen y alcance','Pacific · primera versión local',sourceLabel(), `<div class="notice">${originNotice}</div><div class="review-block"><h3>Qué estás viendo</h3><table class="scope-table"><tbody><tr><td>Compañía / periodo</td><td>${escapeHTML(scopePresentation(c).label)}</td></tr><tr><td>Origen documentado</td><td>PACIFIC_SIESA_ERP · origen ${escapeHTML(c.origin_id)}</td></tr><tr><td>Lote</td><td>${escapeHTML(batch)}</td></tr><tr><td>Ventana de captura original UTC</td><td>${escapeHTML(window?.started_utc || 'No disponible')}<br>${escapeHTML(window?.finished_utc || '')}</td></tr>${readRows}<tr><td>Estado</td><td>Provisional · no publicado · revisión de negocio pendiente</td></tr></tbody></table><p>La ventana de adquisición no es un instante único certificado del ERP. Abrir o recargar esta pantalla no actualiza los datos.</p></div><div class="review-block"><h3>Contenido disponible</h3><ul><li>Resumen COP/USD, documentos, proveedores, artículos y movimientos del piloto.</li><li>Filtros por estado, importación, bodega, proveedor, centro, artículo y búsqueda.</li><li>Estado DIM como dato documental, no como etapa logística.</li></ul></div><div class="review-block"><h3>Equivalencias por completar</h3><ul><li>OC, Bod/DIM y Ref: controles observados en Power BI; mapeo exacto pendiente.</li><li>Peso, conversiones, costo nacionalizado, CIF/FOB y comparativos temporales: requieren reglas o fuentes adicionales.</li><li>Las 18 páginas de Compras2 están inventariadas, pero sus visuales y filtros no se auditaron individualmente.</li><li>Ventas está disponible para compañía 1, enero de 2026. Finanzas y Cumplimiento siguen previstos.</li></ul></div><div class="review-block">${connection}</div><div class="review-block"><h3>Uso local</h3><p>La aplicación escucha solo en este computador. No hay autenticación multiusuario ni publicación en internet. Los filtros se mantienen en memoria de la página y no guardan decisiones de validación.</p></div>`);
  }
  function exportCSV(rankingKind = null) {
    if (!state.data || state.busy || !readyForView(state.context,state.mode,state.filters)) return;
    try {
      const kind = rankingKind || state.documentMode;
      const text = csvDocument(state.context,state.data,state.applied,kind,rankingKind ? state.currency : state.matrixCurrency,kind === 'movements' ? state.movementSort : state.sort,kind === 'movements' ? state.movementAsc : state.asc);
      const url = URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = exportFilename(state.context,kind); document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('#resultMeta').textContent = `Exportación local preparada: ${state.data.counts.movements} movimientos de toda la selección. La descarga no comparte información.`;
    } catch (error) {
      $('#errorBox').hidden = false; $('#errorBox').textContent = 'No se pudo exportar: ' + error.message;
    }
  }
  function closeMenu() {
    $('#sidebar').classList.remove('open'); $('#mobileBackdrop').classList.remove('open');
    $('#menuBtn').setAttribute('aria-expanded','false');
    const drawerOpen = $('#overlay').classList.contains('open');
    $('#sidebar').inert = drawerOpen || matchMedia('(max-width:650px)').matches;
    $('#appMain').inert = drawerOpen;
    if (!drawerOpen) document.body.style.overflow = '';
  }
  function openMenu() {
    $('#sidebar').inert = false; $('#sidebar').classList.add('open');
    $('#mobileBackdrop').classList.add('open'); $('#menuBtn').setAttribute('aria-expanded','true');
    $('#appMain').inert = true; document.body.style.overflow = 'hidden'; $('#sidebar .nav-btn').focus();
  }
  function reset() { for (const key of filterNames) $('#' + key).value = ''; clearTimeout(searchTimer); closeDrawer(); loadView(); }
  document.addEventListener('click', event => {
    const target = event.target.closest('button,a'); if (!target) return;
    if (target.dataset.view) { event.preventDefault(); setView(target.dataset.view); }
    else if (target.dataset.rankingMode) { if (state.busy) return; state.rankingMode = target.dataset.rankingMode; render(); document.querySelector(`[data-ranking-mode="${state.rankingMode}"]`)?.focus(); }
    else if (target.dataset.exportRanking) exportCSV(target.dataset.exportRanking);
    else if (target.dataset.rankingDetail) {
      if (state.busy || !state.data) return;
      const next = rankingFilters(state.applied,target.dataset.rankingDetail,target.dataset.rankSupplier,target.dataset.rankArticle);
      for (const key of filterNames) $('#' + key).value = next[key] || '';
      state.documentMode = 'movements'; state.page = 1; closeDrawer(); setView('documents'); $('#extraFilters').open = true; loadView();
    }
    else if (target.dataset.detail) detail(Number(target.dataset.detail));
    else if (target.dataset.article) articleDetail(Number(target.dataset.article));
    else if (target.dataset.kpi) definition(target.dataset.kpi);
    else if (target.hasAttribute('data-review')) review();
    else if (target.dataset.future) openDrawer(target.dataset.future,'Módulo futuro','Contenido y cobertura por definir','<div class="notice">Este módulo todavía no está implementado.</div><p class="definition-text">El objetivo es conservar los filtros e indicadores de los reportes vigentes en una experiencia web. Este módulo requiere completar su inventario y alimentar las fuentes correspondientes.</p><div class="detail-actions"><button class="btn primary" id="closeFuture">Volver a Compras</button></div>');
    else if (target.id === 'closeDrawer' || target.id === 'closeFuture') closeDrawer();
    else if (target.id === 'resetFilters' || target.hasAttribute('data-reset')) reset();
    else if (target.dataset.clear) { $('#' + target.dataset.clear).value = ''; loadView(); }
    else if (target.dataset.provider) { $('#supplier_id').value = target.dataset.provider; setView('documents'); $('#extraFilters').open = true; loadView(); }
    else if (target.dataset.filterArticle) { $('#article_id').value = target.dataset.filterArticle; closeDrawer(); $('#extraFilters').open = true; loadView(); }
    else if (target.dataset.trackingMode) { closeDrawer(); state.trackingMode=target.dataset.trackingMode; render(); document.querySelector(`[data-tracking-mode="${state.trackingMode}"]`)?.focus(); if(coverageActive()&&state.coverage.status==='idle')loadCoverage(); }
    else if (target.id==='retryCoverage') loadCoverage();
    else if (target.id==='exportCoverage') exportCoverage();
    else if (target.id==='applyCoverageFilters') {event.preventDefault();applyCoverageFilters();}
    else if (target.id==='resetCoverageFilters') {state.coverage.search='';state.coverage.concept='';state.coverage.subset='';state.coverage.page=1;render();$('#resetCoverageFilters')?.focus();}
    else if (target.dataset.coverageSort) {const s=state.coverage,key=target.dataset.coverageSort;if(s.sort===key)s.asc=!s.asc;else{s.sort=key;s.asc=true;}s.page=1;render();document.querySelector(`[data-coverage-sort="${key}"]`)?.focus();}
    else if (target.dataset.coveragePage) {state.coverage.page=Number(target.dataset.coveragePage);render();$('#coveragePageStatus')?.setAttribute('tabindex','-1');$('#coveragePageStatus')?.focus();}
    else if (target.dataset.documentMode) { if (state.busy) return; state.documentMode = target.dataset.documentMode; state.page = 1; render(); document.querySelector(`[data-document-mode="${state.documentMode}"]`)?.focus(); }
    else if (target.dataset.movementSort) { if (state.busy) return; const key = target.dataset.movementSort; if (state.movementSort === key) state.movementAsc = !state.movementAsc; else {state.movementSort = key; state.movementAsc = true;} state.page = 1; render(); document.querySelector(`[data-movement-sort="${key}"]`)?.focus(); }
    else if (target.dataset.page) { if (state.busy) return; state.page = Number(target.dataset.page); render(); $('#pageStatus')?.setAttribute('tabindex','-1'); $('#pageStatus')?.focus(); }
    else if (target.dataset.matrixSupplier) { if (state.busy) return; $('#supplier_id').value = target.dataset.matrixSupplier; $('#warehouse_id').value = target.dataset.matrixWarehouse; state.documentMode = 'movements'; state.page = 1; $('#extraFilters').open = true; loadView(); }
    else if (target.dataset.sort) { if (state.sort === target.dataset.sort) state.asc = !state.asc; else {state.sort = target.dataset.sort; state.asc = true;} const key = target.dataset.sort; render(); document.querySelector(`[data-sort="${key}"]`)?.focus(); }
    else if (target.id === 'exportBtn') exportCSV();
    else if (target.id === 'reloadView' || target.hasAttribute('data-retry')) { if (!state.filters) initialize();else if(coverageActive())loadCoverage();else loadView(); }
    else if (target.id === 'menuBtn') { if ($('#sidebar').classList.contains('open')) closeMenu(); else openMenu(); }
    else if (target.id === 'mobileBackdrop') { closeMenu(); $('#menuBtn').focus(); }
  });
  $('#filterForm').addEventListener('submit', event => event.preventDefault());
  document.addEventListener('submit',event=>{if(event.target.id==='coverageFilters'){event.preventDefault();applyCoverageFilters();}});
  $('#filterForm').addEventListener('change', event => { if (filterNames.includes(event.target.id) && event.target.id !== 'search') { closeDrawer(); loadView(); } });
  $('#search').addEventListener('input', () => { clearTimeout(searchTimer); pendingView(); searchTimer = setTimeout(loadView,250); });
  document.addEventListener('change', event => {
    if (state.busy) return;
    if (event.target.id === 'rankCurrency') {state.currency = event.target.value; render(); $('#rankCurrency')?.focus();}
    else if (event.target.id === 'pageSize') {state.pageSize = Number(event.target.value); state.page = 1; render(); $('#pageSize')?.focus();}
    else if (event.target.id === 'coveragePageSize') {state.coverage.size=Number(event.target.value);state.coverage.page=1;render();$('#coveragePageSize')?.focus();}
    else if (event.target.id === 'matrixCurrency') {state.matrixCurrency = event.target.value; render(); $('#matrixCurrency')?.focus();}
  });
  $('#overlay').addEventListener('click', event => { if (event.target === $('#overlay')) closeDrawer(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { const menuOpen = $('#sidebar').classList.contains('open'); closeDrawer(); closeMenu(); if (menuOpen) $('#menuBtn').focus(); }
    if (event.key === 'Tab' && $('#sidebar').classList.contains('open')) {
      const focusable = [$('#mobileBackdrop'), ...$('#sidebar').querySelectorAll('a[href],button:not([disabled])')];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last.focus();}
      else if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first.focus();}
    }
    if (event.key === 'Tab' && $('#overlay').classList.contains('open')) {
      const focusable = [...$('#overlay').querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea,select:not([disabled]),[tabindex="0"]')];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last?.focus();}
      else if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first?.focus();}
    }
  });
  window.addEventListener('popstate', () => {
    if (location.pathname !== '/pacific-web-demo/ventas/') setView(viewNames.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview', false);
  });
  async function initialize() {
    if (initializing) return;
    initializing = true;
    ++state.request;state.controller?.abort();state.controller=null;
    clearTimeout(searchTimer);searchTimer=null;
    ++state.coverage.request;state.coverage.controller?.abort();state.coverage.controller=null;
    closeDrawer();closeMenu();
    for(const key of filterNames)$('#'+key).value='';
    for(const id of ['coverageSearch','coverageConcept','coverageSubset']){const control=$('#'+id);if(control)control.value='';}
    for(const id of ['pageSize','coveragePageSize']){const control=$('#'+id);if(control)control.value='20';}
    for(const id of ['rankCurrency','matrixCurrency']){const control=$('#'+id);if(control)control.value='COP';}
    state.data=null;state.context=null;state.mode=null;state.filters=null;state.applied={};state.busy=true;
    state.page=1;state.pageSize=20;state.sort='import_label';state.asc=true;state.movementSort='id';state.movementAsc=true;
    state.rankingMode='ranking';state.currency='COP';state.matrixCurrency='COP';state.documentMode='summary';state.trackingMode='documents';
    Object.assign(state.coverage,{data:null,status:'idle',error:null,search:'',concept:'',subset:'',page:1,size:20,sort:'purchase_id',asc:true});
    $('#extraFilters').open=false;
    $('#view').hidden = true; $('#sourceBadge').textContent = 'ORIGEN POR COMPROBAR';
    $('#scopeSubtitle').textContent = 'Comprobando compañía y periodo disponibles.';
    $('#companyAvatar').textContent = '—'; $('#companyAvatar').setAttribute('aria-label','Compañía por comprobar');
    $('#year').replaceChildren(new Option('Por comprobar','')); $('#month').replaceChildren(new Option('Por comprobar',''));
    $('#periodHint').textContent = 'Comprobando el periodo y la fecha de referencia disponibles.';
    $('#searchLabel').textContent = 'Buscar en los datos disponibles';
    $('#filterChips').innerHTML = ''; $('#activeFilterCount').textContent = '';
    $('#sourceNotice').textContent = 'Comprobando el contexto de origen antes de presentar resultados.';
    $('#errorBox').hidden = true;
    try {
      const [context, filters] = await Promise.all([json('/api/v1/context'),json('/api/v1/filters')]);
      const mode = contextMode(context);
      assertResponseIdentity(context,filters);
      assertScope(context,filters?.scope);
      if (!['imports','warehouses','suppliers','articles','centers','states'].every(key=>Array.isArray(filters[key]))) throw new Error('Las opciones de filtros están incompletas.');
      state.mode = mode; state.context = context; applySourceUI();
      for (const id of ['state','import_id','warehouse_id','supplier_id','article_id','center']) { const element = $('#' + id); while (element.options.length > 1) element.remove(1); }
      {
        fillSelect('state',filters.states); fillSelect('import_id',filters.imports); fillSelect('warehouse_id',filters.warehouses,row => `${row.label.trim()} · ${row.description}`); fillSelect('supplier_id',filters.suppliers); fillSelect('article_id',filters.articles,row => `${row.code} · ${row.label}`); fillSelect('center',filters.centers);
      }
      state.filters = filters;
      await loadView();
      if(coverageActive()&&state.coverage.status==='idle'&&state.filters)loadCoverage();
    } catch(error) {
      $('#view').hidden = true; $('#errorBox').hidden = false;
      $('#errorBox').innerHTML = `<strong>No se pudo iniciar la vista.</strong><p>${escapeHTML(error.message)}</p><button class="btn ghost" data-retry>Reintentar</button>`;
      $('#resultMeta').textContent = 'Origen no disponible'; $('#view').setAttribute('aria-busy','false');
    } finally { initializing = false; state.busy=false; }
  }
  closeMenu();
  matchMedia('(max-width:650px)').addEventListener('change',closeMenu);
  if (location.pathname === '/pacific-web-demo/ventas/') {
    document.addEventListener('pacific:compras', initialize, {once: true});
    return;
  }
  initialize();
})();
