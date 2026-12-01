(() => {
"use strict";
const report = {"markup":"<main class=\"workspace dim-workspace\" id=\"mainContent\" tabindex=\"-1\">\n  <div class=\"heading-row\"><div><h1>Compras e importaciones</h1>\n    <p class=\"subtitle\">Compañía 1 · Datos de demostración</p></div></div>\n  <nav class=\"sales-report-nav\" aria-label=\"Informes de Compras e Importaciones\"><div class=\"sales-report-buttons\">\n    <a class=\"sales-report-button\" aria-current=\"page\" href=\"/pacific-web-demo/compras/dim/\">Compras2</a>\n  </div></nav>\n  <div class=\"dim-view-heading sales-report-heading\">\n    <h2>Documento de Importación DIM</h2>\n    <button class=\"btn view-catalog-trigger\" id=\"dimCatalog\" type=\"button\" data-views=\"[&quot;Documento de Importación DIM&quot;, &quot;Comparativo DIM&quot;, &quot;Resumen Costos Concepto&quot;, &quot;Resumen Costos Concepto 2&quot;, &quot;Comparativa Costos Impo&quot;]\">\n      <span class=\"view-catalog-trigger-icon\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i></span>Cambiar vista\n    </button>\n  </div>\n  <form class=\"filters dim-report-filters paridad-filters\" id=\"dimFilters\" data-historical-snapshot aria-label=\"Filtros de Compras2\"\n        data-calendar-coverage=\"[{&quot;year&quot;: &quot;2025&quot;, &quot;month&quot;: &quot;07&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2025&quot;, &quot;month&quot;: &quot;08&quot;, &quot;state&quot;: &quot;Cerrado&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2025&quot;, &quot;month&quot;: &quot;08&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2025&quot;, &quot;month&quot;: &quot;09&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2026&quot;, &quot;month&quot;: &quot;07&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2026&quot;, &quot;month&quot;: &quot;08&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 2}, {&quot;year&quot;: &quot;2026&quot;, &quot;month&quot;: &quot;09&quot;, &quot;state&quot;: &quot;Cumplido&quot;, &quot;documents&quot;: 1}, {&quot;year&quot;: &quot;2026&quot;, &quot;month&quot;: &quot;09&quot;, &quot;state&quot;: &quot;En elaboración&quot;, &quot;documents&quot;: 1}]\" data-document-options=\"[[&quot;801&quot;, &quot;DO 801 · Mar Azul Demo&quot;, &quot;801&quot;], [&quot;801&quot;, &quot;DO 802 · Mar Azul Demo&quot;, &quot;802&quot;], [&quot;805&quot;, &quot;DO 803 · Puerto Norte Demo&quot;, &quot;803&quot;], [&quot;805&quot;, &quot;DO 804 · Puerto Norte Demo&quot;, &quot;804&quot;], [&quot;801&quot;, &quot;DO 805 · Mar Azul Demo&quot;, &quot;805&quot;], [&quot;801&quot;, &quot;DO 806 · Mar Azul Demo&quot;, &quot;806&quot;], [&quot;805&quot;, &quot;DO 807 · Puerto Norte Demo&quot;, &quot;807&quot;], [&quot;805&quot;, &quot;DO 808 · Puerto Norte Demo&quot;, &quot;808&quot;], [&quot;803&quot;, &quot;DO 809 · Costa Clara Demo&quot;, &quot;809&quot;]]\">\n    \n<div class=\"filter\">\n  <label id=\"filter-year-label\">Año</label>\n  <details class=\"dim-calendar-filter\" data-empty=\"Todos los años\">\n    <summary aria-labelledby=\"filter-year-label filter-year-value\">\n      <span id=\"filter-year-value\">Todos los años</span>\n    </summary>\n    <div class=\"dim-calendar-options\" role=\"group\" aria-labelledby=\"filter-year-label\">\n      <label><input name=\"year\" type=\"checkbox\" value=\"2026\"><span>2026</span></label><label><input name=\"year\" type=\"checkbox\" value=\"2025\"><span>2025</span></label>\n    </div>\n  </details>\n</div>\n<div class=\"filter\">\n  <label id=\"filter-month-label\">Mes</label>\n  <details class=\"dim-calendar-filter\" data-empty=\"Todos los meses\">\n    <summary aria-labelledby=\"filter-month-label filter-month-value\">\n      <span id=\"filter-month-value\">Todos los meses</span>\n    </summary>\n    <div class=\"dim-calendar-options\" role=\"group\" aria-labelledby=\"filter-month-label\">\n      <label><input name=\"month\" type=\"checkbox\" value=\"07\"><span>julio</span></label><label><input name=\"month\" type=\"checkbox\" value=\"08\"><span>agosto</span></label><label><input name=\"month\" type=\"checkbox\" value=\"09\"><span>septiembre</span></label>\n    </div>\n  </details>\n</div><div class=\"filter\"><label for=\"paridad-oc\">OC</label><select id=\"paridad-oc\" name=\"oc\"><option value=\"\">Todas las órdenes</option><option value=\"721\">721</option><option value=\"722\">722</option><option value=\"723\">723</option><option value=\"724\">724</option><option value=\"725\">725</option><option value=\"726\">726</option><option value=\"727\">727</option><option value=\"728\">728</option><option value=\"729\">729</option></select></div>\n<div class=\"filter\">\n  <label id=\"filter-state-label\">Estado</label>\n  <details class=\"dim-calendar-filter\" data-empty=\"Todos los estados\">\n    <summary aria-labelledby=\"filter-state-label filter-state-value\">\n      <span id=\"filter-state-value\">Todos los estados</span>\n    </summary>\n    <div class=\"dim-calendar-options\" role=\"group\" aria-labelledby=\"filter-state-label\">\n      <label><input name=\"state\" type=\"checkbox\" value=\"Cerrado\"><span>Cerrado</span></label><label><input name=\"state\" type=\"checkbox\" value=\"Cumplido\"><span>Cumplido</span></label><label><input name=\"state\" type=\"checkbox\" value=\"En elaboración\"><span>En elaboración</span></label>\n    </div>\n  </details>\n</div><div class=\"filter\"><label for=\"paridad-warehouse_id\">Bodega</label><select id=\"paridad-warehouse_id\" name=\"warehouse_id\"><option value=\"\">Todas las bodegas</option><option value=\"801\">B01</option><option value=\"803\">B03</option><option value=\"805\">B05</option></select></div><div class=\"filter\"><label for=\"paridad-import_id\">DIM</label><select id=\"paridad-import_id\" name=\"import_id\"><option value=\"\">Todas las importaciones</option><option value=\"801\">DIM/DEMO/801</option><option value=\"802\">DIM/DEMO/802</option><option value=\"803\">DIM/DEMO/803</option><option value=\"804\">DIM/DEMO/804</option><option value=\"805\">DIM/DEMO/805</option><option value=\"806\">DIM/DEMO/806</option><option value=\"807\">DIM/DEMO/807</option><option value=\"808\">DIM/DEMO/808</option><option value=\"809\">DIM/DEMO/809</option></select></div><div class=\"filter\"><label for=\"paridad-ref\">Ref</label><select id=\"paridad-ref\" name=\"ref\"><option value=\"\">Todas las referencias</option><option value=\"DO 801 · Mar Azul Demo\">DO 801 · Mar Azul Demo</option><option value=\"DO 802 · Mar Azul Demo\">DO 802 · Mar Azul Demo</option><option value=\"DO 803 · Puerto Norte Demo\">DO 803 · Puerto Norte Demo</option><option value=\"DO 804 · Puerto Norte Demo\">DO 804 · Puerto Norte Demo</option><option value=\"DO 805 · Mar Azul Demo\">DO 805 · Mar Azul Demo</option><option value=\"DO 806 · Mar Azul Demo\">DO 806 · Mar Azul Demo</option><option value=\"DO 807 · Puerto Norte Demo\">DO 807 · Puerto Norte Demo</option><option value=\"DO 808 · Puerto Norte Demo\">DO 808 · Puerto Norte Demo</option><option value=\"DO 809 · Costa Clara Demo\">DO 809 · Costa Clara Demo</option></select></div><div class=\"filter\"><label for=\"paridad-origen\">Origen</label><select id=\"paridad-origen\" name=\"origen\"><option value=\"\">Todos los orígenes</option><option value=\"Callao\">Callao</option><option value=\"Valparaíso\">Valparaíso</option><option value=\"Veracruz\">Veracruz</option></select></div><div class=\"filter\"><label for=\"paridad-destino\">Destino</label><select id=\"paridad-destino\" name=\"destino\"><option value=\"\">Todos los destinos</option><option value=\"Bogotá\">Bogotá</option><option value=\"Cali\">Cali</option><option value=\"Medellín\">Medellín</option></select></div><button class=\"btn primary\" type=\"submit\">Aplicar filtros</button>\n    <a class=\"btn ghost\" href=\"/pacific-web-demo/compras/dim/\">Limpiar filtros</a>\n  </form>\n  <section class=\"panel paridad-logistica\" aria-label=\"Cabecera logística\"><dl class=\"dim-totals\"><div><dt>Ref</dt><dd>DO 801 · Mar Azul Demo</dd></div><div><dt>Incoterms</dt><dd>CIF</dd></div><div><dt>POP</dt><dd>20/06/2025</dd></div><div><dt>DIM</dt><dd>10/07/2025</dd></div><div><dt>ETA PLANTA</dt><dd>23/07/2025</dd></div><div><dt>Origen</dt><dd>Callao</dd></div><div><dt>Destino</dt><dd>Bogotá</dd></div></dl></section>\n  <dl class=\"dim-report-summary\" aria-label=\"Indicadores de Importaciones\"><div><dt>TRM</dt><dd>3.955,00</dd></div><div><dt>Prov $ · COP</dt><dd>641.906.529,00</dd></div><div><dt>Prov USD</dt><dd>162.522,00</dd></div><div><dt>Origen · COP</dt><dd>18.288.900,00</dd></div><div><dt>Nac · COP</dt><dd>27.082.377,00</dd></div><div><dt>Destino · COP</dt><dd>27.227.700,00</dd></div></dl>\n  \n\n<section class=\"panel dim-panel\" id=\"dimOcPanel\" aria-labelledby=\"dimOcPanel-title\">\n  <div class=\"panel-head dim-panel-head\"><div><h2 id=\"dimOcPanel-title\">Importaciones</h2><p>81 filas · 9 DIM</p></div></div>\n  <div class=\"table-wrap dim-table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"Importaciones\">\n    <table class=\"dim-table\"><thead><tr><th scope=\"col\">DIM</th><th scope=\"col\">Bod</th><th scope=\"col\">POP</th><th scope=\"col\">item_id</th><th scope=\"col\">Referencia</th><th scope=\"col\" class=\"numeric\">Precio Unit POP</th><th scope=\"col\">Moneda POP</th><th scope=\"col\" class=\"numeric\">Cant. POP</th><th scope=\"col\" class=\"numeric\">Cant. Fact</th><th scope=\"col\">UM</th><th scope=\"col\" class=\"numeric\">Costo Unit COP</th><th scope=\"col\" class=\"numeric\">Costo Total COP</th><th scope=\"col\" class=\"numeric\">Costo Unit CIF UMI</th></tr></thead><tbody></tbody></table>\n  </div>\n</section>\n  \n  \n<section class=\"panel dim-panel\" id=\"dimProviderPanel\" aria-labelledby=\"dimProviderPanel-title\">\n  <div class=\"panel-head dim-panel-head\"><div><h2 id=\"dimProviderPanel-title\">C_PROVEEDOR</h2><p>81 movimientos</p></div></div>\n  <div class=\"table-wrap dim-table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"C_PROVEEDOR\">\n    <table class=\"dim-table\"><thead><tr><th scope=\"col\">DIM</th><th scope=\"col\">Bod</th><th scope=\"col\">ItemID</th><th scope=\"col\">Producto</th><th scope=\"col\" class=\"numeric\">Cant. Fact</th><th scope=\"col\" class=\"numeric\">Valor COP Unit</th><th scope=\"col\" class=\"numeric\">Valor COP</th><th scope=\"col\" class=\"numeric\">Valor USD</th><th scope=\"col\" class=\"numeric\">TRM</th></tr></thead><tbody></tbody></table>\n  </div>\n</section>\n  \n<section class=\"panel dim-panel\" id=\"dimDetalle-origen\" aria-labelledby=\"dimDetalle-origen-title\">\n  <div class=\"panel-head dim-panel-head\"><div><h2 id=\"dimDetalle-origen-title\">C_ORIGEN</h2><p>18 partidas agrupadas</p></div></div>\n  <div class=\"table-wrap dim-table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"C_ORIGEN\">\n    <table class=\"dim-table\"><thead><tr><th scope=\"col\">DIM</th><th scope=\"col\">Bod</th><th scope=\"col\">Tercero</th><th scope=\"col\">Concepto</th><th scope=\"col\" class=\"numeric\">Valor Neto Local · COP</th></tr></thead><tbody></tbody></table>\n  </div>\n</section>\n<section class=\"panel dim-panel\" id=\"dimDetalle-nacionalizacion\" aria-labelledby=\"dimDetalle-nacionalizacion-title\">\n  <div class=\"panel-head dim-panel-head\"><div><h2 id=\"dimDetalle-nacionalizacion-title\">C_NACIONALIZACION</h2><p>18 partidas agrupadas</p></div></div>\n  <div class=\"table-wrap dim-table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"C_NACIONALIZACION\">\n    <table class=\"dim-table\"><thead><tr><th scope=\"col\">DIM</th><th scope=\"col\">Bod</th><th scope=\"col\">Tercero</th><th scope=\"col\">Concepto</th><th scope=\"col\" class=\"numeric\">Valor Antes de imp · COP</th><th scope=\"col\" class=\"numeric\">Impuesto · COP</th><th scope=\"col\" class=\"numeric\">Valor Neto Local · COP</th></tr></thead><tbody></tbody></table>\n  </div>\n</section>\n<section class=\"panel dim-panel\" id=\"dimDetalle-destino\" aria-labelledby=\"dimDetalle-destino-title\">\n  <div class=\"panel-head dim-panel-head\"><div><h2 id=\"dimDetalle-destino-title\">C_DESTINO</h2><p>18 partidas agrupadas</p></div></div>\n  <div class=\"table-wrap dim-table-wrap\" tabindex=\"0\" role=\"region\" aria-label=\"C_DESTINO\">\n    <table class=\"dim-table\"><thead><tr><th scope=\"col\">DIM</th><th scope=\"col\">Bod</th><th scope=\"col\">Tercero</th><th scope=\"col\">Concepto</th><th scope=\"col\" class=\"numeric\">Valor Neto Local · COP</th></tr></thead><tbody></tbody></table>\n  </div>\n</section>\n</main>","icons":{"grid":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/>","trend":"<path d=\"m3 16 6-6 5 4 7-9M15 5h6v6\"/>","wallet":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"15\" rx=\"2\"/><path d=\"M3 8h18M15 12h6v5h-6zM16 14.5h1\"/>","shield":"<path d=\"m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM8 12l3 3 5-6\"/>"},"catalogue":["Documento de Importación DIM","Comparativo DIM","Resumen Costos Concepto","Resumen Costos Concepto 2","Comparativa Costos Impo"],"panels":{"main":{"id":"dimOcPanel","rows":[[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900103","Lomos de atún","13,25","USD","60,00","56,00","UND","52.894,75","2.962.106,00","14,13"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900104","Mezcla marinera","22,25","USD","67,00","63,00","CJ","87.001,75","5.481.110,25","5,81"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900105","Sardina en aceite","8,25","USD","74,00","70,00","UND","35.019,75","2.451.382,50","9,36"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900106","Pulpo en trozos","37,25","USD","81,00","77,00","CJ","143.986,75","11.086.979,75","9,62"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900107","Filete de tilapia","16,25","USD","88,00","84,00","CJ","65.803,75","5.527.515,00","3,52"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900108","Atún en agua","14,25","USD","95,00","91,00","UND","58.737,75","5.345.135,25","15,69"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900109","Bocaditos de pescado","21,25","USD","102,00","98,00","CJ","85.358,75","8.365.157,50","5,70"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900110","Camarón cocido","34,25","USD","109,00","105,00","CJ","134.437,75","14.115.963,75","7,18"]],[0,"721",["DO 801 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2025-06-20","2025-07-10","2025-07-23"],["DIM/DEMO/801","B01","721","900111","Calamar laminado","20,25","USD","116,00","112,00","CJ","82.455,75","9.235.044,00","7,34"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900106","Pulpo en trozos","37,50","USD","71,00","67,00","CJ","145.650,00","9.758.550,00","9,59"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900107","Filete de tilapia","16,50","USD","78,00","74,00","CJ","66.354,00","4.910.196,00","3,50"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900108","Atún en agua","14,50","USD","85,00","81,00","UND","59.182,00","4.793.742,00","15,59"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900109","Bocaditos de pescado","21,50","USD","92,00","88,00","CJ","86.174,00","7.583.312,00","5,68"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900110","Camarón cocido","34,50","USD","99,00","95,00","CJ","135.942,00","12.914.490,00","7,16"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900111","Calamar laminado","20,50","USD","106,00","102,00","CJ","83.218,00","8.488.236,00","7,31"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900100","Filete de merluza","18,50","USD","113,00","109,00","CJ","76.046,00","8.289.014,00","5,01"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900101","Camarón pelado","29,50","USD","120,00","116,00","CJ","118.222,00","13.713.752,00","5,19"]],[1,"722",["DO 802 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2025-07-23","2025-08-12","2025-08-25"],["DIM/DEMO/802","B01","722","900102","Calamar en anillos","24,50","USD","127,00","123,00","CJ","99.662,00","12.258.426,00","5,25"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900109","Bocaditos de pescado","21,75","USD","82,00","78,00","CJ","87.015,75","6.787.228,50","5,65"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900110","Camarón cocido","34,75","USD","89,00","85,00","CJ","137.472,75","11.685.183,75","7,14"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900111","Calamar laminado","20,75","USD","96,00","92,00","CJ","84.006,75","7.728.621,00","7,28"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900100","Filete de merluza","18,75","USD","103,00","99,00","CJ","76.728,75","7.596.146,25","4,98"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900101","Camarón pelado","29,75","USD","110,00","106,00","CJ","119.487,75","12.665.701,50","5,17"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900102","Calamar en anillos","24,75","USD","117,00","113,00","CJ","100.662,75","11.374.890,75","5,23"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900103","Lomos de atún","13,75","USD","124,00","120,00","UND","58.743,75","7.049.250,00","15,26"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900104","Mezcla marinera","22,75","USD","131,00","127,00","CJ","93.804,75","11.913.203,25","6,09"]],[2,"723",["DO 803 · Puerto Norte Demo","CIF","Veracruz","Cali","2025-08-02","2025-08-22","2025-09-04"],["DIM/DEMO/803","B05","723","900105","Sardina en aceite","8,75","USD","138,00","134,00","UND","40.338,75","5.405.392,50","10,48"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900100","Filete de merluza","19,00","USD","93,00","89,00","CJ","77.438,00","6.891.982,00","4,96"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900101","Camarón pelado","30,00","USD","100,00","96,00","CJ","120.780,00","11.594.880,00","5,16"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900102","Calamar en anillos","25,00","USD","107,00","103,00","CJ","101.690,00","10.474.070,00","5,21"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900103","Lomos de atún","14,00","USD","114,00","110,00","UND","59.188,00","6.510.680,00","15,17"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900104","Mezcla marinera","23,00","USD","121,00","117,00","CJ","94.726,00","11.082.942,00","6,07"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900105","Sardina en aceite","9,00","USD","128,00","124,00","UND","40.518,00","5.024.232,00","10,38"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900106","Pulpo en trozos","38,00","USD","135,00","131,00","CJ","154.096,00","20.186.576,00","9,87"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900107","Filete de tilapia","17,00","USD","52,00","48,00","CJ","72.574,00","3.483.552,00","3,72"]],[3,"724",["DO 804 · Puerto Norte Demo","FOB","Veracruz","Cali","2025-08-20","2025-09-09","2025-09-22"],["DIM/DEMO/804","B05","724","900108","Atún en agua","15,00","USD","59,00","55,00","UND","65.190,00","3.585.450,00","16,71"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900103","Lomos de atún","14,25","USD","104,00","100,00","UND","59.658,75","5.965.875,00","15,08"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900104","Mezcla marinera","23,25","USD","111,00","107,00","CJ","95.673,75","10.237.091,25","6,05"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900105","Sardina en aceite","9,25","USD","118,00","114,00","UND","40.723,75","4.642.507,50","10,30"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900106","Pulpo en trozos","38,25","USD","125,00","121,00","CJ","155.838,75","18.856.488,75","9,85"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900107","Filete de tilapia","17,25","USD","132,00","128,00","CJ","73.203,75","9.370.080,00","3,70"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900108","Atún en agua","15,25","USD","49,00","45,00","UND","65.713,75","2.957.118,75","16,62"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900109","Bocaditos de pescado","22,25","USD","56,00","52,00","CJ","93.818,75","4.878.575,00","5,93"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900110","Camarón cocido","35,25","USD","63,00","59,00","CJ","145.653,75","8.593.571,25","7,37"]],[4,"725",["DO 805 · Mar Azul Demo","CIF","Valparaíso","Bogotá","2026-06-24","2026-07-14","2026-07-27"],["DIM/DEMO/805","B01","725","900111","Calamar laminado","21,25","USD","70,00","66,00","CJ","90.703,75","5.986.447,50","7,64"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900106","Pulpo en trozos","38,50","USD","115,00","111,00","CJ","157.608,00","17.494.488,00","9,83"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900107","Filete de tilapia","17,50","USD","122,00","118,00","CJ","73.860,00","8.715.480,00","3,69"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900108","Atún en agua","15,50","USD","129,00","125,00","UND","66.264,00","8.283.000,00","16,53"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900109","Bocaditos de pescado","22,50","USD","136,00","132,00","CJ","94.740,00","12.505.680,00","5,91"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900110","Camarón cocido","35,50","USD","53,00","49,00","CJ","147.264,00","7.215.936,00","7,35"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900111","Calamar laminado","21,50","USD","60,00","56,00","CJ","91.572,00","5.128.032,00","7,62"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900100","Filete de merluza","19,50","USD","67,00","63,00","CJ","83.976,00","5.290.488,00","5,24"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900101","Camarón pelado","30,50","USD","74,00","70,00","CJ","128.484,00","8.993.880,00","5,34"]],[5,"726",["DO 806 · Mar Azul Demo","FOB","Valparaíso","Bogotá","2026-07-24","2026-08-13","2026-08-26"],["DIM/DEMO/806","B01","726","900102","Calamar en anillos","25,50","USD","81,00","77,00","CJ","108.864,00","8.382.528,00","5,43"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900109","Bocaditos de pescado","22,75","USD","126,00","122,00","CJ","95.687,75","11.673.905,50","5,89"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900110","Camarón cocido","35,75","USD","133,00","129,00","CJ","148.900,75","19.208.196,75","7,33"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900111","Calamar laminado","21,75","USD","50,00","46,00","CJ","92.466,75","4.253.470,50","7,59"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900100","Filete de merluza","19,75","USD","57,00","53,00","CJ","84.764,75","4.492.531,75","5,22"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900101","Camarón pelado","30,75","USD","64,00","60,00","CJ","129.855,75","7.791.345,00","5,33"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900102","Calamar en anillos","25,75","USD","71,00","67,00","CJ","109.970,75","7.368.040,25","5,42"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900103","Lomos de atún","14,75","USD","78,00","74,00","UND","65.719,75","4.863.261,50","16,18"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900104","Mezcla marinera","23,75","USD","85,00","81,00","CJ","102.688,75","8.317.788,75","6,32"]],[6,"727",["DO 807 · Puerto Norte Demo","CIF","Veracruz","Cali","2026-07-31","2026-08-20","2026-09-02"],["DIM/DEMO/807","B05","727","900105","Sardina en aceite","9,75","USD","92,00","88,00","UND","46.254,75","4.070.418,00","11,39"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900100","Filete de merluza","20,00","USD","137,00","133,00","CJ","85.580,00","11.382.140,00","5,20"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900101","Camarón pelado","31,00","USD","54,00","50,00","CJ","131.254,00","6.562.700,00","5,32"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900102","Calamar en anillos","26,00","USD","61,00","57,00","CJ","111.104,00","6.332.928,00","5,40"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900103","Lomos de atún","15,00","USD","68,00","64,00","UND","66.270,00","4.241.280,00","16,11"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900104","Mezcla marinera","24,00","USD","75,00","71,00","CJ","103.716,00","7.363.836,00","6,30"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900105","Sardina en aceite","10,00","USD","82,00","78,00","UND","46.540,00","3.630.120,00","11,31"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900106","Pulpo en trozos","39,00","USD","89,00","85,00","CJ","166.266,00","14.132.610,00","10,10"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900107","Filete de tilapia","18,00","USD","96,00","92,00","CJ","80.292,00","7.386.864,00","3,90"]],[7,"728",["DO 808 · Puerto Norte Demo","FOB","Veracruz","Cali","2026-08-27","2026-09-16","2026-09-29"],["DIM/DEMO/808","B05","728","900108","Atún en agua","16,00","USD","103,00","99,00","UND","72.484,00","7.175.916,00","17,62"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900103","Lomos de atún","15,25","USD","58,00","54,00","UND","66.846,75","3.609.724,50","16,04"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900104","Mezcla marinera","24,25","USD","65,00","61,00","CJ","104.769,75","6.390.954,75","6,29"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900105","Sardina en aceite","10,25","USD","72,00","68,00","UND","46.851,75","3.185.919,00","11,24"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900106","Pulpo en trozos","39,25","USD","79,00","75,00","CJ","168.114,75","12.608.606,25","10,09"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900107","Filete de tilapia","18,25","USD","86,00","82,00","CJ","81.027,75","6.644.275,50","3,89"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900108","Atún en agua","16,25","USD","93,00","89,00","UND","73.113,75","6.507.123,75","17,55"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900109","Bocaditos de pescado","23,25","USD","100,00","96,00","CJ","102.702,75","9.859.464,00","6,16"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900110","Camarón cocido","36,25","USD","107,00","103,00","CJ","157.293,75","16.201.256,25","7,55"]],[8,"729",["DO 809 · Costa Clara Demo","CIF","Callao","Medellín","2026-09-03","2026-09-23","2026-10-06"],["DIM/DEMO/809","B03","729","900111","Calamar laminado","22,25","USD","114,00","110,00","CJ","99.375,75","10.931.332,50","7,95"]]]},"provider":{"id":"dimProviderPanel","rows":[[0,null,null,["DIM/DEMO/801","B01","900103","Lomos de atún","56,00","49.594,75","2.777.306,00","742,00","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900104","Mezcla marinera","63,00","83.281,75","5.246.750,25","1.401,75","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900105","Sardina en aceite","70,00","30.879,75","2.161.582,50","577,50","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900106","Pulpo en trozos","77,00","139.426,75","10.735.859,75","2.868,25","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900107","Filete de tilapia","84,00","60.823,75","5.109.195,00","1.365,00","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900108","Atún en agua","91,00","53.337,75","4.853.735,25","1.296,75","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900109","Bocaditos de pescado","98,00","79.538,75","7.794.797,50","2.082,50","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900110","Camarón cocido","105,00","128.197,75","13.460.763,75","3.596,25","3.743,00"]],[0,null,null,["DIM/DEMO/801","B01","900111","Calamar laminado","112,00","75.795,75","8.489.124,00","2.268,00","3.743,00"]],[1,null,null,["DIM/DEMO/802","B01","900106","Pulpo en trozos","67,00","142.350,00","9.537.450,00","2.512,50","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900107","Filete de tilapia","74,00","62.634,00","4.634.916,00","1.221,00","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900108","Atún en agua","81,00","55.042,00","4.458.402,00","1.174,50","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900109","Bocaditos de pescado","88,00","81.614,00","7.182.032,00","1.892,00","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900110","Camarón cocido","95,00","130.962,00","12.441.390,00","3.277,50","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900111","Calamar laminado","102,00","77.818,00","7.937.436,00","2.091,00","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900100","Filete de merluza","109,00","70.226,00","7.654.634,00","2.016,50","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900101","Camarón pelado","116,00","111.982,00","12.989.912,00","3.422,00","3.796,00"]],[1,null,null,["DIM/DEMO/802","B01","900102","Calamar en anillos","123,00","93.002,00","11.439.246,00","3.013,50","3.796,00"]],[2,null,null,["DIM/DEMO/803","B05","900109","Bocaditos de pescado","78,00","83.715,75","6.529.828,50","1.696,50","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900110","Camarón cocido","85,00","133.752,75","11.368.983,75","2.953,75","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900111","Calamar laminado","92,00","79.866,75","7.347.741,00","1.909,00","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900100","Filete de merluza","99,00","72.168,75","7.144.706,25","1.856,25","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900101","Camarón pelado","106,00","114.507,75","12.137.821,50","3.153,50","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900102","Calamar en anillos","113,00","95.262,75","10.764.690,75","2.796,75","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900103","Lomos de atún","120,00","52.923,75","6.350.850,00","1.650,00","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900104","Mezcla marinera","127,00","87.564,75","11.120.723,25","2.889,25","3.849,00"]],[2,null,null,["DIM/DEMO/803","B05","900105","Sardina en aceite","134,00","33.678,75","4.512.952,50","1.172,50","3.849,00"]],[3,null,null,["DIM/DEMO/804","B05","900100","Filete de merluza","89,00","74.138,00","6.598.282,00","1.691,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900101","Camarón pelado","96,00","117.060,00","11.237.760,00","2.880,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900102","Calamar en anillos","103,00","97.550,00","10.047.650,00","2.575,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900103","Lomos de atún","110,00","54.628,00","6.009.080,00","1.540,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900104","Mezcla marinera","117,00","89.746,00","10.500.282,00","2.691,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900105","Sardina en aceite","124,00","35.118,00","4.354.632,00","1.116,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900106","Pulpo en trozos","131,00","148.276,00","19.424.156,00","4.978,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900107","Filete de tilapia","48,00","66.334,00","3.184.032,00","816,00","3.902,00"]],[3,null,null,["DIM/DEMO/804","B05","900108","Atún en agua","55,00","58.530,00","3.219.150,00","825,00","3.902,00"]],[4,null,null,["DIM/DEMO/805","B01","900103","Lomos de atún","100,00","56.358,75","5.635.875,00","1.425,00","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900104","Mezcla marinera","107,00","91.953,75","9.839.051,25","2.487,75","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900105","Sardina en aceite","114,00","36.583,75","4.170.547,50","1.054,50","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900106","Pulpo en trozos","121,00","151.278,75","18.304.728,75","4.628,25","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900107","Filete de tilapia","128,00","68.223,75","8.732.640,00","2.208,00","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900108","Atún en agua","45,00","60.313,75","2.714.118,75","686,25","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900109","Bocaditos de pescado","52,00","87.998,75","4.575.935,00","1.157,00","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900110","Camarón cocido","59,00","139.413,75","8.225.411,25","2.079,75","3.955,00"]],[4,null,null,["DIM/DEMO/805","B01","900111","Calamar laminado","66,00","84.043,75","5.546.887,50","1.402,50","3.955,00"]],[5,null,null,["DIM/DEMO/806","B01","900106","Pulpo en trozos","111,00","154.308,00","17.128.188,00","4.273,50","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900107","Filete de tilapia","118,00","70.140,00","8.276.520,00","2.065,00","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900108","Atún en agua","125,00","62.124,00","7.765.500,00","1.937,50","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900109","Bocaditos de pescado","132,00","90.180,00","11.903.760,00","2.970,00","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900110","Camarón cocido","49,00","142.284,00","6.971.916,00","1.739,50","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900111","Calamar laminado","56,00","86.172,00","4.825.632,00","1.204,00","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900100","Filete de merluza","63,00","78.156,00","4.923.828,00","1.228,50","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900101","Camarón pelado","70,00","122.244,00","8.557.080,00","2.135,00","4.008,00"]],[5,null,null,["DIM/DEMO/806","B01","900102","Calamar en anillos","77,00","102.204,00","7.869.708,00","1.963,50","4.008,00"]],[6,null,null,["DIM/DEMO/807","B05","900109","Bocaditos de pescado","122,00","92.387,75","11.271.305,50","2.775,50","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900110","Camarón cocido","129,00","145.180,75","18.728.316,75","4.611,75","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900111","Calamar laminado","46,00","88.326,75","4.063.030,50","1.000,50","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900100","Filete de merluza","53,00","80.204,75","4.250.851,75","1.046,75","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900101","Camarón pelado","60,00","124.875,75","7.492.545,00","1.845,00","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900102","Calamar en anillos","67,00","104.570,75","7.006.240,25","1.725,25","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900103","Lomos de atún","74,00","59.899,75","4.432.581,50","1.091,50","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900104","Mezcla marinera","81,00","96.448,75","7.812.348,75","1.923,75","4.061,00"]],[6,null,null,["DIM/DEMO/807","B05","900105","Sardina en aceite","88,00","39.594,75","3.484.338,00","858,00","4.061,00"]],[7,null,null,["DIM/DEMO/808","B05","900100","Filete de merluza","133,00","82.280,00","10.943.240,00","2.660,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900101","Camarón pelado","50,00","127.534,00","6.376.700,00","1.550,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900102","Calamar en anillos","57,00","106.964,00","6.096.948,00","1.482,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900103","Lomos de atún","64,00","61.710,00","3.949.440,00","960,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900104","Mezcla marinera","71,00","98.736,00","7.010.256,00","1.704,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900105","Sardina en aceite","78,00","41.140,00","3.208.920,00","780,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900106","Pulpo en trozos","85,00","160.446,00","13.637.910,00","3.315,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900107","Filete de tilapia","92,00","74.052,00","6.812.784,00","1.656,00","4.114,00"]],[7,null,null,["DIM/DEMO/808","B05","900108","Atún en agua","99,00","65.824,00","6.516.576,00","1.584,00","4.114,00"]],[8,null,null,["DIM/DEMO/809","B03","900103","Lomos de atún","54,00","63.546,75","3.431.524,50","823,50","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900104","Mezcla marinera","61,00","101.049,75","6.164.034,75","1.479,25","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900105","Sardina en aceite","68,00","42.711,75","2.904.399,00","697,00","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900106","Pulpo en trozos","75,00","163.554,75","12.266.606,25","2.943,75","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900107","Filete de tilapia","82,00","76.047,75","6.235.915,50","1.496,50","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900108","Atún en agua","89,00","67.713,75","6.026.523,75","1.446,25","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900109","Bocaditos de pescado","96,00","96.882,75","9.300.744,00","2.232,00","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900110","Camarón cocido","103,00","151.053,75","15.558.536,25","3.733,75","4.167,00"]],[8,null,null,["DIM/DEMO/809","B03","900111","Calamar laminado","110,00","92.715,75","10.198.732,50","2.447,50","4.167,00"]]]},"origen":{"id":"dimDetalle-origen","rows":[[0,null,null,["DIM/DEMO/801","B01","Logística Demo","Flete marítimo","456.800,00"]],[0,null,null,["DIM/DEMO/801","B01","Logística Demo","Seguro de transporte","535.300,00"]],[1,null,null,["DIM/DEMO/802","B01","Logística Demo","Flete marítimo","586.800,00"]],[1,null,null,["DIM/DEMO/802","B01","Logística Demo","Seguro de transporte","665.300,00"]],[2,null,null,["DIM/DEMO/803","B05","Logística Demo","Flete marítimo","716.800,00"]],[2,null,null,["DIM/DEMO/803","B05","Logística Demo","Seguro de transporte","795.300,00"]],[3,null,null,["DIM/DEMO/804","B05","Logística Demo","Flete marítimo","846.800,00"]],[3,null,null,["DIM/DEMO/804","B05","Logística Demo","Seguro de transporte","925.300,00"]],[4,null,null,["DIM/DEMO/805","B01","Logística Demo","Flete marítimo","976.800,00"]],[4,null,null,["DIM/DEMO/805","B01","Logística Demo","Seguro de transporte","1.055.300,00"]],[5,null,null,["DIM/DEMO/806","B01","Logística Demo","Flete marítimo","1.106.800,00"]],[5,null,null,["DIM/DEMO/806","B01","Logística Demo","Seguro de transporte","1.185.300,00"]],[6,null,null,["DIM/DEMO/807","B05","Logística Demo","Flete marítimo","1.236.800,00"]],[6,null,null,["DIM/DEMO/807","B05","Logística Demo","Seguro de transporte","1.315.300,00"]],[7,null,null,["DIM/DEMO/808","B05","Logística Demo","Flete marítimo","1.366.800,00"]],[7,null,null,["DIM/DEMO/808","B05","Logística Demo","Seguro de transporte","1.445.300,00"]],[8,null,null,["DIM/DEMO/809","B03","Logística Demo","Flete marítimo","1.496.800,00"]],[8,null,null,["DIM/DEMO/809","B03","Logística Demo","Seguro de transporte","1.575.300,00"]]]},"nacionalizacion":{"id":"dimDetalle-nacionalizacion","rows":[[0,null,null,["DIM/DEMO/801","B01","Agencia Demo","Servicios de aduana","705.100,00","133.969,00","839.069,00"]],[0,null,null,["DIM/DEMO/801","B01","Agencia Demo","Inspección documental","783.600,00","148.884,00","932.484,00"]],[1,null,null,["DIM/DEMO/802","B01","Agencia Demo","Servicios de aduana","835.100,00","158.669,00","993.769,00"]],[1,null,null,["DIM/DEMO/802","B01","Agencia Demo","Inspección documental","913.600,00","173.584,00","1.087.184,00"]],[2,null,null,["DIM/DEMO/803","B05","Agencia Demo","Servicios de aduana","965.100,00","183.369,00","1.148.469,00"]],[2,null,null,["DIM/DEMO/803","B05","Agencia Demo","Inspección documental","1.043.600,00","198.284,00","1.241.884,00"]],[3,null,null,["DIM/DEMO/804","B05","Agencia Demo","Servicios de aduana","1.095.100,00","208.069,00","1.303.169,00"]],[3,null,null,["DIM/DEMO/804","B05","Agencia Demo","Inspección documental","1.173.600,00","222.984,00","1.396.584,00"]],[4,null,null,["DIM/DEMO/805","B01","Agencia Demo","Servicios de aduana","1.225.100,00","232.769,00","1.457.869,00"]],[4,null,null,["DIM/DEMO/805","B01","Agencia Demo","Inspección documental","1.303.600,00","247.684,00","1.551.284,00"]],[5,null,null,["DIM/DEMO/806","B01","Agencia Demo","Servicios de aduana","1.355.100,00","257.469,00","1.612.569,00"]],[5,null,null,["DIM/DEMO/806","B01","Agencia Demo","Inspección documental","1.433.600,00","272.384,00","1.705.984,00"]],[6,null,null,["DIM/DEMO/807","B05","Agencia Demo","Servicios de aduana","1.485.100,00","282.169,00","1.767.269,00"]],[6,null,null,["DIM/DEMO/807","B05","Agencia Demo","Inspección documental","1.563.600,00","297.084,00","1.860.684,00"]],[7,null,null,["DIM/DEMO/808","B05","Agencia Demo","Servicios de aduana","1.615.100,00","306.869,00","1.921.969,00"]],[7,null,null,["DIM/DEMO/808","B05","Agencia Demo","Inspección documental","1.693.600,00","321.784,00","2.015.384,00"]],[8,null,null,["DIM/DEMO/809","B03","Agencia Demo","Servicios de aduana","1.745.100,00","331.569,00","2.076.669,00"]],[8,null,null,["DIM/DEMO/809","B03","Agencia Demo","Inspección documental","1.823.600,00","346.484,00","2.170.084,00"]]]},"destino":{"id":"dimDetalle-destino","rows":[[0,null,null,["DIM/DEMO/801","B01","Transporte Demo","Transporte al almacén","953.400,00"]],[0,null,null,["DIM/DEMO/801","B01","Transporte Demo","Almacenamiento temporal","1.031.900,00"]],[1,null,null,["DIM/DEMO/802","B01","Transporte Demo","Transporte al almacén","1.083.400,00"]],[1,null,null,["DIM/DEMO/802","B01","Transporte Demo","Almacenamiento temporal","1.161.900,00"]],[2,null,null,["DIM/DEMO/803","B05","Transporte Demo","Transporte al almacén","1.213.400,00"]],[2,null,null,["DIM/DEMO/803","B05","Transporte Demo","Almacenamiento temporal","1.291.900,00"]],[3,null,null,["DIM/DEMO/804","B05","Transporte Demo","Transporte al almacén","1.343.400,00"]],[3,null,null,["DIM/DEMO/804","B05","Transporte Demo","Almacenamiento temporal","1.421.900,00"]],[4,null,null,["DIM/DEMO/805","B01","Transporte Demo","Transporte al almacén","1.473.400,00"]],[4,null,null,["DIM/DEMO/805","B01","Transporte Demo","Almacenamiento temporal","1.551.900,00"]],[5,null,null,["DIM/DEMO/806","B01","Transporte Demo","Transporte al almacén","1.603.400,00"]],[5,null,null,["DIM/DEMO/806","B01","Transporte Demo","Almacenamiento temporal","1.681.900,00"]],[6,null,null,["DIM/DEMO/807","B05","Transporte Demo","Transporte al almacén","1.733.400,00"]],[6,null,null,["DIM/DEMO/807","B05","Transporte Demo","Almacenamiento temporal","1.811.900,00"]],[7,null,null,["DIM/DEMO/808","B05","Transporte Demo","Transporte al almacén","1.863.400,00"]],[7,null,null,["DIM/DEMO/808","B05","Transporte Demo","Almacenamiento temporal","1.941.900,00"]],[8,null,null,["DIM/DEMO/809","B03","Transporte Demo","Transporte al almacén","1.993.400,00"]],[8,null,null,["DIM/DEMO/809","B03","Transporte Demo","Almacenamiento temporal","2.071.900,00"]]]}},"months":{"01":"enero","02":"febrero","03":"marzo","04":"abril","05":"mayo","06":"junio","07":"julio","08":"agosto","09":"septiembre","10":"octubre","11":"noviembre","12":"diciembre"},"scopeFields":["year","month","warehouse_id","import_id","ref","origen","destino"],"choices":{"year":["2026","2025"],"month":["07","08","09"],"state":["Cerrado","Cumplido","En elaboración"],"warehouse_id":["801","803","805"],"import_id":["801","802","803","804","805","806","807","808","809"],"ref":["DO 801 · Mar Azul Demo","DO 802 · Mar Azul Demo","DO 803 · Puerto Norte Demo","DO 804 · Puerto Norte Demo","DO 805 · Mar Azul Demo","DO 806 · Mar Azul Demo","DO 807 · Puerto Norte Demo","DO 808 · Puerto Norte Demo","DO 809 · Costa Clara Demo"],"origen":["Callao","Valparaíso","Veracruz"],"destino":["Bogotá","Cali","Medellín"],"oc":["721","722","723","724","725","726","727","728","729"]},"documents":[{"filters":{"warehouse_id":"801","import_id":"801","ref":"DO 801 · Mar Azul Demo","origen":"Valparaíso","destino":"Bogotá","year":"2025","month":"07","state":"Cumplido"},"samples":1,"amounts":["37430000","606291140000","161980000","9921000000","17715530000","19853000000"]},{"filters":{"warehouse_id":"801","import_id":"802","ref":"DO 802 · Mar Azul Demo","origen":"Valparaíso","destino":"Bogotá","year":"2025","month":"08","state":"Cumplido"},"samples":1,"amounts":["37960000","782754180000","206205000","12521000000","20809530000","22453000000"]},{"filters":{"warehouse_id":"805","import_id":"803","ref":"DO 803 · Puerto Norte Demo","origen":"Veracruz","destino":"Cali","year":"2025","month":"08","state":"Cerrado"},"samples":1,"amounts":["38490000","772782975000","200775000","15121000000","23903530000","25053000000"]},{"filters":{"warehouse_id":"805","import_id":"804","ref":"DO 804 · Puerto Norte Demo","origen":"Veracruz","destino":"Cali","year":"2025","month":"09","state":"Cumplido"},"samples":1,"amounts":["39020000","745750240000","191120000","17721000000","26997530000","27653000000"]},{"filters":{"warehouse_id":"801","import_id":"805","ref":"DO 805 · Mar Azul Demo","origen":"Valparaíso","destino":"Bogotá","year":"2026","month":"07","state":"Cumplido"},"samples":1,"amounts":["39550000","677451950000","171290000","20321000000","30091530000","30253000000"]},{"filters":{"warehouse_id":"801","import_id":"806","ref":"DO 806 · Mar Azul Demo","origen":"Valparaíso","destino":"Bogotá","year":"2026","month":"08","state":"Cumplido"},"samples":1,"amounts":["40080000","782221320000","195165000","22921000000","33185530000","32853000000"]},{"filters":{"warehouse_id":"805","import_id":"807","ref":"DO 807 · Puerto Norte Demo","origen":"Veracruz","destino":"Cali","year":"2026","month":"08","state":"Cumplido"},"samples":1,"amounts":["40610000","685415580000","168780000","25521000000","36279530000","35453000000"]},{"filters":{"warehouse_id":"805","import_id":"808","ref":"DO 808 · Puerto Norte Demo","origen":"Veracruz","destino":"Cali","year":"2026","month":"09","state":"En elaboración"},"samples":1,"amounts":["41140000","645527740000","156910000","28121000000","39373530000","38053000000"]},{"filters":{"warehouse_id":"803","import_id":"809","ref":"DO 809 · Costa Clara Demo","origen":"Callao","destino":"Medellín","year":"2026","month":"09","state":"Cumplido"},"samples":1,"amounts":["41670000","720870165000","172995000","30721000000","42467530000","40653000000"]}]};
function attachCalendar() {
(() => {
  "use strict";

  const form = document.getElementById("dimFilters");
  const filters = [...form.querySelectorAll(".dim-calendar-filter")];
  const inputs = [...form.querySelectorAll(".dim-calendar-options input")];
  const coverage = JSON.parse(form.dataset.calendarCoverage);
  if (form.hasAttribute("data-historical-snapshot")) {
    const avatar = document.getElementById("companyAvatar");
    avatar.textContent = "DIM";
    avatar.setAttribute("aria-label", "Compras2");
  }

  function refreshOptions() {
    const picked = new Map();
    for (const input of inputs) {
      if (!input.checked) continue;
      if (!picked.has(input.name)) picked.set(input.name, new Set());
      picked.get(input.name).add(input.value);
    }
    const groups = [...picked];
    for (const input of inputs) {
      input.disabled = !input.checked && !coverage.some((period) =>
        period[input.name] === input.value && groups.every(([field, values]) =>
          field === input.name || values.has(period[field])));
    }
  }

  for (const filter of filters) {
    const summary = filter.querySelector("summary");
    const caption = summary.querySelector("span");

    filter.addEventListener("change", () => {
      const checked = filter.querySelectorAll("input:checked");
      if (checked.length === 0) caption.textContent = filter.dataset.empty;
      else if (checked.length === 1) caption.textContent = checked[0].labels[0].textContent;
      else caption.textContent = `${checked.length} seleccionados`;
      refreshOptions();
    });
    filter.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && filter.open) {
        event.preventDefault();
        filter.open = false;
        summary.focus();
      }
    });
  }

  document.addEventListener("click", (event) => {
    for (const filter of filters) {
      if (filter.open && !filter.contains(event.target)) filter.open = false;
    }
  });

  form.addEventListener("change", (event) => {
    if (event.target.name !== "oc") return;
    event.stopPropagation();
    form.requestSubmit();
  }, true);
  refreshOptions();
})();

}
"use strict";

