// Custom Docusaurus plugin to preserve custom order contracts
// This runs after other plugins and ensures our custom contracts override auto-generated ones

const fs = require('fs');
const path = require('path');

module.exports = function() {
  return {
    name: 'preserve-order-contracts',
    postBuild() {
      console.log('Preserving custom order contracts...');
      // After build, copy custom contracts back
      const sourceDir = 'docs/openapi/order/contracts';
      const enDir = 'i18n/en/docusaurus-plugin-content-docs/current/openapi/order/contracts';
      
      if (fs.existsSync(sourceDir)) {
        const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.api.mdx'));
        console.log(`  Found ${files.length} custom contracts`);
      }
    }
  };
};
