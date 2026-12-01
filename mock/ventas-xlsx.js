'use strict';

(() => {
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const text = new TextEncoder();
  const u16 = value => [value & 255, (value >>> 8) & 255];
  const u32 = value => [...u16(value), ...u16(value >>> 16)];

  function crc32(bytes) {
    let checksum = 0xffffffff;
    for (const byte of bytes) {
      checksum ^= byte;
      for (let bit = 0; bit < 8; bit++) {
        checksum = (checksum >>> 1) ^ ((checksum & 1) ? 0xedb88320 : 0);
      }
    }
    return (checksum ^ 0xffffffff) >>> 0;
  }

  function archive(files) {
    const contents = [];
    const directory = [];
    let offset = 0;
    for (const [path, value] of Object.entries(files)) {
      const name = text.encode(path);
      const data = text.encode(value);
      const crc = crc32(data);
      const metadata = [
        ...u16(0x800), ...u16(0), ...u16(0), ...u16(33),
        ...u32(crc), ...u32(data.length), ...u32(data.length),
        ...u16(name.length), ...u16(0),
      ];
      const header = Uint8Array.from([...u32(0x04034b50), ...u16(20), ...metadata, ...name]);
      contents.push(header, data);
      directory.push(Uint8Array.from([
        ...u32(0x02014b50), ...u16(20), ...u16(20), ...metadata,
        ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name,
      ]));
      offset += header.length + data.length;
    }
    const size = directory.reduce((n, part) => n + part.length, 0);
    const footer = Uint8Array.from([
      ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(directory.length), ...u16(directory.length),
      ...u32(size), ...u32(offset), ...u16(0),
    ]);
    return new Blob([...contents, ...directory, footer], {type: mime});
  }

  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  function columnName(index) {
    let name = '';
    for (let remaining = index + 1; remaining > 0; remaining = Math.floor((remaining - 1) / 26)) {
      name = String.fromCharCode(65 + (remaining - 1) % 26) + name;
    }
    return name;
  }

  window.pacificDemoWorkbook = (name, rows) => {
    const sheetData = rows.map((row, i) => '<row r="' + (i + 1) + '">' +
      row.map((value, j) => {
        const ref = ' r="' + columnName(j) + (i + 1) + '"';
        return typeof value === 'number' && Number.isFinite(value)
          ? '<c' + ref + '><v>' + value + '</v></c>'
          : '<c' + ref + ' t="inlineStr"><is><t>' + escape(value ?? '') + '</t></is></c>';
      }).join('') + '</row>').join('');
    const sheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const rels = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const data = archive({
      '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels': '<Relationships xmlns="' + rels + '">' +
        '<Relationship Id="rId1" Type="' + office + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<workbook xmlns="' + sheet + '" xmlns:r="' + office +
        '"><sheets><sheet name="' + escape(name) + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships xmlns="' + rels +
        '"><Relationship Id="rId1" Type="' + office + '/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml': '<worksheet xmlns="' + sheet + '"><sheetData>' + sheetData + '</sheetData></worksheet>',
    });
    return new Response(data, {headers: {'Content-Type': mime}});
  };
})();