const byId = (id) => document.getElementById(id);
const loadedUrl = new URL(performance.getEntriesByType("navigation")[0]?.name || location.href);

const calendarGroups = new Set(["year", "month", "state"]);

function selectionFrom(entries) {
  const selection = Object.create(null);
  for (const [field, value] of entries) {
    if (!Object.hasOwn(report.choices, field)) return null;
    if (!value) continue;
    if (!report.choices[field].includes(value)) return null;
    const values = selection[field] ??= new Set();
    if (values.has(value) || (!calendarGroups.has(field) && values.size)) return null;
    values.add(value);
  }
  return selection;
}

function initialSelection() {
  return selectionFrom(loadedUrl.searchParams);
}

function accepts(selection, field, value) {
  return !selection[field] || selection[field].has(value);
}

function selectedDocuments(selection) {
  return new Set(report.documents.flatMap(({ filters }, index) =>
    report.scopeFields.every(field => accepts(selection, field, filters[field])) ? [index] : []));
}

function totalAmounts(documents) {
  const totals = Array(6).fill(null);
  let rateCount = 0n;
  for (const index of documents) {
    const { amounts, samples } = report.documents[index];
    rateCount += BigInt(samples);
    for (const [column, amount] of amounts.entries()) {
      if (amount !== null) totals[column] = (totals[column] ?? 0n) + BigInt(amount);
    }
  }
  if (rateCount) {
    const divisor = rateCount * 100n;
    totals[0] = (totals[0] + divisor / 2n) / divisor * 100n;
  }
  return totals;
}

