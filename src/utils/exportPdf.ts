import jsPDF from "jspdf";
import type { AnalysisResult } from "../types/analyse";

function pct(conf: number) {
  const v = Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : 0;
  return `${Math.round(v * 100)}%`;
}

function addWrappedText(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 6) {
  const lines = doc.splitTextToSize(text || "", maxWidth);
  for (const line of lines) {
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function exportAnalysisToPdf(args: {
  inputText: string;
  rewrittenText: string | null;
  result: AnalysisResult;
}) {
  const { inputText, rewrittenText, result } = args;

  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;

  let y = 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("FADES — Fallacy Analysis", margin, y);
  y += 10;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, y);
  y += 8;

  // Input
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Input", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  y = addWrappedText(doc, inputText, margin, y, maxWidth);
  y += 6;

  // Rewritten
  if (rewrittenText) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Rewritten version", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    y = addWrappedText(doc, rewrittenText, margin, y, maxWidth);
    y += 6;
  }

  // Overall explanation
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Overall explanation", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  y = addWrappedText(doc, result.overall_explanation || "", margin, y, maxWidth);
  y += 6;

  // Fallacies
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Fallacies (${result.fallacies.length})`, margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  if (result.fallacies.length === 0) {
    doc.text("No fallacies detected.", margin, y);
    y += 8;
  } else {
    for (const f of result.fallacies) {
      // Page break if needed
      if (y > 270) {
        doc.addPage();
        y = 16;
      }

      doc.setFont("helvetica", "bold");
      doc.text(`${f.type} — confidence ${pct(f.confidence)}`, margin, y);
      y += 5;

      doc.setFont("helvetica", "normal");
      y = addWrappedText(doc, f.rationale || "", margin, y, maxWidth);
      y += 3;

      if (f.evidence_quotes?.length) {
        doc.setFont("helvetica", "bold");
        doc.text("Evidence quotes:", margin, y);
        y += 5;

        doc.setFont("helvetica", "normal");
        for (const q of f.evidence_quotes) {
          y = addWrappedText(doc, `• ${q}`, margin, y, maxWidth);
        }
        y += 3;
      }

      if (f.spans?.length) {
        doc.setFont("helvetica", "bold");
        doc.text("Spans:", margin, y);
        y += 5;

        doc.setFont("helvetica", "normal");
        for (const s of f.spans) {
          y = addWrappedText(doc, `• "${s.quote}" [${s.start_char}..${s.end_char}]`, margin, y, maxWidth);
        }
        y += 6;
      }
    }
  }

  doc.save("fades-analysis.pdf");
}
