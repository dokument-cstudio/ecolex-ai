export type ExportMeta = {
  documentName: string;
  mode: string;
  generatedAt?: Date;
};

const A4_W = 210;
const A4_H = 297;
const SIDE = 10;
const HEADER_H = 26;
const FOOTER_H = 10;
const CONTENT_W = A4_W - 2 * SIDE;
const PAGE_BODY_H = A4_H - HEADER_H - FOOTER_H;

const EMERALD: [number, number, number] = [16, 185, 129];
const EMERALD_DARK: [number, number, number] = [6, 95, 70];
const INK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [110, 130, 150];

function formatTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function safeFilenameStem(name: string): string {
  return (name || "report")
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9._-]+/gi, "_")
    .slice(0, 80);
}

type PdfDoc = {
  setFillColor(r: number, g: number, b: number): void;
  setDrawColor(r: number, g: number, b: number): void;
  setTextColor(r: number, g: number, b: number): void;
  setFontSize(size: number): void;
  setFont(font: string, style?: string): void;
  setLineWidth(width: number): void;
  rect(x: number, y: number, w: number, h: number, style?: string): void;
  line(x1: number, y1: number, x2: number, y2: number): void;
  text(text: string, x: number, y: number, opts?: { align?: string }): void;
  addPage(): void;
  addImage(
    data: string,
    fmt: string,
    x: number,
    y: number,
    w: number,
    h: number,
  ): void;
  setPage(n: number): void;
  internal: { pages: unknown[]; pageSize: { getWidth(): number; getHeight(): number } };
  getNumberOfPages?: () => number;
  save(name: string): void;
};

function drawHeader(pdf: PdfDoc, meta: ExportMeta) {
  pdf.setFillColor(...EMERALD);
  pdf.rect(0, 0, A4_W, HEADER_H, "F");

  pdf.setFillColor(...EMERALD_DARK);
  pdf.rect(0, HEADER_H, A4_W, 0.6, "F");

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("EcoLex AI", SIDE, 10);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text("Compliance Audit", SIDE, 16);

  pdf.setFontSize(8);
  pdf.text(
    `Lens: ${meta.mode.toUpperCase()}`,
    A4_W - SIDE,
    10,
    { align: "right" },
  );
  const ts = formatTimestamp(meta.generatedAt ?? new Date());
  pdf.text(`Generated: ${ts}`, A4_W - SIDE, 16, { align: "right" });

  pdf.setFontSize(7);
  pdf.text(
    `Document: ${meta.documentName || "(untitled)"}`,
    SIDE,
    22,
  );
}

function drawFooter(pdf: PdfDoc, pageNum: number, totalPages: number) {
  const y = A4_H - FOOTER_H + 4;
  pdf.setDrawColor(...EMERALD);
  pdf.setLineWidth(0.3);
  pdf.line(SIDE, y - 2, A4_W - SIDE, y - 2);

  pdf.setTextColor(...MUTED);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7);
  pdf.text(
    "EcoLex AI — Retrieval-grounded environmental compliance audit",
    SIDE,
    y + 2,
  );
  pdf.text(
    `Page ${pageNum} of ${totalPages}`,
    A4_W - SIDE,
    y + 2,
    { align: "right" },
  );
}

export async function exportAnalysisToPDF(
  element: HTMLElement,
  meta: ExportMeta,
): Promise<void> {
  const [{ jsPDF }, html2canvasMod] = await Promise.all([
    import("jspdf"),
    import("html2canvas"),
  ]);
  const html2canvas = html2canvasMod.default;

  const canvas = await html2canvas(element, {
    backgroundColor: `rgb(${INK[0]}, ${INK[1]}, ${INK[2]})`,
    scale: window.devicePixelRatio > 1 ? 2 : 1.5,
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
    ignoreElements: (el) => el.getAttribute("data-pdf-ignore") === "true",
  });

  const pdf = new jsPDF({
    orientation: "p",
    unit: "mm",
    format: "a4",
    compress: true,
  }) as unknown as PdfDoc;

  const imgData = canvas.toDataURL("image/jpeg", 0.92);
  const imgW = CONTENT_W;
  const imgH = (canvas.height * CONTENT_W) / canvas.width;
  const totalPages = Math.max(1, Math.ceil(imgH / PAGE_BODY_H));

  for (let i = 0; i < totalPages; i++) {
    if (i > 0) pdf.addPage();
    const yOffset = HEADER_H + 2 - i * PAGE_BODY_H;
    pdf.addImage(imgData, "JPEG", SIDE, yOffset, imgW, imgH);
    drawHeader(pdf, meta);
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, A4_H - FOOTER_H, A4_W, FOOTER_H, "F");
    drawFooter(pdf, i + 1, totalPages);
  }

  const stem = safeFilenameStem(meta.documentName);
  const stamp = (meta.generatedAt ?? new Date())
    .toISOString()
    .slice(0, 16)
    .replace(/[:T]/g, "-");
  pdf.save(`ecolex-${stem}-${meta.mode}-${stamp}.pdf`);
}