function localNumber(amount) {
  if (amount === null) return "Sin dato";
  const absolute = amount < 0n ? -amount : amount;
  const whole = String(absolute / 10000n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = String(absolute % 10000n).padStart(4, "0").replace(/0+$/, "").padEnd(2, "0");
  return (amount < 0n ? "-" : "") + whole + "," + fraction;
}

const PAGE_SIZE = 50;
const LOGISTICS_ORDER = [0, 1, 4, 5, 6, 2, 3];

function historyParams(selection) {
  const params = new URLSearchParams();
  for (const [field, values] of Object.entries(selection)) {
    for (const value of values) params.append(field, value);
  }
  return params;
}

function snapshotView(selection) {
  const visibleDocs = selectedDocuments(selection);
  const matrixDocs = new Set([...visibleDocs].filter(index =>
    accepts(selection, "state", report.documents[index].filters.state)));
  const panels = Object.fromEntries(Object.entries(report.panels).map(([name, panel]) => [
    name, panel.rows.filter(([index, order]) => name === "main" ?
      matrixDocs.has(index) && accepts(selection, "oc", order) : visibleDocs.has(index)),
  ]));
  const logistics = Array(7).fill(null);
  for (const [, , fields] of panels.main) {
    for (const [index, value] of fields.entries()) {
      if (value && (!logistics[index] || value < logistics[index])) logistics[index] = value;
    }
  }
  const periods = new Set([...matrixDocs].map(index => report.documents[index].filters)
    .filter(doc => doc.year !== "~").map(doc => doc.year + "-" + doc.month));
  let periodLabel = "Sin datos para esta selección";
  if (periods.size === 1) {
    const period = [...periods][0];
    periodLabel = report.months[period.slice(5)] + " de " + period.slice(0, 4);
  } else if (periods.size) {
    periodLabel = periods.size + " meses con fecha de proveedor";
  } else if (matrixDocs.size) {
    periodLabel = "Sin fecha de proveedor";
  }
  return {
    summary: {
      amounts: totalAmounts(visibleDocs).map(localNumber),
      logistics: logistics.map((value, index) => !value ? "Sin dato" :
        index >= 4 ? value.split("-").reverse().join("/") : value),
      periodLabel,
      matrixDocuments: new Set(panels.main.map(([index]) => index)).size,
      totals: Object.fromEntries(Object.entries(panels).map(([name, rows]) => [name, rows.length])),
    },
    page(name, page) {
      const start = (page - 1) * PAGE_SIZE;
      return {
        panel: name,
        page,
        pageSize: PAGE_SIZE,
        total: panels[name].length,
        rows: panels[name].slice(start, start + PAGE_SIZE).map(row => row[3]),
      };
    },
  };
}

const readHistory = snapshotView;

function prepare(initial) {
  const template = document.createElement("template");
  template.innerHTML = report.markup;
  const main = template.content.querySelector("main");
  const form = main.querySelector("form");
  const selects = Object.fromEntries([...form.querySelectorAll("select[name]")].map(node => [node.name, node]));
  const refs = [...selects.ref.options];
  const dims = [...selects.import_id.options];
  const inputs = [...form.querySelectorAll(".dim-calendar-options input")];
  const amounts = [...main.querySelectorAll(".dim-report-summary dd")];
  const logistics = [...main.querySelectorAll(".paridad-logistica dd")];
  const heading = main.querySelector(".heading-row .subtitle");
  const documents = report.documents.map(doc => doc.filters);
  const applyButton = form.querySelector("button[type=submit]");
  const feedback = document.createElement("p");
  feedback.className = "paridad-pendiente";
  feedback.setAttribute("role", "status");
  feedback.hidden = true;
  form.after(feedback);
  let applied = {};
  let controller;
  let reading;
  let summary;

  function message(text) {
    feedback.textContent = text;
    feedback.hidden = !text;
  }

  function restrict(select, options, allowed, keepSelected) {
    const value = select.value;
    select.replaceChildren(...options.filter(option => !option.value || allowed.has(option.value) ||
      (keepSelected && option.value === value)));
    select.value = allowed.has(value) || keepSelected ? value : "";
  }

  function cascade(keepSelected) {
    const available = documents.filter(doc =>
      [...calendarGroups].every(field => accepts(applied, field, doc[field])) &&
      (!selects.warehouse_id.value || doc.warehouse_id === selects.warehouse_id.value));
    restrict(selects.ref, refs, new Set(available.map(doc => doc.ref)), keepSelected);
    const matching = available.filter(doc => !selects.ref.value || doc.ref === selects.ref.value);
    restrict(selects.import_id, dims, new Set(matching.map(doc => doc.import_id)), keepSelected);
  }

  function syncForm(selection) {
    selects.ref.replaceChildren(...refs);
    selects.import_id.replaceChildren(...dims);
    for (const [field, select] of Object.entries(selects)) {
      select.value = selection[field] ? [...selection[field]][0] : "";
    }
    for (const input of inputs) input.checked = selection[input.name]?.has(input.value) ?? false;
    cascade(true);
    for (const group of form.querySelectorAll(".dim-calendar-options")) {
      group.querySelector("input")?.dispatchEvent(new Event("change", {bubbles:true}));
    }
  }

  function makePanel(name, {id}) {
    const element = main.querySelector("#" + id);
    const title = element.querySelector("h2").textContent;
    const region = element.querySelector(".dim-table-wrap");
    const table = region.querySelector("table");
    const numeric = [...table.tHead.rows[0].cells].map(cell => cell.classList.contains("numeric"));
    const body = table.tBodies[0];
    const pager = document.createElement("div");
    pager.className = "pagination dim-pagination";
    pager.innerHTML = '<span role="status"></span><div class="dim-page-buttons"></div>';
    const caption = pager.firstElementChild;
    const buttons = pager.lastElementChild;
    const addButton = (label, context) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn ghost";
      button.textContent = label;
      button.setAttribute("aria-label", context);
      buttons.append(button);
      return button;
    };
    const back = addButton("Anterior", "Página anterior de " + title);
    const next = addButton("Siguiente", "Página siguiente de " + title);
    const retry = addButton("Reintentar", "Reintentar " + title);
    retry.hidden = true;
    const panel = {
      name, element, region, body, numeric, pager, caption, back, next, retry,
      note: element.querySelector(".dim-panel-head p"),
      open: name === "main" || name === "provider",
      page: 0, total: 0, request: 0,
    };
    region.after(pager);
    back.addEventListener("click", () => loadPage(panel, panel.page - 1));
    next.addEventListener("click", () => loadPage(panel, panel.page + 1));
    retry.addEventListener("click", () => loadPage(panel, panel.retryPage));
    if (!panel.open) {
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "btn ghost dim-detail-toggle";
      region.id = id + "-tabla";
      trigger.setAttribute("aria-controls", region.id);
      const setOpen = () => {
        trigger.textContent = panel.open ? "Ocultar detalle" : "Ver detalle";
        trigger.setAttribute("aria-expanded", String(panel.open));
        trigger.setAttribute("aria-label", trigger.textContent + " de " + title);
        region.hidden = pager.hidden = !panel.open;
      };
      setOpen();
      element.querySelector(".dim-panel-head").append(trigger);
      trigger.addEventListener("click", () => {
        panel.open = !panel.open;
        setOpen();
        if (panel.open && summary && !panel.page) void loadPage(panel, 1);
      });
    }
    return panel;
  }

  const panels = Object.entries(report.panels).map(([name, spec]) => makePanel(name, spec));

  function drawRows(panel, rows) {
    const fragment = document.createDocumentFragment();
    for (const fields of rows) {
      const row = document.createElement("tr");
      fields.forEach((value, index) => {
        const cell = row.insertCell();
        cell.textContent = value;
        if (panel.numeric[index]) cell.className = "numeric";
      });
      fragment.append(row);
    }
    if (!rows.length) {
      const row = document.createElement("tr");
      const cell = row.insertCell();
      cell.colSpan = panel.numeric.length;
      cell.textContent = "Sin datos para esta selección.";
      fragment.append(row);
    }
    panel.body.replaceChildren(fragment);
    panel.region.scrollTop = 0;
  }

  function pageButtons(panel) {
    const more = panel.page * PAGE_SIZE < panel.total;
    panel.back.disabled = panel.page <= 1;
    panel.next.disabled = !panel.page || !more;
  }

  async function loadPage(panel, page) {
    if (!summary) return;
    const current = controller;
    const request = ++panel.request;
    panel.retryPage = page;
    panel.back.disabled = panel.next.disabled = true;
    panel.retry.hidden = true;
    panel.region.setAttribute("aria-busy", "true");
    panel.caption.textContent = "Cargando filas…";
    try {
      const result = await reading.page(panel.name, page);
      if (current !== controller || request !== panel.request) return;
      const start = (page - 1) * PAGE_SIZE;
      const expected = Math.min(PAGE_SIZE, Math.max(result.total - start, 0));
      if (result.panel !== panel.name || result.page !== page || result.pageSize !== PAGE_SIZE ||
          result.total !== panel.total || result.rows.length !== expected ||
          result.rows.some(row => row.length !== panel.numeric.length)) {
        throw new Error("La página no corresponde a la selección.");
      }
      drawRows(panel, result.rows);
      panel.page = page;
      panel.element.dataset.page = String(page);
      panel.caption.textContent = result.total ?
        "Filas " + (start + 1) + " a " + (start + result.rows.length) + " de " + result.total : "0 filas";
    } catch (error) {
      if (current !== controller || request !== panel.request) return;
      panel.caption.textContent = "No se pudo cargar la página.";
      panel.retry.hidden = false;
    } finally {
      if (current === controller && request === panel.request) {
        panel.region.setAttribute("aria-busy", "false");
        pageButtons(panel);
      }
    }
  }

  async function applySelection(next, invalid = false) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    summary = null;
    for (const panel of panels) panel.back.disabled = panel.next.disabled = true;
    applyButton.disabled = true;
    main.setAttribute("aria-busy", "true");
    message("");
    try {
      const candidate = readHistory(next, current.signal);
      const result = await candidate.summary;
      if (current !== controller) return;
      reading = candidate;
      summary = result;
      applied = next;
      syncForm(next);
      const params = historyParams(applied);
      history.replaceState(null, "", location.pathname + (params.size ? "?" + params.toString() : ""));
      amounts.forEach((node, index) => { node.textContent = result.amounts[index]; });
      logistics.forEach((node, index) => { node.textContent = result.logistics[LOGISTICS_ORDER[index]]; });
      heading.textContent = "Compañía 1 · " + result.periodLabel + " · Datos de demostración";
      const pending = [];
      for (const panel of panels) {
        panel.page = 0;
        panel.total = result.totals[panel.name];
        delete panel.element.dataset.page;
        panel.body.replaceChildren();
        panel.note.textContent = panel.name === "main" ?
          panel.total + (panel.total === 1 ? " fila · " : " filas · ") + result.matrixDocuments + " DIM" :
          panel.total + (panel.name === "provider" ? " filas de proveedor" : " partidas agrupadas");
        if (panel.open) pending.push(loadPage(panel, 1));
      }
      if (invalid) message("La selección solicitada no está en la lectura histórica. Se muestra la cobertura disponible.");
      await Promise.all(pending);
    } catch (error) {
      if (current === controller) message("No se pudieron aplicar los filtros. Vuelve a intentar con Aplicar filtros.");
    } finally {
      if (current === controller) {
        applyButton.disabled = false;
        main.setAttribute("aria-busy", "false");
      }
    }
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const next = selectionFrom(new FormData(form));
    if (next !== null) void applySelection(next);
  });
  form.querySelector('a[href="/pacific-web-demo/compras/dim/"]').addEventListener("click", event => {
    event.preventDefault();
    void applySelection({});
  });
  selects.warehouse_id.addEventListener("change", () => cascade(false));
  selects.ref.addEventListener("change", () => cascade(false));
  return {main, start: () => applySelection(initial ?? {}, initial === null)};
}


