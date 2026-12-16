// Precompute simplified SVG paths for the Indonesia province map (source: BAKOSURTANAL 1:250.000 via superpikar/indonesia-geojson).
import fs from "node:fs";
import { geoMercator, geoPath } from "d3-geo";
const g = JSON.parse(fs.readFileSync(new URL("./indonesia-province-simple.json", import.meta.url)));
const REGION = (n) => {
  if (n === "DKI JAKARTA" || n === "PROBANTEN") return "jabodetabek";
  if (n === "JAWA BARAT") return "jabar";
  if (n === "JAWA TENGAH" || n.includes("YOGYAKARTA")) return "jateng";
  if (n === "JAWA TIMUR") return "jatim";
  if (n === "BALI") return "bali";
  if (n.startsWith("SUMATERA") || ["RIAU","JAMBI","LAMPUNG","BENGKULU","BANGKA BELITUNG","DI. ACEH"].includes(n)) return "sumatra";
  if (n.startsWith("KALIMANTAN")) return "kalimantan";
  if (n.startsWith("SULAWESI") || n === "GORONTALO") return "sulawesi";
  return "lainnya";
};
const W = 1000, H = 420;
const proj = geoMercator().fitSize([W, H], g);
const path = geoPath(proj);
const round = (s) => s.replace(/(\d+\.\d{1})\d+/g, "$1");
const provinces = g.features.map((f) => ({ name: f.properties.Propinsi, region: REGION(f.properties.Propinsi), d: round(path(f)) }));
const jkt = proj([106.85, -6.2]).map((v) => Math.round(v));
fs.writeFileSync(new URL("../src/data/indonesia-map.json", import.meta.url), JSON.stringify({ width: W, height: H, scale: proj.scale(), translate: proj.translate(), jakarta: jkt, provinces }));
console.log("ok", provinces.length, fs.statSync(new URL("../src/data/indonesia-map.json", import.meta.url)).size);
