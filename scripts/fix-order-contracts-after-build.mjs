import { copyFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";

console.log("📋 Ensuring custom order contracts override auto-generated ones...");

const sourceDir = "docs/openapi/order/contracts";
const enDir = "i18n/en/docusaurus-plugin-content-docs/current/openapi/order/contracts";

// Get all .api.mdx files from source
const files = readdirSync(sourceDir).filter(f => f.endsWith('.api.mdx'));

console.log(`Found ${files.length} custom contracts\n`);

// Copy PT contracts (they should already be in place, but ensure)
files.forEach(file => {
  const src = join(sourceDir, file);
  const dst = join("docs/openapi/order/contracts", file);
  copyFileSync(src, dst);
  console.log(`✓ PT: ${file}`);
});

// Copy EN contracts
mkdirSync(enDir, { recursive: true });
files.forEach(file => {
  const src = join(sourceDir, file);
  const dst = join(enDir, file);
  copyFileSync(src, dst);
  console.log(`✓ EN: ${file}`);
});

console.log("\n✅ Custom order contracts are in place!");