function mountCatalog(main) {
  const active = report.catalogue.indexOf("Documento de Importación DIM");
  byId("compras2Catalog")?.remove();
  window.pacificSalesViewCatalog.create({
    trigger: main.querySelector("#dimCatalog"),
    moduleName: "Compras e Importaciones", pickerId: "compras2Catalog", searchId: "compras2CatalogSearch",
    shortNames: ["Todos", "Compras2"], reports: [{ name: "Compras2", views: report.catalogue.map((label, index) =>
      [label, index === active || Object.hasOwn({"Comparativo DIM": "/pacific-web-demo/compras/comparativo-dim/", "Resumen Costos Concepto": "/pacific-web-demo/compras/resumen-costos-concepto/", "Resumen Costos Concepto 2": "/pacific-web-demo/compras/resumen-costos-concepto-2/", "Comparativa Costos Impo": "/pacific-web-demo/compras/comparativa-costos-impo/"}, label) ? "dwh" : "pending"]) }],
    activeReport: () => 0, current: (_report, index) => index === active, onSelect: (_report, index) => {
      const path = {"Comparativo DIM": "/pacific-web-demo/compras/comparativo-dim/", "Resumen Costos Concepto": "/pacific-web-demo/compras/resumen-costos-concepto/", "Resumen Costos Concepto 2": "/pacific-web-demo/compras/resumen-costos-concepto-2/", "Comparativa Costos Impo": "/pacific-web-demo/compras/comparativa-costos-impo/"}[report.catalogue[index]];
      if (path) location.assign(path);
    },
    describe: (_report, index) => ({ shape: "table", legend: "Compras2",
      description: index === active ? "Importaciones y costos por DIM." : "" }),
  });
}

