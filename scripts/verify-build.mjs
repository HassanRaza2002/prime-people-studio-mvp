import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceExtensions = new Set([".js", ".css", ".html"]);
const localAssetPattern = /["'`](\.{1,2}\/Assets\/[^"'`]+?)["'`]|url\(["']?(\.{1,2}\/Assets\/[^"')]+)["']?\)/g;

const files = collectFiles(root).filter((file) => sourceExtensions.has(extname(file)));
const jsFiles = files.filter((file) => extname(file) === ".js");

for (const file of jsFiles) {
  execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
}

const missingAssets = [];
for (const file of files) {
  const content = readFileSync(file, "utf8");
  for (const match of content.matchAll(localAssetPattern)) {
    const assetPath = match[1] || match[2];
    const cleanAssetPath = assetPath.split("#")[0].split("?")[0];
    const decodedAssetPath = decodeURI(cleanAssetPath);
    const absoluteAssetPath = decodedAssetPath.startsWith("./Assets/")
      ? resolve(root, decodedAssetPath)
      : resolve(dirname(file), decodedAssetPath);
    if (!existsSync(absoluteAssetPath)) {
      missingAssets.push(`${relative(file)} -> ${cleanAssetPath}`);
    }
  }
}

if (!existsSync(join(root, "index.html"))) {
  throw new Error("index.html is missing.");
}

if (!existsSync(join(root, "Assets"))) {
  throw new Error("Assets folder is missing.");
}

if (missingAssets.length > 0) {
  console.error("Missing static assets:");
  for (const item of missingAssets) console.error(`- ${item}`);
  process.exit(1);
}

console.log(`Verified ${jsFiles.length} JavaScript files and production asset paths.`);

function collectFiles(directory) {
  const ignored = new Set([".git", "node_modules", ".vercel"]);
  return readdirSync(directory).flatMap((entry) => {
    if (ignored.has(entry)) return [];
    const fullPath = join(directory, entry);
    const stats = statSync(fullPath);
    return stats.isDirectory() ? collectFiles(fullPath) : [fullPath];
  });
}

function relative(file) {
  return file.replace(`${root}\\`, "").replaceAll("\\", "/");
}
