import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('lecture reader controls and PDF modules are included in the offline shell', async () => {
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  for (const id of ['reader-text', 'reader-pdf', 'reader-play', 'reader-pause', 'reader-stop', 'reader-speed', 'follow-text', 'follow-scroll']) {
    assert.ok(page.includes('id="' + id + '"'), id);
  }
  for (const path of ['lecture-reader.js?v=13', 'vendor/pdf.mjs', 'vendor/pdf.worker.mjs']) {
    assert.ok(worker.includes(path), path);
  }
  for (const path of ['pdf.mjs', 'pdf.worker.mjs']) {
    assert.ok((await readFile(new URL('../public/vendor/' + path, import.meta.url), 'utf8')).includes('Apache License'));
  }
});

test('bundled PDF reader extracts text from a local PDF', async () => {
  const { getDocument, GlobalWorkerOptions } = await import('../public/vendor/pdf.mjs');
  GlobalWorkerOptions.workerSrc = new URL('../public/vendor/pdf.worker.mjs', import.meta.url).href;
  const stream = 'BT /F1 12 Tf 20 100 Td (Lecture sample) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  });
  const xref = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
  pdf += 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  const task = getDocument({ data: new TextEncoder().encode(pdf), useSystemFonts: true });
  try {
    const document = await task.promise;
    const content = await (await document.getPage(1)).getTextContent();
    assert.ok(content.items.some(item => item.str === 'Lecture sample'));
  } finally {
    await task.destroy();
  }
});
