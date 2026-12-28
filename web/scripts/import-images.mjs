// Copies KaamSet's photos from D:\Market Place\images into public/images,
// cropped and resized for the web. Run again whenever the source photos change:
//   node scripts/import-images.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(root, "../../images");
const OUT = path.resolve(root, "../public/images");

// [source file, output name, max width, optional crop {left, top, width, height}]
const photos = [
  ["Trusted new.png", "hero-trusted-new.jpg", 1829], // full banner, headline is printed in the image
  ["2 img.png", "svc-plumbing.jpg", 900],
  ["img.png", "svc-electrical.jpg", 900],
  ["3 img.png", "svc-ac-repair.jpg", 900],
  ["5 img.png", "svc-cleaning.jpg", 900],
  ["06-Imran-Plumber.png", "vendor-imran-aslam.jpg", 900],
  ["07-Usman-Electrician.png", "vendor-usman-ali.jpg", 900],
  ["08-Hassan-AC-Technician.png", "vendor-hassan-raza.jpg", 900],
  ["4 img.png", "bigger-job.jpg", 1600],
  ["10-Checked-Profiles.png", "why-checked.jpg", 1200],
  ["11-Upfront-Pricing.png", "why-pricing.jpg", 1200],
  ["12-Local-Support.png", "why-support.jpg", 1200],
  ["13-Customer-Ayesha.png", "review-ayesha.jpg", 400],
  ["14-Customer-Faisal.png", "review-faisal.jpg", 400],
  ["15-Customer-Sana.png", "review-sana.jpg", 400],
  ["16-Vendor-Banner.png", "vendor-banner.jpg", 2000],
];

for (const [src, out, maxWidth, crop] of photos) {
  let img = sharp(path.join(SRC, src));
  if (crop) img = img.extract(crop);
  const info = await img
    .resize({ width: maxWidth, withoutEnlargement: true })
    .jpeg({ quality: 84, mozjpeg: true, progressive: true })
    .toFile(path.join(OUT, out));
  console.log(`${out.padEnd(26)} ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}
