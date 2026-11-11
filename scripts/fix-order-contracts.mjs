import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";

// After Docusaurus generates files, copy our custom contracts over the auto-generated ones
const sourceDir = "docs/openapi/order/contracts";
const destDirs = [
  "docs/openapi/order/contracts",
  "i18n/en/docusaurus-plugin-content-docs/current/openapi/order/contracts"
];

console.log("Ensuring custom order contracts are in place...");

// Copy PT contracts
const ptFiles = readdirSync(sourceDir).filter(f => f.endsWith('.api.mdx'));
ptFiles.forEach(file => {
  const src = join(sourceDir, file);
  const dst = join("docs/openapi/order/contracts", file);
  copyFileSync(src, dst);
  console.log(`✓ ${file}`);
});

// Copy EN contracts
ptFiles.forEach(file => {
  const src = join(sourceDir, file);
  const enDir = "i18n/en/docusaurus-plugin-content-docs/current/openapi/order/contracts";
  mkdirSync(enDir, { recursive: true });
  const dst = join(enDir, file);
  copyFileSync(src, dst);
});

console.log("✅ Order contracts are correct!");
