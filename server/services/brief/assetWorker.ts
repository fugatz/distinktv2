import fs from "fs";
import path from "path";
import Vibrant from "node-vibrant";
import sharp from "sharp";
// If you already have a pdf-to-image renderer, use that instead:
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";

GlobalWorkerOptions.workerSrc = require("pdfjs-dist/build/pdf.worker.js");

type GenOpts = { pdfPath: string; projectId: number; uploadsRoot?: string };

async function renderPdfPageToBuffer(
  pdfPath: string,
  pageNumber: number,
  width = 900,
): Promise<Buffer> {
  const loadingTask = getDocument(pdfPath);
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const scale = width / viewport.width;
  const scaled = page.getViewport({ scale });
  const canvasFactory =
    new (require("pdfjs-dist/lib/display/node_utils").NodeCanvasFactory)();
  const canvasAndCtx = canvasFactory.create(
    Math.ceil(scaled.width),
    Math.ceil(scaled.height),
  );
  await page.render({
    canvasContext: canvasAndCtx.context,
    viewport: scaled,
    canvasFactory,
  }).promise;
  const img = canvasAndCtx.canvas.toBuffer();
  canvasFactory.destroy(canvasAndCtx.canvas);
  return img;
}

async function extractPalette(buf: Buffer, count = 5): Promise<string[]> {
  const v = await Vibrant.from(buf).maxColorCount(count).getPalette();
  return Object.values(v)
    .filter(Boolean)
    .map((swatch) => swatch!.getHex());
}

export async function generateThumbnails({
  pdfPath,
  projectId,
  uploadsRoot,
}: GenOpts) {
  const root =
    uploadsRoot ||
    path.join(process.cwd(), "uploads", "project-documents", String(projectId));
  fs.mkdirSync(root, { recursive: true });

  // Always render page 1
  const p1 = await renderPdfPageToBuffer(pdfPath, 1, 900);
  const thumb1 = await sharp(p1)
    .resize({ width: 600 })
    .jpeg({ quality: 82 })
    .toBuffer();
  const thumb1Path = path.join(root, "thumb-1.jpg");
  fs.writeFileSync(thumb1Path, thumb1);

  // Try to find a hero (very simple heuristic v1 = prefer page 1)
  // You can expand later to scan all pages and score by image density.
  const heroBuf = p1;
  const heroOut = await sharp(heroBuf)
    .resize({ width: 1200 })
    .jpeg({ quality: 85 })
    .toBuffer();
  const heroPath = path.join(root, "poster-hero.jpg");
  fs.writeFileSync(heroPath, heroOut);

  // Palette from hero
  const palette = await extractPalette(heroOut);

  return {
    thumbnailImageUrl: `/uploads/project-documents/${projectId}/thumb-1.jpg`,
    posterImageUrl: `/uploads/project-documents/${projectId}/poster-hero.jpg`,
    assets: {
      posterPage: 1,
      thumbnails: [
        { page: 1, url: `/uploads/project-documents/${projectId}/thumb-1.jpg` },
      ],
      palette,
    },
  };
}
