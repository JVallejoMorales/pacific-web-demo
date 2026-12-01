(() => {
const model = {"months":["January","February","March","April","May","June","July","August","September","October","November","December"],"facts":{"docs":{"demo-01":{"key":"demo-01","ref":"DO 801 · Mar Azul Demo","incoterm":"CIF","bodega":"B01","origen":"Valparaíso","destino":"Bogotá","supplier":"Mar Azul Demo","state":"Cumplido","oc":"721","rate":3743.0,"provider_period":"2025-07","stamp":"2025-07-10","year":"2025","month":"07"},"demo-02":{"key":"demo-02","ref":"DO 802 · Mar Azul Demo","incoterm":"FOB","bodega":"B01","origen":"Valparaíso","destino":"Bogotá","supplier":"Mar Azul Demo","state":"Cumplido","oc":"722","rate":3796.0,"provider_period":"2025-08","stamp":"2025-08-12","year":"2025","month":"08"},"demo-03":{"key":"demo-03","ref":"DO 803 · Puerto Norte Demo","incoterm":"CIF","bodega":"B05","origen":"Veracruz","destino":"Cali","supplier":"Puerto Norte Demo","state":"Cerrado","oc":"723","rate":3849.0,"provider_period":"2025-08","stamp":"2025-08-22","year":"2025","month":"08"},"demo-04":{"key":"demo-04","ref":"DO 804 · Puerto Norte Demo","incoterm":"FOB","bodega":"B05","origen":"Veracruz","destino":"Cali","supplier":"Puerto Norte Demo","state":"Cumplido","oc":"724","rate":3902.0,"provider_period":"2025-09","stamp":"2025-09-09","year":"2025","month":"09"},"demo-05":{"key":"demo-05","ref":"DO 805 · Mar Azul Demo","incoterm":"CIF","bodega":"B01","origen":"Valparaíso","destino":"Bogotá","supplier":"Mar Azul Demo","state":"Cumplido","oc":"725","rate":3955.0,"provider_period":"2026-07","stamp":"2026-07-14","year":"2026","month":"07"},"demo-06":{"key":"demo-06","ref":"DO 806 · Mar Azul Demo","incoterm":"FOB","bodega":"B01","origen":"Valparaíso","destino":"Bogotá","supplier":"Mar Azul Demo","state":"Cumplido","oc":"726","rate":4008.0,"provider_period":"2026-08","stamp":"2026-08-13","year":"2026","month":"08"},"demo-07":{"key":"demo-07","ref":"DO 807 · Puerto Norte Demo","incoterm":"CIF","bodega":"B05","origen":"Veracruz","destino":"Cali","supplier":"Puerto Norte Demo","state":"Cumplido","oc":"727","rate":4061.0,"provider_period":"2026-08","stamp":"2026-08-20","year":"2026","month":"08"},"demo-08":{"key":"demo-08","ref":"DO 808 · Puerto Norte Demo","incoterm":"FOB","bodega":"B05","origen":"Veracruz","destino":"Cali","supplier":"Puerto Norte Demo","state":"En elaboración","oc":"728","rate":4114.0,"provider_period":"2026-09","stamp":"2026-09-16","year":"2026","month":"09"},"demo-09":{"key":"demo-09","ref":"DO 809 · Costa Clara Demo","incoterm":"CIF","bodega":"B03","origen":"Callao","destino":"Medellín","supplier":"Costa Clara Demo","state":"Cumplido","oc":"729","rate":4167.0,"provider_period":"2026-09","stamp":"2026-09-23","year":"2026","month":"09"}},"main":[{"key":"demo-01","item":"900103","oc":"721","state":"Cumplido","producto":"Lomos de atún","catalog":"Conservas de atún","precio":13.25,"facturada":56.0,"factor":1.0,"x_factor":56.0,"costo_unit_cop":52894.75,"costo_unit_cif_umi":14.1316},{"key":"demo-01","item":"900104","oc":"721","state":"Cumplido","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":22.25,"facturada":63.0,"factor":4.0,"x_factor":252.0,"costo_unit_cop":87001.75,"costo_unit_cif_umi":5.811},{"key":"demo-01","item":"900105","oc":"721","state":"Cumplido","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":8.25,"facturada":70.0,"factor":1.0,"x_factor":70.0,"costo_unit_cop":35019.75,"costo_unit_cif_umi":9.3561},{"key":"demo-01","item":"900106","oc":"721","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":37.25,"facturada":77.0,"factor":4.0,"x_factor":308.0,"costo_unit_cop":143986.75,"costo_unit_cif_umi":9.6171},{"key":"demo-01","item":"900107","oc":"721","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":16.25,"facturada":84.0,"factor":5.0,"x_factor":420.0,"costo_unit_cop":65803.75,"costo_unit_cif_umi":3.5161},{"key":"demo-01","item":"900108","oc":"721","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":14.25,"facturada":91.0,"factor":1.0,"x_factor":91.0,"costo_unit_cop":58737.75,"costo_unit_cif_umi":15.6927},{"key":"demo-01","item":"900109","oc":"721","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":21.25,"facturada":98.0,"factor":4.0,"x_factor":392.0,"costo_unit_cop":85358.75,"costo_unit_cif_umi":5.7012},{"key":"demo-01","item":"900110","oc":"721","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":34.25,"facturada":105.0,"factor":5.0,"x_factor":525.0,"costo_unit_cop":134437.75,"costo_unit_cif_umi":7.1834},{"key":"demo-01","item":"900111","oc":"721","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":20.25,"facturada":112.0,"factor":3.0,"x_factor":336.0,"costo_unit_cop":82455.75,"costo_unit_cif_umi":7.3431},{"key":"demo-02","item":"900106","oc":"722","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":37.5,"facturada":67.0,"factor":4.0,"x_factor":268.0,"costo_unit_cop":145650.0,"costo_unit_cif_umi":9.5923},{"key":"demo-02","item":"900107","oc":"722","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":16.5,"facturada":74.0,"factor":5.0,"x_factor":370.0,"costo_unit_cop":66354.0,"costo_unit_cif_umi":3.496},{"key":"demo-02","item":"900108","oc":"722","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":14.5,"facturada":81.0,"factor":1.0,"x_factor":81.0,"costo_unit_cop":59182.0,"costo_unit_cif_umi":15.5906},{"key":"demo-02","item":"900109","oc":"722","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":21.5,"facturada":88.0,"factor":4.0,"x_factor":352.0,"costo_unit_cop":86174.0,"costo_unit_cif_umi":5.6753},{"key":"demo-02","item":"900110","oc":"722","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":34.5,"facturada":95.0,"factor":5.0,"x_factor":475.0,"costo_unit_cop":135942.0,"costo_unit_cif_umi":7.1624},{"key":"demo-02","item":"900111","oc":"722","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":20.5,"facturada":102.0,"factor":3.0,"x_factor":306.0,"costo_unit_cop":83218.0,"costo_unit_cif_umi":7.3075},{"key":"demo-02","item":"900100","oc":"722","state":"Cumplido","producto":"Filete de merluza","catalog":"Merluza congelada","precio":18.5,"facturada":109.0,"factor":4.0,"x_factor":436.0,"costo_unit_cop":76046.0,"costo_unit_cif_umi":5.0083},{"key":"demo-02","item":"900101","oc":"722","state":"Cumplido","producto":"Camarón pelado","catalog":"Camarón congelado","precio":29.5,"facturada":116.0,"factor":6.0,"x_factor":696.0,"costo_unit_cop":118222.0,"costo_unit_cif_umi":5.1906},{"key":"demo-02","item":"900102","oc":"722","state":"Cumplido","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":24.5,"facturada":123.0,"factor":5.0,"x_factor":615.0,"costo_unit_cop":99662.0,"costo_unit_cif_umi":5.2509},{"key":"demo-03","item":"900109","oc":"723","state":"Cerrado","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":21.75,"facturada":78.0,"factor":4.0,"x_factor":312.0,"costo_unit_cop":87015.75,"costo_unit_cif_umi":5.6518},{"key":"demo-03","item":"900110","oc":"723","state":"Cerrado","producto":"Camarón cocido","catalog":"Camarón congelado","precio":34.75,"facturada":85.0,"factor":5.0,"x_factor":425.0,"costo_unit_cop":137472.75,"costo_unit_cif_umi":7.1433},{"key":"demo-03","item":"900111","oc":"723","state":"Cerrado","producto":"Calamar laminado","catalog":"Calamar congelado","precio":20.75,"facturada":92.0,"factor":3.0,"x_factor":276.0,"costo_unit_cop":84006.75,"costo_unit_cif_umi":7.2752},{"key":"demo-03","item":"900100","oc":"723","state":"Cerrado","producto":"Filete de merluza","catalog":"Merluza congelada","precio":18.75,"facturada":99.0,"factor":4.0,"x_factor":396.0,"costo_unit_cop":76728.75,"costo_unit_cif_umi":4.9837},{"key":"demo-03","item":"900101","oc":"723","state":"Cerrado","producto":"Camarón pelado","catalog":"Camarón congelado","precio":29.75,"facturada":106.0,"factor":6.0,"x_factor":636.0,"costo_unit_cop":119487.75,"costo_unit_cif_umi":5.174},{"key":"demo-03","item":"900102","oc":"723","state":"Cerrado","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":24.75,"facturada":113.0,"factor":5.0,"x_factor":565.0,"costo_unit_cop":100662.75,"costo_unit_cif_umi":5.2306},{"key":"demo-03","item":"900103","oc":"723","state":"Cerrado","producto":"Lomos de atún","catalog":"Conservas de atún","precio":13.75,"facturada":120.0,"factor":1.0,"x_factor":120.0,"costo_unit_cop":58743.75,"costo_unit_cif_umi":15.2621},{"key":"demo-03","item":"900104","oc":"723","state":"Cerrado","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":22.75,"facturada":127.0,"factor":4.0,"x_factor":508.0,"costo_unit_cop":93804.75,"costo_unit_cif_umi":6.0928},{"key":"demo-03","item":"900105","oc":"723","state":"Cerrado","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":8.75,"facturada":134.0,"factor":1.0,"x_factor":134.0,"costo_unit_cop":40338.75,"costo_unit_cif_umi":10.4803},{"key":"demo-04","item":"900100","oc":"724","state":"Cumplido","producto":"Filete de merluza","catalog":"Merluza congelada","precio":19.0,"facturada":89.0,"factor":4.0,"x_factor":356.0,"costo_unit_cop":77438.0,"costo_unit_cif_umi":4.9614},{"key":"demo-04","item":"900101","oc":"724","state":"Cumplido","producto":"Camarón pelado","catalog":"Camarón congelado","precio":30.0,"facturada":96.0,"factor":6.0,"x_factor":576.0,"costo_unit_cop":120780.0,"costo_unit_cif_umi":5.1589},{"key":"demo-04","item":"900102","oc":"724","state":"Cumplido","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":25.0,"facturada":103.0,"factor":5.0,"x_factor":515.0,"costo_unit_cop":101690.0,"costo_unit_cif_umi":5.2122},{"key":"demo-04","item":"900103","oc":"724","state":"Cumplido","producto":"Lomos de atún","catalog":"Conservas de atún","precio":14.0,"facturada":110.0,"factor":1.0,"x_factor":110.0,"costo_unit_cop":59188.0,"costo_unit_cif_umi":15.1686},{"key":"demo-04","item":"900104","oc":"724","state":"Cumplido","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":23.0,"facturada":117.0,"factor":4.0,"x_factor":468.0,"costo_unit_cop":94726.0,"costo_unit_cif_umi":6.0691},{"key":"demo-04","item":"900105","oc":"724","state":"Cumplido","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":9.0,"facturada":124.0,"factor":1.0,"x_factor":124.0,"costo_unit_cop":40518.0,"costo_unit_cif_umi":10.3839},{"key":"demo-04","item":"900106","oc":"724","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":38.0,"facturada":131.0,"factor":4.0,"x_factor":524.0,"costo_unit_cop":154096.0,"costo_unit_cif_umi":9.8729},{"key":"demo-04","item":"900107","oc":"724","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":17.0,"facturada":48.0,"factor":5.0,"x_factor":240.0,"costo_unit_cop":72574.0,"costo_unit_cif_umi":3.7198},{"key":"demo-04","item":"900108","oc":"724","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":15.0,"facturada":55.0,"factor":1.0,"x_factor":55.0,"costo_unit_cop":65190.0,"costo_unit_cif_umi":16.7068},{"key":"demo-05","item":"900103","oc":"725","state":"Cumplido","producto":"Lomos de atún","catalog":"Conservas de atún","precio":14.25,"facturada":100.0,"factor":1.0,"x_factor":100.0,"costo_unit_cop":59658.75,"costo_unit_cif_umi":15.0844},{"key":"demo-05","item":"900104","oc":"725","state":"Cumplido","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":23.25,"facturada":107.0,"factor":4.0,"x_factor":428.0,"costo_unit_cop":95673.75,"costo_unit_cif_umi":6.0476},{"key":"demo-05","item":"900105","oc":"725","state":"Cumplido","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":9.25,"facturada":114.0,"factor":1.0,"x_factor":114.0,"costo_unit_cop":40723.75,"costo_unit_cif_umi":10.2968},{"key":"demo-05","item":"900106","oc":"725","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":38.25,"facturada":121.0,"factor":4.0,"x_factor":484.0,"costo_unit_cop":155838.75,"costo_unit_cif_umi":9.8507},{"key":"demo-05","item":"900107","oc":"725","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":17.25,"facturada":128.0,"factor":5.0,"x_factor":640.0,"costo_unit_cop":73203.75,"costo_unit_cif_umi":3.7018},{"key":"demo-05","item":"900108","oc":"725","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":15.25,"facturada":45.0,"factor":1.0,"x_factor":45.0,"costo_unit_cop":65713.75,"costo_unit_cif_umi":16.6154},{"key":"demo-05","item":"900109","oc":"725","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":22.25,"facturada":52.0,"factor":4.0,"x_factor":208.0,"costo_unit_cop":93818.75,"costo_unit_cif_umi":5.9304},{"key":"demo-05","item":"900110","oc":"725","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":35.25,"facturada":59.0,"factor":5.0,"x_factor":295.0,"costo_unit_cop":145653.75,"costo_unit_cif_umi":7.3655},{"key":"demo-05","item":"900111","oc":"725","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":21.25,"facturada":66.0,"factor":3.0,"x_factor":198.0,"costo_unit_cop":90703.75,"costo_unit_cif_umi":7.6446},{"key":"demo-06","item":"900106","oc":"726","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":38.5,"facturada":111.0,"factor":4.0,"x_factor":444.0,"costo_unit_cop":157608.0,"costo_unit_cif_umi":9.8308},{"key":"demo-06","item":"900107","oc":"726","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":17.5,"facturada":118.0,"factor":5.0,"x_factor":590.0,"costo_unit_cop":73860.0,"costo_unit_cif_umi":3.6856},{"key":"demo-06","item":"900108","oc":"726","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":15.5,"facturada":125.0,"factor":1.0,"x_factor":125.0,"costo_unit_cop":66264.0,"costo_unit_cif_umi":16.5329},{"key":"demo-06","item":"900109","oc":"726","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":22.5,"facturada":132.0,"factor":4.0,"x_factor":528.0,"costo_unit_cop":94740.0,"costo_unit_cif_umi":5.9094},{"key":"demo-06","item":"900110","oc":"726","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":35.5,"facturada":49.0,"factor":5.0,"x_factor":245.0,"costo_unit_cop":147264.0,"costo_unit_cif_umi":7.3485},{"key":"demo-06","item":"900111","oc":"726","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":21.5,"facturada":56.0,"factor":3.0,"x_factor":168.0,"costo_unit_cop":91572.0,"costo_unit_cif_umi":7.6158},{"key":"demo-06","item":"900100","oc":"726","state":"Cumplido","producto":"Filete de merluza","catalog":"Merluza congelada","precio":19.5,"facturada":63.0,"factor":4.0,"x_factor":252.0,"costo_unit_cop":83976.0,"costo_unit_cif_umi":5.238},{"key":"demo-06","item":"900101","oc":"726","state":"Cumplido","producto":"Camarón pelado","catalog":"Camarón congelado","precio":30.5,"facturada":70.0,"factor":6.0,"x_factor":420.0,"costo_unit_cop":128484.0,"costo_unit_cif_umi":5.3428},{"key":"demo-06","item":"900102","oc":"726","state":"Cumplido","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":25.5,"facturada":77.0,"factor":5.0,"x_factor":385.0,"costo_unit_cop":108864.0,"costo_unit_cif_umi":5.4323},{"key":"demo-07","item":"900109","oc":"727","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":22.75,"facturada":122.0,"factor":4.0,"x_factor":488.0,"costo_unit_cop":95687.75,"costo_unit_cif_umi":5.8907},{"key":"demo-07","item":"900110","oc":"727","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":35.75,"facturada":129.0,"factor":5.0,"x_factor":645.0,"costo_unit_cop":148900.75,"costo_unit_cif_umi":7.3332},{"key":"demo-07","item":"900111","oc":"727","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":21.75,"facturada":46.0,"factor":3.0,"x_factor":138.0,"costo_unit_cop":92466.75,"costo_unit_cif_umi":7.5898},{"key":"demo-07","item":"900100","oc":"727","state":"Cumplido","producto":"Filete de merluza","catalog":"Merluza congelada","precio":19.75,"facturada":53.0,"factor":4.0,"x_factor":212.0,"costo_unit_cop":84764.75,"costo_unit_cif_umi":5.2182},{"key":"demo-07","item":"900101","oc":"727","state":"Cumplido","producto":"Camarón pelado","catalog":"Camarón congelado","precio":30.75,"facturada":60.0,"factor":6.0,"x_factor":360.0,"costo_unit_cop":129855.75,"costo_unit_cif_umi":5.3294},{"key":"demo-07","item":"900102","oc":"727","state":"Cumplido","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":25.75,"facturada":67.0,"factor":5.0,"x_factor":335.0,"costo_unit_cop":109970.75,"costo_unit_cif_umi":5.4159},{"key":"demo-07","item":"900103","oc":"727","state":"Cumplido","producto":"Lomos de atún","catalog":"Conservas de atún","precio":14.75,"facturada":74.0,"factor":1.0,"x_factor":74.0,"costo_unit_cop":65719.75,"costo_unit_cif_umi":16.1831},{"key":"demo-07","item":"900104","oc":"727","state":"Cumplido","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":23.75,"facturada":81.0,"factor":4.0,"x_factor":324.0,"costo_unit_cop":102688.75,"costo_unit_cif_umi":6.3216},{"key":"demo-07","item":"900105","oc":"727","state":"Cumplido","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":9.75,"facturada":88.0,"factor":1.0,"x_factor":88.0,"costo_unit_cop":46254.75,"costo_unit_cif_umi":11.39},{"key":"demo-08","item":"900100","oc":"728","state":"En elaboración","producto":"Filete de merluza","catalog":"Merluza congelada","precio":20.0,"facturada":133.0,"factor":4.0,"x_factor":532.0,"costo_unit_cop":85580.0,"costo_unit_cif_umi":5.2005},{"key":"demo-08","item":"900101","oc":"728","state":"En elaboración","producto":"Camarón pelado","catalog":"Camarón congelado","precio":31.0,"facturada":50.0,"factor":6.0,"x_factor":300.0,"costo_unit_cop":131254.0,"costo_unit_cif_umi":5.3174},{"key":"demo-08","item":"900102","oc":"728","state":"En elaboración","producto":"Calamar en anillos","catalog":"Calamar congelado","precio":26.0,"facturada":57.0,"factor":5.0,"x_factor":285.0,"costo_unit_cop":111104.0,"costo_unit_cif_umi":5.4013},{"key":"demo-08","item":"900103","oc":"728","state":"En elaboración","producto":"Lomos de atún","catalog":"Conservas de atún","precio":15.0,"facturada":64.0,"factor":1.0,"x_factor":64.0,"costo_unit_cop":66270.0,"costo_unit_cif_umi":16.1084},{"key":"demo-08","item":"900104","oc":"728","state":"En elaboración","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":24.0,"facturada":71.0,"factor":4.0,"x_factor":284.0,"costo_unit_cop":103716.0,"costo_unit_cif_umi":6.3026},{"key":"demo-08","item":"900105","oc":"728","state":"En elaboración","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":10.0,"facturada":78.0,"factor":1.0,"x_factor":78.0,"costo_unit_cop":46540.0,"costo_unit_cif_umi":11.3126},{"key":"demo-08","item":"900106","oc":"728","state":"En elaboración","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":39.0,"facturada":85.0,"factor":4.0,"x_factor":340.0,"costo_unit_cop":166266.0,"costo_unit_cif_umi":10.1037},{"key":"demo-08","item":"900107","oc":"728","state":"En elaboración","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":18.0,"facturada":92.0,"factor":5.0,"x_factor":460.0,"costo_unit_cop":80292.0,"costo_unit_cif_umi":3.9034},{"key":"demo-08","item":"900108","oc":"728","state":"En elaboración","producto":"Atún en agua","catalog":"Conservas de atún","precio":16.0,"facturada":99.0,"factor":1.0,"x_factor":99.0,"costo_unit_cop":72484.0,"costo_unit_cif_umi":17.6189},{"key":"demo-09","item":"900103","oc":"729","state":"Cumplido","producto":"Lomos de atún","catalog":"Conservas de atún","precio":15.25,"facturada":54.0,"factor":1.0,"x_factor":54.0,"costo_unit_cop":66846.75,"costo_unit_cif_umi":16.0419},{"key":"demo-09","item":"900104","oc":"729","state":"Cumplido","producto":"Mezcla marinera","catalog":"Mariscos congelados","precio":24.25,"facturada":61.0,"factor":4.0,"x_factor":244.0,"costo_unit_cop":104769.75,"costo_unit_cif_umi":6.2857},{"key":"demo-09","item":"900105","oc":"729","state":"Cumplido","producto":"Sardina en aceite","catalog":"Conservas de sardina","precio":10.25,"facturada":68.0,"factor":1.0,"x_factor":68.0,"costo_unit_cop":46851.75,"costo_unit_cif_umi":11.2435},{"key":"demo-09","item":"900106","oc":"729","state":"Cumplido","producto":"Pulpo en trozos","catalog":"Pulpo congelado","precio":39.25,"facturada":75.0,"factor":4.0,"x_factor":300.0,"costo_unit_cop":168114.75,"costo_unit_cif_umi":10.0861},{"key":"demo-09","item":"900107","oc":"729","state":"Cumplido","producto":"Filete de tilapia","catalog":"Tilapia congelada","precio":18.25,"facturada":82.0,"factor":5.0,"x_factor":410.0,"costo_unit_cop":81027.75,"costo_unit_cif_umi":3.889},{"key":"demo-09","item":"900108","oc":"729","state":"Cumplido","producto":"Atún en agua","catalog":"Conservas de atún","precio":16.25,"facturada":89.0,"factor":1.0,"x_factor":89.0,"costo_unit_cop":73113.75,"costo_unit_cif_umi":17.5459},{"key":"demo-09","item":"900109","oc":"729","state":"Cumplido","producto":"Bocaditos de pescado","catalog":"Pescado congelado","precio":23.25,"facturada":96.0,"factor":4.0,"x_factor":384.0,"costo_unit_cop":102702.75,"costo_unit_cif_umi":6.1617},{"key":"demo-09","item":"900110","oc":"729","state":"Cumplido","producto":"Camarón cocido","catalog":"Camarón congelado","precio":36.25,"facturada":103.0,"factor":5.0,"x_factor":515.0,"costo_unit_cop":157293.75,"costo_unit_cif_umi":7.5495},{"key":"demo-09","item":"900111","oc":"729","state":"Cumplido","producto":"Calamar laminado","catalog":"Calamar congelado","precio":22.25,"facturada":110.0,"factor":3.0,"x_factor":330.0,"costo_unit_cop":99375.75,"costo_unit_cif_umi":7.9494}],"provider":[{"key":"demo-01","item":"900103","producto":"Lomos de atún","quantity":56.0,"unit":49594.75,"cop":2777306.0,"usd":742.0},{"key":"demo-01","item":"900104","producto":"Mezcla marinera","quantity":63.0,"unit":83281.75,"cop":5246750.25,"usd":1401.75},{"key":"demo-01","item":"900105","producto":"Sardina en aceite","quantity":70.0,"unit":30879.75,"cop":2161582.5,"usd":577.5},{"key":"demo-01","item":"900106","producto":"Pulpo en trozos","quantity":77.0,"unit":139426.75,"cop":10735859.75,"usd":2868.25},{"key":"demo-01","item":"900107","producto":"Filete de tilapia","quantity":84.0,"unit":60823.75,"cop":5109195.0,"usd":1365.0},{"key":"demo-01","item":"900108","producto":"Atún en agua","quantity":91.0,"unit":53337.75,"cop":4853735.25,"usd":1296.75},{"key":"demo-01","item":"900109","producto":"Bocaditos de pescado","quantity":98.0,"unit":79538.75,"cop":7794797.5,"usd":2082.5},{"key":"demo-01","item":"900110","producto":"Camarón cocido","quantity":105.0,"unit":128197.75,"cop":13460763.75,"usd":3596.25},{"key":"demo-01","item":"900111","producto":"Calamar laminado","quantity":112.0,"unit":75795.75,"cop":8489124.0,"usd":2268.0},{"key":"demo-02","item":"900106","producto":"Pulpo en trozos","quantity":67.0,"unit":142350.0,"cop":9537450.0,"usd":2512.5},{"key":"demo-02","item":"900107","producto":"Filete de tilapia","quantity":74.0,"unit":62634.0,"cop":4634916.0,"usd":1221.0},{"key":"demo-02","item":"900108","producto":"Atún en agua","quantity":81.0,"unit":55042.0,"cop":4458402.0,"usd":1174.5},{"key":"demo-02","item":"900109","producto":"Bocaditos de pescado","quantity":88.0,"unit":81614.0,"cop":7182032.0,"usd":1892.0},{"key":"demo-02","item":"900110","producto":"Camarón cocido","quantity":95.0,"unit":130962.0,"cop":12441390.0,"usd":3277.5},{"key":"demo-02","item":"900111","producto":"Calamar laminado","quantity":102.0,"unit":77818.0,"cop":7937436.0,"usd":2091.0},{"key":"demo-02","item":"900100","producto":"Filete de merluza","quantity":109.0,"unit":70226.0,"cop":7654634.0,"usd":2016.5},{"key":"demo-02","item":"900101","producto":"Camarón pelado","quantity":116.0,"unit":111982.0,"cop":12989912.0,"usd":3422.0},{"key":"demo-02","item":"900102","producto":"Calamar en anillos","quantity":123.0,"unit":93002.0,"cop":11439246.0,"usd":3013.5},{"key":"demo-03","item":"900109","producto":"Bocaditos de pescado","quantity":78.0,"unit":83715.75,"cop":6529828.5,"usd":1696.5},{"key":"demo-03","item":"900110","producto":"Camarón cocido","quantity":85.0,"unit":133752.75,"cop":11368983.75,"usd":2953.75},{"key":"demo-03","item":"900111","producto":"Calamar laminado","quantity":92.0,"unit":79866.75,"cop":7347741.0,"usd":1909.0},{"key":"demo-03","item":"900100","producto":"Filete de merluza","quantity":99.0,"unit":72168.75,"cop":7144706.25,"usd":1856.25},{"key":"demo-03","item":"900101","producto":"Camarón pelado","quantity":106.0,"unit":114507.75,"cop":12137821.5,"usd":3153.5},{"key":"demo-03","item":"900102","producto":"Calamar en anillos","quantity":113.0,"unit":95262.75,"cop":10764690.75,"usd":2796.75},{"key":"demo-03","item":"900103","producto":"Lomos de atún","quantity":120.0,"unit":52923.75,"cop":6350850.0,"usd":1650.0},{"key":"demo-03","item":"900104","producto":"Mezcla marinera","quantity":127.0,"unit":87564.75,"cop":11120723.25,"usd":2889.25},{"key":"demo-03","item":"900105","producto":"Sardina en aceite","quantity":134.0,"unit":33678.75,"cop":4512952.5,"usd":1172.5},{"key":"demo-04","item":"900100","producto":"Filete de merluza","quantity":89.0,"unit":74138.0,"cop":6598282.0,"usd":1691.0},{"key":"demo-04","item":"900101","producto":"Camarón pelado","quantity":96.0,"unit":117060.0,"cop":11237760.0,"usd":2880.0},{"key":"demo-04","item":"900102","producto":"Calamar en anillos","quantity":103.0,"unit":97550.0,"cop":10047650.0,"usd":2575.0},{"key":"demo-04","item":"900103","producto":"Lomos de atún","quantity":110.0,"unit":54628.0,"cop":6009080.0,"usd":1540.0},{"key":"demo-04","item":"900104","producto":"Mezcla marinera","quantity":117.0,"unit":89746.0,"cop":10500282.0,"usd":2691.0},{"key":"demo-04","item":"900105","producto":"Sardina en aceite","quantity":124.0,"unit":35118.0,"cop":4354632.0,"usd":1116.0},{"key":"demo-04","item":"900106","producto":"Pulpo en trozos","quantity":131.0,"unit":148276.0,"cop":19424156.0,"usd":4978.0},{"key":"demo-04","item":"900107","producto":"Filete de tilapia","quantity":48.0,"unit":66334.0,"cop":3184032.0,"usd":816.0},{"key":"demo-04","item":"900108","producto":"Atún en agua","quantity":55.0,"unit":58530.0,"cop":3219150.0,"usd":825.0},{"key":"demo-05","item":"900103","producto":"Lomos de atún","quantity":100.0,"unit":56358.75,"cop":5635875.0,"usd":1425.0},{"key":"demo-05","item":"900104","producto":"Mezcla marinera","quantity":107.0,"unit":91953.75,"cop":9839051.25,"usd":2487.75},{"key":"demo-05","item":"900105","producto":"Sardina en aceite","quantity":114.0,"unit":36583.75,"cop":4170547.5,"usd":1054.5},{"key":"demo-05","item":"900106","producto":"Pulpo en trozos","quantity":121.0,"unit":151278.75,"cop":18304728.75,"usd":4628.25},{"key":"demo-05","item":"900107","producto":"Filete de tilapia","quantity":128.0,"unit":68223.75,"cop":8732640.0,"usd":2208.0},{"key":"demo-05","item":"900108","producto":"Atún en agua","quantity":45.0,"unit":60313.75,"cop":2714118.75,"usd":686.25},{"key":"demo-05","item":"900109","producto":"Bocaditos de pescado","quantity":52.0,"unit":87998.75,"cop":4575935.0,"usd":1157.0},{"key":"demo-05","item":"900110","producto":"Camarón cocido","quantity":59.0,"unit":139413.75,"cop":8225411.25,"usd":2079.75},{"key":"demo-05","item":"900111","producto":"Calamar laminado","quantity":66.0,"unit":84043.75,"cop":5546887.5,"usd":1402.5},{"key":"demo-06","item":"900106","producto":"Pulpo en trozos","quantity":111.0,"unit":154308.0,"cop":17128188.0,"usd":4273.5},{"key":"demo-06","item":"900107","producto":"Filete de tilapia","quantity":118.0,"unit":70140.0,"cop":8276520.0,"usd":2065.0},{"key":"demo-06","item":"900108","producto":"Atún en agua","quantity":125.0,"unit":62124.0,"cop":7765500.0,"usd":1937.5},{"key":"demo-06","item":"900109","producto":"Bocaditos de pescado","quantity":132.0,"unit":90180.0,"cop":11903760.0,"usd":2970.0},{"key":"demo-06","item":"900110","producto":"Camarón cocido","quantity":49.0,"unit":142284.0,"cop":6971916.0,"usd":1739.5},{"key":"demo-06","item":"900111","producto":"Calamar laminado","quantity":56.0,"unit":86172.0,"cop":4825632.0,"usd":1204.0},{"key":"demo-06","item":"900100","producto":"Filete de merluza","quantity":63.0,"unit":78156.0,"cop":4923828.0,"usd":1228.5},{"key":"demo-06","item":"900101","producto":"Camarón pelado","quantity":70.0,"unit":122244.0,"cop":8557080.0,"usd":2135.0},{"key":"demo-06","item":"900102","producto":"Calamar en anillos","quantity":77.0,"unit":102204.0,"cop":7869708.0,"usd":1963.5},{"key":"demo-07","item":"900109","producto":"Bocaditos de pescado","quantity":122.0,"unit":92387.75,"cop":11271305.5,"usd":2775.5},{"key":"demo-07","item":"900110","producto":"Camarón cocido","quantity":129.0,"unit":145180.75,"cop":18728316.75,"usd":4611.75},{"key":"demo-07","item":"900111","producto":"Calamar laminado","quantity":46.0,"unit":88326.75,"cop":4063030.5,"usd":1000.5},{"key":"demo-07","item":"900100","producto":"Filete de merluza","quantity":53.0,"unit":80204.75,"cop":4250851.75,"usd":1046.75},{"key":"demo-07","item":"900101","producto":"Camarón pelado","quantity":60.0,"unit":124875.75,"cop":7492545.0,"usd":1845.0},{"key":"demo-07","item":"900102","producto":"Calamar en anillos","quantity":67.0,"unit":104570.75,"cop":7006240.25,"usd":1725.25},{"key":"demo-07","item":"900103","producto":"Lomos de atún","quantity":74.0,"unit":59899.75,"cop":4432581.5,"usd":1091.5},{"key":"demo-07","item":"900104","producto":"Mezcla marinera","quantity":81.0,"unit":96448.75,"cop":7812348.75,"usd":1923.75},{"key":"demo-07","item":"900105","producto":"Sardina en aceite","quantity":88.0,"unit":39594.75,"cop":3484338.0,"usd":858.0},{"key":"demo-08","item":"900100","producto":"Filete de merluza","quantity":133.0,"unit":82280.0,"cop":10943240.0,"usd":2660.0},{"key":"demo-08","item":"900101","producto":"Camarón pelado","quantity":50.0,"unit":127534.0,"cop":6376700.0,"usd":1550.0},{"key":"demo-08","item":"900102","producto":"Calamar en anillos","quantity":57.0,"unit":106964.0,"cop":6096948.0,"usd":1482.0},{"key":"demo-08","item":"900103","producto":"Lomos de atún","quantity":64.0,"unit":61710.0,"cop":3949440.0,"usd":960.0},{"key":"demo-08","item":"900104","producto":"Mezcla marinera","quantity":71.0,"unit":98736.0,"cop":7010256.0,"usd":1704.0},{"key":"demo-08","item":"900105","producto":"Sardina en aceite","quantity":78.0,"unit":41140.0,"cop":3208920.0,"usd":780.0},{"key":"demo-08","item":"900106","producto":"Pulpo en trozos","quantity":85.0,"unit":160446.0,"cop":13637910.0,"usd":3315.0},{"key":"demo-08","item":"900107","producto":"Filete de tilapia","quantity":92.0,"unit":74052.0,"cop":6812784.0,"usd":1656.0},{"key":"demo-08","item":"900108","producto":"Atún en agua","quantity":99.0,"unit":65824.0,"cop":6516576.0,"usd":1584.0},{"key":"demo-09","item":"900103","producto":"Lomos de atún","quantity":54.0,"unit":63546.75,"cop":3431524.5,"usd":823.5},{"key":"demo-09","item":"900104","producto":"Mezcla marinera","quantity":61.0,"unit":101049.75,"cop":6164034.75,"usd":1479.25},{"key":"demo-09","item":"900105","producto":"Sardina en aceite","quantity":68.0,"unit":42711.75,"cop":2904399.0,"usd":697.0},{"key":"demo-09","item":"900106","producto":"Pulpo en trozos","quantity":75.0,"unit":163554.75,"cop":12266606.25,"usd":2943.75},{"key":"demo-09","item":"900107","producto":"Filete de tilapia","quantity":82.0,"unit":76047.75,"cop":6235915.5,"usd":1496.5},{"key":"demo-09","item":"900108","producto":"Atún en agua","quantity":89.0,"unit":67713.75,"cop":6026523.75,"usd":1446.25},{"key":"demo-09","item":"900109","producto":"Bocaditos de pescado","quantity":96.0,"unit":96882.75,"cop":9300744.0,"usd":2232.0},{"key":"demo-09","item":"900110","producto":"Camarón cocido","quantity":103.0,"unit":151053.75,"cop":15558536.25,"usd":3733.75},{"key":"demo-09","item":"900111","producto":"Calamar laminado","quantity":110.0,"unit":92715.75,"cop":10198732.5,"usd":2447.5}],"costs":{"origen":[{"key":"demo-01","concepto":"Flete marítimo","neto":456800.0},{"key":"demo-01","concepto":"Seguro de transporte","neto":535300.0},{"key":"demo-02","concepto":"Flete marítimo","neto":586800.0},{"key":"demo-02","concepto":"Seguro de transporte","neto":665300.0},{"key":"demo-03","concepto":"Flete marítimo","neto":716800.0},{"key":"demo-03","concepto":"Seguro de transporte","neto":795300.0},{"key":"demo-04","concepto":"Flete marítimo","neto":846800.0},{"key":"demo-04","concepto":"Seguro de transporte","neto":925300.0},{"key":"demo-05","concepto":"Flete marítimo","neto":976800.0},{"key":"demo-05","concepto":"Seguro de transporte","neto":1055300.0},{"key":"demo-06","concepto":"Flete marítimo","neto":1106800.0},{"key":"demo-06","concepto":"Seguro de transporte","neto":1185300.0},{"key":"demo-07","concepto":"Flete marítimo","neto":1236800.0},{"key":"demo-07","concepto":"Seguro de transporte","neto":1315300.0},{"key":"demo-08","concepto":"Flete marítimo","neto":1366800.0},{"key":"demo-08","concepto":"Seguro de transporte","neto":1445300.0},{"key":"demo-09","concepto":"Flete marítimo","neto":1496800.0},{"key":"demo-09","concepto":"Seguro de transporte","neto":1575300.0}],"nacionalizacion":[{"key":"demo-01","concepto":"Servicios de aduana","neto":839069.0},{"key":"demo-01","concepto":"Inspección documental","neto":932484.0},{"key":"demo-02","concepto":"Servicios de aduana","neto":993769.0},{"key":"demo-02","concepto":"Inspección documental","neto":1087184.0},{"key":"demo-03","concepto":"Servicios de aduana","neto":1148469.0},{"key":"demo-03","concepto":"Inspección documental","neto":1241884.0},{"key":"demo-04","concepto":"Servicios de aduana","neto":1303169.0},{"key":"demo-04","concepto":"Inspección documental","neto":1396584.0},{"key":"demo-05","concepto":"Servicios de aduana","neto":1457869.0},{"key":"demo-05","concepto":"Inspección documental","neto":1551284.0},{"key":"demo-06","concepto":"Servicios de aduana","neto":1612569.0},{"key":"demo-06","concepto":"Inspección documental","neto":1705984.0},{"key":"demo-07","concepto":"Servicios de aduana","neto":1767269.0},{"key":"demo-07","concepto":"Inspección documental","neto":1860684.0},{"key":"demo-08","concepto":"Servicios de aduana","neto":1921969.0},{"key":"demo-08","concepto":"Inspección documental","neto":2015384.0},{"key":"demo-09","concepto":"Servicios de aduana","neto":2076669.0},{"key":"demo-09","concepto":"Inspección documental","neto":2170084.0}],"destino":[{"key":"demo-01","concepto":"Transporte al almacén","neto":953400.0},{"key":"demo-01","concepto":"Almacenamiento temporal","neto":1031900.0},{"key":"demo-02","concepto":"Transporte al almacén","neto":1083400.0},{"key":"demo-02","concepto":"Almacenamiento temporal","neto":1161900.0},{"key":"demo-03","concepto":"Transporte al almacén","neto":1213400.0},{"key":"demo-03","concepto":"Almacenamiento temporal","neto":1291900.0},{"key":"demo-04","concepto":"Transporte al almacén","neto":1343400.0},{"key":"demo-04","concepto":"Almacenamiento temporal","neto":1421900.0},{"key":"demo-05","concepto":"Transporte al almacén","neto":1473400.0},{"key":"demo-05","concepto":"Almacenamiento temporal","neto":1551900.0},{"key":"demo-06","concepto":"Transporte al almacén","neto":1603400.0},{"key":"demo-06","concepto":"Almacenamiento temporal","neto":1681900.0},{"key":"demo-07","concepto":"Transporte al almacén","neto":1733400.0},{"key":"demo-07","concepto":"Almacenamiento temporal","neto":1811900.0},{"key":"demo-08","concepto":"Transporte al almacén","neto":1863400.0},{"key":"demo-08","concepto":"Almacenamiento temporal","neto":1941900.0},{"key":"demo-09","concepto":"Transporte al almacén","neto":1993400.0},{"key":"demo-09","concepto":"Almacenamiento temporal","neto":2071900.0}]},"unbilled":{"origen":[{"key":"demo-08","concepto":"Flete marítimo","neto":268800}],"nacionalizacion":[{"key":"demo-08","concepto":"Servicios de aduana","neto":198000}],"destino":[{"key":"demo-08","concepto":"Transporte al almacén","neto":178300}]}},"compare":{"trm":["TRM por Ref","Ref",[["TRM",2]]],"main":["Importaciones General","Descripción",[["Costo Unit POP",4],["Cant. Fact",2],["Factor",2],["cant x Factor",2],["Costo Unit COP",2],["Costo Unit CIF UMI",2]]],"provider":["C_PROVEEDOR","Producto",[["Cant. Fact",2],["Valor COP Unit",2],["Valor COP",0],["Valor USD",4]]],"origen":["C_ORIGEN","Concepto",[["Valor Neto Local",0]]],"nacionalizacion":["C_NACIONALIZACION","Concepto",[["Valor Neto Local",0]]],"destino":["C_DESTINO","Concepto",[["Valor Neto Local",0]]]},"summary":{"trm":["TRM por Ref",[["Ref",null],["TRM",2]]],"origen":["C_ORIGEN",[["Year",null],["Month",null],["Concepto",null],["Valor Neto Local",0]]],"nacionalizacion":["C_NACIONALIZACION",[["Year",null],["Month",null],["Concepto",null],["Valor Neto Local",0]]],"destino":["C_DESTINO",[["Year",null],["Month",null],["Concepto",null],["Valor Neto Local",0]]],"provider":["C_PROVEEDOR",[["Year",null],["Month",null],["PROVEEDOR",null],["Cant. Fact",2],["Valor COP Unit",2],["Valor COP",0],["Valor USD",4]]]},"summary2":{"trm":["TRM por Ref",[["Ref",null],["TRM",2]]],"origen":["C_ORIGEN",[["Year",null],["Month",null],["Concepto",null],["DO",null],["Valor Neto Local",0]]],"nacionalizacion":["C_NACIONALIZACION",[["Year",null],["Month",null],["Concepto",null],["DO",null],["Valor Neto Local",0]]],"destino":["C_DESTINO",[["Year",null],["Month",null],["Concepto",null],["DO",null],["Valor Neto Local",0]]],"provider":["C_PROVEEDOR",[["Year",null],["Month",null],["PROVEEDOR",null],["Cant. Fact",2],["Valor COP Unit",2],["Valor COP",0],["Valor USD",4]]],"general":["Importaciones General",[["Year",null],["Month",null],["PROVEEDOR",null],["DO",null],["Prov $",0],["Prov USD",4],["Origen",0],["Nac",0],["Destino",0],["TRM AVG",2]]]},"parameters":{"destino":["Destino",4],"nacionalizacion":["Nacionalización",3],"origen":["Origen",2],"proveedor_cop":["Proveedor COP",0],"proveedor_usd":["Proveedor USD",1]},"conceptFields":[["Prov $",0],["MoM%","percent"],["Prov USD",4],["MoM%","percent"],["Origen",0],["MoM%","percent"],["Nac",0],["MoM%","percent"],["Destino",0],["MoM%","percent"],["TRM AVG",2],["MoM%","percent"]]};
  "use strict";

  const PAGE_SIZE = 50;
  const {facts, months} = model;
  const documents = Object.values(facts.docs);
  const families = Object.keys(facts.costs);
  const collator = new Intl.Collator("es-CO", {numeric: true, sensitivity: "base"});
  const ordered = iterable => [...new Set(iterable)].sort(collator.compare);
  const slicePage = (rows, page, size = PAGE_SIZE) => rows.slice((page - 1) * size, page * size);
  const sum = (rows, field) => rows.length ? rows.reduce((total, row) => total + row[field], 0) : null;
  const avg = (rows, field) => rows.length ? sum(rows, field) / rows.length : null;
  const docOf = row => facts.docs[row.key];
  const byKey = docs => new Set(docs.map(doc => doc.key));
  const recordsOf = (rows, docs) => {
    const keys = byKey(docs);
    return rows.filter(row => keys.has(row.key));
  };

  function grouped(rows, keyOf) {
    const groups = Map.groupBy(rows, keyOf);
    return [...groups.keys()].sort(collator.compare).map(key => [key, groups.get(key)]);
  }

  function accepts(query, field, ...values) {
    const selected = query.getAll(field);
    return !selected.length || values.some(value => selected.includes(value));
  }

  function providerKeys(doc) {
    return ["p-" + doc.supplier, "do-" + doc.key];
  }

  function articleBranch(row) {
    const name = "item-" + row.producto;
    return [[name, row.producto], [name + "/" + row.catalog, row.catalog], [row.item, row.item]];
  }

  function docScope(query, variant) {
    return documents.filter(doc => {
      if (!accepts(query, "year", doc.year) || !accepts(query, "month", doc.month)) return false;
      if (variant === "summary") return accepts(query, "provider", ...providerKeys(doc));
      return accepts(query, "bodega", doc.bodega) && accepts(query, "proveedor", doc.supplier)
        && accepts(query, "ref", doc.ref) && accepts(query, "origen", doc.origen)
        && accepts(query, "destino", doc.destino);
    });
  }

  const criteriaKeys = new Set(["year", "month", "state", "bodega", "proveedor", "provider", "ref",
    "oc", "item", "origen", "nacionalizacion", "destino"]);

  function label(field, value) {
    if (field === "month") return months[Number(value) - 1] ?? value;
    if (field === "provider") {
      const doc = documents.find(doc => providerKeys(doc).includes(value));
      return doc ? (value.startsWith("do-") ? doc.ref : doc.supplier) : value;
    }
    if (field === "item") {
      const level = facts.main.flatMap(articleBranch).find(([id]) => id === value);
      return level?.[1] ?? value;
    }
    return value;
  }

  function selectionLabels(query) {
    return [...query].filter(([field]) => criteriaKeys.has(field))
      .map(([field, value]) => [field, value, label(field, value)]);
  }

  function articleOptions(docs, selected, phrase, query, ignoreInformational) {
    const available = recordsOf(facts.main, docs)
      .filter(row => ignoreInformational || accepts(query, "oc", row.oc));
    const branches = new Map();
    for (const row of available) {
      const branch = articleBranch(row);
      if (branch.some(([id]) => selected.has(id)) || branch.map(([, text]) => text).join(" ").toLocaleLowerCase().includes(phrase)) {
        branches.set(row.item, branch);
      }
    }
    for (const row of facts.main) {
      const branch = articleBranch(row);
      if (branch.some(([id]) => selected.has(id))) branches.set(row.item, branch);
    }
    return {branches: [...branches.values()].sort((a, b) => collator.compare(a[0][1], b[0][1])),
      total: branches.size, truncated: false};
  }

  function filterOptions(query, variant) {
    const field = query.get("campo");
    const selection = new URLSearchParams(query);
    const retained = new Set(selection.getAll(field));
    selection.delete(field);
    const scope = variant === "impo" ? costScope(selection) : docScope(selection, variant);
    if (field === "item") return articleOptions(scope, retained, (query.get("q") ?? "").toLocaleLowerCase(),
      selection, variant === "impo");
    if (field === "provider") {
      const scopeKeys = byKey(scope);
      const branches = [];
      for (const [name, docs] of grouped(documents, doc => doc.supplier)) {
        const [id] = providerKeys(docs[0]);
        const leaves = docs.filter(doc => scopeKeys.has(doc.key) || retained.has(providerKeys(doc)[1]));
        if (leaves.length || retained.has(id)) {
          branches.push({id, label: name, leaves: leaves.map(doc => [providerKeys(doc)[1], doc.ref]),
            descendants: docs.map(doc => providerKeys(doc)[1])});
        }
      }
      return {branches};
    }
    let values;
    if (variant === "summary" && families.includes(field)) {
      values = recordsOf(facts.costs[field], scope).map(row => row.concepto);
    } else {
      values = scope.map(doc => doc[field === "proveedor" ? "supplier" : field]).filter(value => value != null);
    }
    const term = (query.get("q") ?? "").toLocaleLowerCase();
    const candidates = ordered([...values, ...retained]).filter(value => retained.has(value)
      || label(field, value).toLocaleLowerCase().includes(term));
    if (field === "year") candidates.reverse();
    return {options: candidates.map(value => [value, label(field, value)]), total: candidates.length};
  }

  const providerValues = rows => ["quantity", "unit", "cop", "usd"].map(field => sum(rows, field));
  const costValues = rows => [sum(rows, "neto")];
  const rates = rows => [avg(rows, "rate")];

  function compareView(query) {
    const docs = docScope(query, "compare");
    const years = ordered(docs.map(doc => doc.year));
    const items = new Set(facts.main.filter(row => accepts(query, "item", ...articleBranch(row).map(([key]) => key)))
      .map(row => row.item));
    const main = recordsOf(facts.main, docs).filter(row => items.has(row.item));
    const provider = recordsOf(facts.provider, docs).filter(row => items.has(row.item));
    const costRows = Object.fromEntries(families.map(family => [family, recordsOf(facts.costs[family], docs)]));
    const trmDocs = docs.filter(doc => main.some(row => row.key === doc.key));

    function mainMeasures(rows) {
      const order = rows.filter(row => accepts(query, "state", row.state) && accepts(query, "oc", row.oc));
      return [avg(order, "precio"), sum(order, "facturada"), sum(rows, "factor"), sum(rows, "x_factor"),
        avg(rows, "costo_unit_cop"), avg(rows, "costo_unit_cif_umi")];
    }

    function pivot(rows, labelOf, measure) {
      const cells = values => [...years.flatMap(year => measure(values.filter(row => docOf(row).year === year))),
        ...measure(values)];
      return {rows: grouped(rows, labelOf).map(([name, values]) => [name, ...cells(values)]), total: cells(rows)};
    }

    const panels = {
      trm: {rows: grouped(trmDocs, doc => doc.ref).map(([name, rows]) => [name, ...rates(rows)]), total: rates(trmDocs)},
      main: pivot(main, row => row.producto, mainMeasures),
      provider: pivot(provider, row => row.producto, providerValues),
    };
    for (const family of families) panels[family] = pivot(costRows[family], row => row.concepto, costValues);
    const terms = ordered(main.filter(row => accepts(query, "state", row.state) && accepts(query, "oc", row.oc))
      .map(row => docOf(row).incoterm));
    return {years, panels, cards: [terms[0] ?? null, ...rates(trmDocs), sum(provider, "cop"), sum(provider, "usd"),
      ...families.map(family => sum(costRows[family], "neto"))]};
  }

  function compareResponse(action, query) {
    if (action === "opciones") return filterOptions(query, "compare");
    const {years, panels, cards} = compareView(query);
    if (action === "resumen") {
      const info = Object.fromEntries(Object.entries(panels).map(([name, panel]) => {
        const [, label, fields] = model.compare[name];
        return [name, {label, fields, count: panel.rows.length, total: panel.total}];
      }));
      return {years, cards, panels: info, pageSize: PAGE_SIZE, selected: selectionLabels(query)};
    }
    const panel = query.get("panel");
    const page = Number(query.get("page") || "1");
    return {panel, page, pageSize: PAGE_SIZE, total: panels[panel].rows.length,
      rows: slicePage(panels[panel].rows, page)};
  }

  function summaryResponse(action, query, extended) {
    if (action === "opciones") return filterOptions(query, "summary");
    const docs = docScope(query, "summary");
    const provider = recordsOf(facts.provider, docs);
    const costRows = Object.fromEntries(families.map(family => [family,
      recordsOf(facts.costs[family], docs).filter(row => accepts(query, family, row.concepto))]));
    const extrasByFamily = Object.fromEntries(families.map(family => [family,
      recordsOf(facts.unbilled[family], docs).filter(row => accepts(query, family, row.concepto))]));
    const expanded = new Set((query.get("ramas") ?? "").split(",").filter(Boolean).map(Number));
    const models = extended ? model.summary2 : model.summary;

    function timeGroups(rows, labelOf, measure, drill) {
      const output = [];
      let node = 0;
      for (const [year, yearRows] of grouped(rows, row => docOf(row).year)) {
        for (const [month, monthRows] of grouped(yearRows, row => docOf(row).month)) {
          const period = [year, label("month", month)];
          for (const [name, values] of grouped(monthRows, labelOf)) {
            const labels = [...period, name];
            output.push({kind: "detail", labels, values: measure(values), node: drill ? ++node : 0});
            if (drill && expanded.has(node)) {
              for (const [ref, parts] of grouped(values, row => docOf(row).ref)) {
                output.push({kind: "detail", labels: [...labels, ref], values: measure(parts)});
              }
            }
          }
          output.push({kind: "month", labels: [...period, "Total"], values: measure(monthRows)});
        }
        output.push({kind: "year", labels: [year, "Total", ""], values: measure(yearRows)});
      }
      return output;
    }

    function generalValues(group) {
      const p = recordsOf(provider, group);
      return [sum(p, "cop"), sum(p, "usd"),
        ...families.map(family => sum(recordsOf([...costRows[family], ...extrasByFamily[family]], group), "neto")),
        ...rates(group)];
    }

    function generalRows() {
      const rows = [];
      let id = 0;
      for (const [period, group] of grouped(docs, doc => doc.provider_period)) {
        const [year, month] = period.split("-");
        const base = [year, label("month", month)];
        const children = grouped(group, doc => doc.supplier).map(([name, sub]) => ({name, sub, node: ++id}));
        const node = ++id;
        rows.push({kind: "month", labels: base, values: generalValues(group), node});
        if (!expanded.has(node)) continue;
        for (const {name, sub, node} of children) {
          const labels = [...base, name];
          rows.push({kind: "detail", labels, values: generalValues(sub), node});
          if (!expanded.has(node)) continue;
          for (const doc of sub) rows.push({kind: "detail", labels: [...labels, doc.ref.slice(0, 7)],
            values: generalValues([doc])});
        }
      }
      return rows;
    }

    function panelData(name, page) {
      let rows, total, width;
      if (name === "trm") {
        rows = grouped(docs, doc => doc.ref).map(([name, group]) => ({kind: "detail", labels: [name], values: rates(group)}));
        total = rates(docs);
        width = 1;
      } else if (name === "provider") {
        rows = timeGroups(provider, row => docOf(row).supplier, providerValues, false);
        total = providerValues(provider);
        width = 3;
      } else if (name === "general") {
        rows = generalRows();
        total = generalValues(docs);
        width = 2;
      } else {
        rows = timeGroups(costRows[name], row => row.concepto, costValues, extended);
        total = costValues(costRows[name]);
        width = 3;
      }
      width = Math.max(width, ...rows.map(row => row.labels.length));
      const fields = [...models[name][1].slice(0, width), ...models[name][1].slice(-total.length)];
      const pageRows = slicePage(rows, page);
      const toggles = Object.fromEntries(pageRows.flatMap((row, index) => row.node
        ? [[index, [row.node, row.labels.length - 1]]] : []));
      return {fields, total, count: rows.length, toggles,
        rows: pageRows.map(row => [row.kind, ...row.labels, ...Array(width - row.labels.length).fill(""), ...row.values])};
    }

    if (action === "resumen") return {pageSize: PAGE_SIZE, comparisonPending: false, selected: selectionLabels(query),
      panels: Object.fromEntries(Object.keys(models).map(name => [name, panelData(name, 1)]))};
    const panel = query.get("panel");
    const page = Number(query.get("page") || "1");
    return {panel, page, pageSize: PAGE_SIZE, ...panelData(panel, page)};
  }

  function costScope(query) {
    return docScope(query, "impo").filter(doc =>
      (!query.has("desde") || doc.stamp >= query.get("desde")) && (!query.has("hasta") || doc.stamp <= query.get("hasta")));
  }

  const periodNumber = doc => +doc.year * 12 + Number(doc.month) - 1;
  const periodLabel = period => Math.floor(period / 12) + "-" + String(period % 12 + 1).padStart(2, "0");
  const variation = (now, previous, hideLoss) => !previous || (hideLoss && !now) ? null : ((now ?? 0) - previous) / previous;

  const costsByDoc = new Map(documents.map(doc => {
    const provider = recordsOf(facts.provider, [doc]);
    return [doc.key, [sum(provider, "cop"), sum(provider, "usd"), ...families.map(family =>
      sum(recordsOf(facts.costs[family], [doc]), "neto"))]];
  }));

  function costTotal(rows, index, inclusive = false) {
    if (!rows.length) return null;
    const billed = rows.reduce((total, row) => total + costsByDoc.get(row.key)[index], 0);
    return inclusive && index >= 2
      ? billed + (sum(recordsOf(facts.unbilled[families[index - 2]], rows), "neto") ?? 0)
      : billed;
  }

  function costResponse(action, query) {
    if (action === "opciones") return filterOptions(query, "impo");
    const [parameter, field] = model.parameters[query.get("parametro")] ?? model.parameters.destino;
    const enabled = !query.has("desde") && !query.has("hasta");
    const scope = new URLSearchParams(query);
    scope.delete("year");
    scope.delete("month");
    const available = costScope(scope);
    const docs = costScope(query);
    const years = ordered(docs.map(doc => doc.year));
    const allPeriods = ordered(available.map(periodNumber)).filter(period =>
      accepts(query, "year", periodLabel(period).slice(0, 4)) && accepts(query, "month", periodLabel(period).slice(5)));
    const previous = enabled ? available.filter(doc => allPeriods.includes(periodNumber(doc) + 1)) : [];
    const page = Number(query.get("page") || "1");
    const toggles = new Set(query.getAll("abierto").map(Number));

    function matrix(primary) {
      const fields = primary ? [["Costos", field === 1 ? 4 : 0], ["MoM", "percent"], ["# DO", 0], ["TRM AVG", 2]]
        : model.conceptFields;

      function measures(now, before) {
        return years.flatMap(year => {
          const recent = now.filter(doc => doc.year === year);
          const prior = before.filter(doc => periodLabel(periodNumber(doc) + 1).slice(0, 4) === year);
          const channels = primary ? [field] : [0, 1, 2, 3, 4];
          const rate = avg(recent, "rate");
          const numbers = channels.flatMap(i => {
            const value = costTotal(recent, i);
            return [costTotal(recent, i, !primary),
              enabled ? variation(value, costTotal(prior, i), primary) : null];
          });
          return primary ? [...numbers, recent.length || null, rate]
            : [...numbers, rate, enabled ? variation(rate, avg(prior, "rate"), true) : null];
        });
      }

      const rows = [];
      let uid = 0;
      for (const [name, providerDocs] of grouped(docs, doc => doc.supplier)) {
        const prior = previous.filter(doc => doc.supplier === name);
        const groups = grouped(providerDocs, doc => doc.month);
        const node = uid + groups.length + 1;
        const open = !toggles.has(node);
        for (const [month, monthDocs] of groups) {
          const id = ++uid;
          if (!open) continue;
          const related = prior.filter(doc => periodLabel(periodNumber(doc) + 1).slice(5) === month);
          const titles = [name, label("month", month)];
          const opened = primary ? !toggles.has(id) : toggles.has(id);
          if (primary && opened) {
            monthDocs.forEach((doc, index) => rows.push({labels: [...titles, doc.ref.slice(0, 7)],
              values: measures([doc], []), node: index ? 0 : id, control: 1, opened}));
            continue;
          }
          rows.push({labels: titles, values: measures(monthDocs, related), node: id, control: 1, opened});
          if (opened) {
            for (const doc of monthDocs) rows.push({labels: [...titles, doc.ref.slice(0, 7)], values: measures([doc], []),
              node: 0, control: 0, opened: false});
          }
        }
        uid = node;
        rows.push({labels: [name, "Total"], values: measures(providerDocs, prior), node, control: 0, opened: open});
      }
      const columns = primary || rows.some(row => row.labels.length === 3)
        ? ["PROVEEDOR", "Month", "DO"] : ["PROVEEDOR", "Month"];
      return {columns, years, fields, total: rows.length, footer: measures(docs, previous), page, pageSize: PAGE_SIZE,
        rows: slicePage(rows, page).map(row => ({...row, labels: [...row.labels, ...Array(columns.length - row.labels.length).fill("")]}))};
    }

    function chart() {
      const periods = enabled ? allPeriods.map(periodLabel) : [];
      const series = enabled ? grouped(docs, doc => doc.supplier).flatMap(([name, group]) => {
        const values = allPeriods.map(period => variation(
          costTotal(group.filter(doc => periodNumber(doc) === period), field),
          costTotal(previous.filter(doc => doc.supplier === name && periodNumber(doc) === period - 1), field), true));
        return values.some(value => value !== null) ? [[name, values]] : [];
      }) : [];
      return {periods, series: slicePage(series, page, 8), total: series.length, page, pageSize: 8};
    }

    if (action === "mom") return chart();
    if (action === "filas") return matrix(query.get("panel") === "costos");
    return {parameter, momAvailable: enabled, selected: selectionLabels(query), chart: chart(),
      panels: {costos: matrix(true), conceptos: matrix(false)}};
  }

  const routes = {
    "comparativo-dim": compareResponse,
    "resumen-costos-concepto": summaryResponse,
    "resumen-costos-concepto-2": (action, query) => summaryResponse(action, query, true),
    "comparativa-costos-impo": costResponse,
  };

  window.pacificDemo.register("compras", (path, query) => {
    const matched = /^\/api\/v1\/compras\/([^/]+)\/(resumen|filas|opciones|mom)$/.exec(path);
    if (matched && Object.hasOwn(routes, matched[1])) return routes[matched[1]](matched[2], query);
    return undefined;
  });
})();