function mountIcons() {
  for (const slot of document.querySelectorAll("#sidebar .nav-btn > [data-icon]:empty")) {
    const paths = report.icons[slot.dataset.icon];
    if (paths) slot.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + paths + "</svg>";
  }
  document.querySelector('#sidebar a.nav-btn[aria-current="page"]')?.setAttribute("href", "/pacific-web-demo/compras/dim/");
}

function activate() {
  const original = byId("mainContent");
  const { main, start } = prepare(initialSelection());
  original.replaceWith(main);
  mountCatalog(main);
  attachCalendar();
  mountIcons();
  const source = byId("dimSourceDialog");
  let trigger;
  for (const button of document.querySelectorAll("[data-review]")) {
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", source.id);
    button.addEventListener("click", () => { trigger = button; source.showModal(); });
  }
  byId("dimCloseSource").addEventListener("click", () => source.close());
  source.addEventListener("close", () => trigger?.focus());

  const sidebar = byId("sidebar");
  const menu = byId("menuBtn");
  const backdrop = byId("mobileBackdrop");
  const mobile = matchMedia("(max-width: 650px)");
  menu.querySelector("[data-icon]")?.classList.add("dim-menu-bars");
  function setMenu(open, focus = true) {
    sidebar.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    sidebar.inert = mobile.matches && !open;
    byId("appMain").inert = open;
    document.body.style.overflow = open ? "hidden" : "";
    if (focus) (open ? sidebar.querySelector(".nav-btn") : menu).focus();
  }
  menu.addEventListener("click", () => setMenu(true));
  backdrop.addEventListener("click", () => setMenu(false));
  mobile.addEventListener("change", () => setMenu(false, false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") setMenu(false);
  });
  setMenu(false, false);
  void start();
}
activate();
})();
