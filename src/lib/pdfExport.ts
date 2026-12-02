import { jsPDF } from 'jspdf';
import type { LookbookDoc, SewingPattern, FashionDesign } from '../types/fashion';

export function exportLookbookToPdf(lookbook: LookbookDoc) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  lookbook.pages.forEach((page, index) => {
    if (index > 0) pdf.addPage();
    pdf.setFillColor(11, 27, 75);
    pdf.rect(0, 0, 210, 297, 'F');
    pdf.setDrawColor(244, 180, 0);
    pdf.setLineWidth(0.6);
    pdf.rect(12, 12, 186, 273);

    pdf.setTextColor(244, 180, 0);
    pdf.setFontSize(10);
    pdf.text(`${lookbook.brandName.toUpperCase()} · PAGE ${page.pageNumber}`, 20, 26);

    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(22);
    pdf.text(page.heading || lookbook.title, 20, 48, { maxWidth: 170 });

    pdf.setFontSize(12);
    pdf.setTextColor(210, 220, 240);
    pdf.text(page.caption || lookbook.subtitle || '', 20, 72, { maxWidth: 170 });

    pdf.setFontSize(9);
    pdf.setTextColor(0, 212, 255);
    pdf.text(`TEMPLATE: ${lookbook.coverTemplate} · LAYOUT: ${page.layout.toUpperCase()}`, 20, 274);
  });
  pdf.save(`${lookbook.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-lookbook.pdf`);
}

export function exportPatternTechPackPdf(pattern: SewingPattern) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.setFillColor(248, 250, 252);
  pdf.rect(0, 0, 210, 297, 'F');

  pdf.setFillColor(11, 27, 75);
  pdf.rect(0, 0, 210, 34, 'F');
  pdf.setTextColor(244, 180, 0);
  pdf.setFontSize(10);
  pdf.text('FASHION VERSE AI // TECHNICAL SPECIFICATION & PATTERN DRAFT', 14, 13);
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(16);
  pdf.text(`${pattern.title} (${pattern.garmentType} · Size ${pattern.baseSize})`, 14, 24);

  pdf.setTextColor(180, 30, 30);
  pdf.setFontSize(9);
  pdf.text(
    'PRODUCTION NOTICE: Generated patterns are technical drafts and require physical muslin fitting & patternmaker review prior to manufacturing.',
    14,
    43,
    { maxWidth: 182 }
  );

  let y = 56;
  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(11);
  pdf.text(
    `Seam Allowance: ${pattern.seamAllowanceMm} mm   |   Fabric Width: ${pattern.fabricWidthCm ?? 150} cm   |   Est. Consumption: ${pattern.estimatedConsumptionM ?? 2.1} m`,
    14,
    y
  );
  y += 10;

  if (pattern.measurements) {
    pdf.setFontSize(12);
    pdf.text('Measurements (cm)', 14, y);
    y += 6;
    pdf.setFontSize(10);
    const entries = Object.entries(pattern.measurements).map(([k, v]) => `${k}: ${v} cm`).join('   ·   ');
    pdf.text(entries, 14, y, { maxWidth: 182 });
    y += 12;
  }

  if (pattern.patternPieces?.length) {
    pdf.setFontSize(12);
    pdf.text('Pattern Pieces', 14, y);
    y += 6;
    pdf.setFontSize(9.5);
    pattern.patternPieces.slice(0, 10).forEach((p) => {
      pdf.text(`• ${p.name} — ${p.widthCm} x ${p.heightCm} cm (${p.cutCount}, grain: ${p.grainline})`, 16, y, { maxWidth: 178 });
      y += 6;
    });
    y += 4;
  }

  if (pattern.bomItems?.length && y < 250) {
    pdf.setFontSize(12);
    pdf.text('Bill of Materials (Estimated)', 14, y);
    y += 6;
    pdf.setFontSize(9.5);
    pattern.bomItems.slice(0, 8).forEach((b) => {
      pdf.text(`• ${b.item}: ${b.specification} (${b.quantity})`, 16, y, { maxWidth: 178 });
      y += 6;
    });
  }

  pdf.save(`${pattern.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-techpack.pdf`);
}

export function exportDesignSpecPdf(design: FashionDesign) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.setFillColor(11, 27, 75);
  pdf.rect(0, 0, 210, 36, 'F');
  pdf.setTextColor(244, 180, 0);
  pdf.setFontSize(10);
  pdf.text('FASHION VERSE AI // GARMENT SPECIFICATION SHEET', 14, 14);
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(16);
  pdf.text(design.title, 14, 26);

  pdf.setTextColor(15, 23, 42);
  pdf.setFontSize(11);
  const lines = [
    `Garment Type: ${design.garmentType} (${design.category})`,
    `Silhouette & Fit: ${design.silhouette || 'Tailored'} / ${design.fit || 'Standard'}`,
    `Neckline & Sleeves: ${design.neckline || 'Standard'} / ${design.sleeveStyle || 'Set-in'}`,
    `Fabric & Texture: ${design.fabric || 'Custom Blend'} (${design.texture || 'Smooth'})`,
    `Colors: ${(design.colors || []).join(', ') || 'Studio Palette'}`,
    '',
    'Construction Notes:',
    design.constructionNotes || 'Requires sample fitting and seam finishing review.',
  ];
  pdf.text(lines, 14, 48, { maxWidth: 182 });
  pdf.save(`${design.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-spec.pdf`);
}
