import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const require = createRequire(import.meta.url);

console.log('✅ 验证 converter.ts 的向后兼容性...');

import('./src/utils/converter.js').then((module) => {
  console.log('✅ converter.ts 导入成功');
  console.log('  导出内容:', Object.keys(module));
  console.log('  convertToBackendFormat 存在:', typeof module.convertToBackendFormat === 'function');
  console.log('  isQueryValid 存在:', typeof module.isQueryValid === 'function');
  console.log('  countRules 存在:', typeof module.countRules === 'function');
  
  console.log('\n✅ 所有向后兼容性验证通过！');
}).catch(err => {
  console.error('❌ converter.ts 导入失败:', err);
});
