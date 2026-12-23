import { extractListingDraft, type ListingAgentPatch } from './listingAgent';

async function readPDF(file: File) {
  // Load the reader and its worker only when a tenant selects a PDF.
  const [pdf, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= Math.min(doc.numPages, 20); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      pages.push(content.items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join(''));
      page.cleanup();
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
  }
}

export async function importListingFile(file: File, locale: 'pl' | 'en'): Promise<ListingAgentPatch> {
  if (file.size > 10 * 1024 * 1024 || !/\.(pdf|txt|csv|json)$/i.test(file.name)) throw new Error('Unsupported file');
  const raw = /\.pdf$/i.test(file.name) ? await readPDF(file) : await file.text();
  let source = raw;
  if (/\.json$/i.test(file.name)) {
    const values = JSON.parse(raw);
    const labels: Record<string, string> = {
      city: '', district: 'district', address: 'address', distanceToCampus: '',
      roomType: '', squareMeters: '', monthlyRentPLN: 'rent', depositPLN: 'deposit',
      czynszAdminPLN: 'admin', availableDate: 'available', leaseEndDate: 'until',
    };
    source = Object.entries(labels).flatMap(([key, label]) => {
      const value = values[key];
      if (typeof value !== 'string' && typeof value !== 'number') return [];
      const unit = key === 'squareMeters' ? ' m²' : key === 'distanceToCampus' ? ' min' : '';
      return [label + ' ' + value + unit];
    }).join('\n');
  }
  // Contracts can have several parties. Never populate a recipient or consent from a document.
  const text = source.slice(0, 100000);
  return {
    ...extractListingDraft('location', text, locale).patch,
    ...extractListingDraft('details', text, locale).patch,
    ...extractListingDraft('costs', text, locale).patch,
  };
}
