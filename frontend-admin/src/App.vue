<script setup lang="ts">
import { ref, watch, computed, onErrorCaptured } from 'vue';
import { queryBuilderConfig } from './config';
import { convertToBackendFormat, isQueryValid, countRules } from './utils/converter';
import ResultPanel from './components/ResultPanel.vue';

// 初始化为符合组件期望的格式
const currentQuery = ref<any>({
  levelOperators: [
    { identifier: 'AND', level: 0 }
  ],
  rules: []
});
const sqlResult = ref('');
const esResult = ref<object | null>(null);
const loading = ref(false);
const error = ref('');
const componentError = ref(false);

// 捕获组件错误
onErrorCaptured((err) => {
  console.error('Query Builder Error:', err);
  componentError.value = true;
  return false;
});

const hasRules = computed(() => {
  try {
    return isQueryValid(currentQuery.value);
  } catch {
    return false;
  }
});
const rulesCount = computed(() => {
  try {
    return countRules(currentQuery.value);
  } catch {
    return 0;
  }
});

let debounceTimer: ReturnType<typeof setTimeout>;

async function convertQuery() {
  if (!hasRules.value) {
    sqlResult.value = '';
    esResult.value = null;
    error.value = '';
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const backendQuery = convertToBackendFormat(currentQuery.value);
    if (backendQuery.rules.length === 0) {
      sqlResult.value = '';
      esResult.value = null;
      loading.value = false;
      return;
    }
    const [sqlRes, esRes] = await Promise.all([
      fetch('/api/convert/sql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendQuery)
      }),
      fetch('/api/convert/es', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendQuery)
      })
    ]);
    const sqlData = await sqlRes.json();
    const esData = await esRes.json();
    if (sqlData.success) sqlResult.value = sqlData.sql;
    else error.value = sqlData.error?.message || '转换失败';
    if (esData.success) esResult.value = esData.query;
  } catch (e) {
    error.value = '网络错误';
  } finally {
    loading.value = false;
  }
}

watch(currentQuery, () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(convertQuery, 500);
}, { deep: true });

function resetQuery() {
  currentQuery.value = {
    levelOperators: [
      { identifier: 'AND', level: 0 }
    ],
    rules: []
  };
  sqlResult.value = '';
  esResult.value = null;
  error.value = '';
}
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <div class="brand">
          <div class="brand-logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg></div>
          <span class="brand-text">QueryBuilder</span>
        </div>
        <nav class="nav">
          <a href="/api-docs/" target="_blank" class="nav-item">文档</a>
          <button v-if="hasRules" @click="resetQuery" class="nav-item nav-danger">清空</button>
        </nav>
      </div>
    </header>

    <main class="main">
      <section class="hero">
        <h1>可视化查询构建器</h1>
        <p>构建复杂查询，实时转换 SQL / Elasticsearch DSL</p>
      </section>

      <div class="workspace">
        <div class="card card-builder">
          <div class="card-head">
            <div class="card-title"><span class="indicator green"></span>查询条件</div>
            <span v-if="rulesCount" class="count-badge">{{ rulesCount }}</span>
          </div>
          <div class="card-body">
            <div class="builder-container">
              <advanced-query-builder 
                :config="queryBuilderConfig"
                v-model="currentQuery"
              >
                <template #addRule>添加条件</template>
                <template #addGroup>+ 添加条件组</template>
                <template #removeRules>清空所有</template>
              </advanced-query-builder>
            </div>
          </div>
        </div>

        <div class="card card-result">
          <div class="card-head">
            <div class="card-title"><span class="indicator blue"></span>转换结果</div>
            <span v-if="loading" class="status-badge"><span class="spin"></span>处理中</span>
          </div>
          <div v-if="error" class="alert-error">{{ error }}</div>
          <ResultPanel :sql="sqlResult" :es-query="esResult" />
        </div>
      </div>
    </main>

    <footer class="footer">
      <span>Powered by</span>
      <a href="https://www.npmjs.com/package/vue3-advanced-query-builder" target="_blank">vue3-advanced-query-builder</a>
    </footer>
  </div>
</template>

<style src="vue3-advanced-query-builder/dist/styles.css"></style>

<style>
/* ========== 设计系统 ========== */
:root {
  /* 覆盖 vue3-advanced-query-builder 的 CSS 变量 */
  --border-color: #2a2a2a;
  --text-color: #fafafa;
  --background: #171717;
  --background-rgba: rgba(42, 42, 42, 0.5);
  --font-size: 14px;
  --border-radius: 8px;
  
  /* 应用设计系统变量 */
  --black: #000000;
  --gray-1: #0a0a0a;
  --gray-2: #0f0f0f;
  --gray-3: #171717;
  --gray-4: #1f1f1f;
  --gray-5: #2a2a2a;
  --gray-6: #3a3a3a;
  --gray-7: #4a4a4a;
  --gray-8: #6a6a6a;
  --gray-9: #8a8a8a;
  --white: #fafafa;
  --blue: #3b82f6;
  --blue-dim: rgba(59, 130, 246, 0.15);
  --green: #22c55e;
  --green-dim: rgba(34, 197, 94, 0.15);
  --red: #ef4444;
  --red-dim: rgba(239, 68, 68, 0.12);
  --purple: #a855f7;
  --purple-dim: rgba(168, 85, 247, 0.1);
  --radius: 12px;
  --radius-sm: 8px;
  --radius-xs: 6px;
  --shadow: 0 0 0 1px rgba(255,255,255,0.05), 0 2px 10px rgba(0,0,0,0.5);
  --font: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif;
}

/* ========== 基础 ========== */
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html { font-size: 16px; }
body { 
  font-family: var(--font); 
  background: var(--black); 
  color: var(--white); 
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
button { font: inherit; cursor: pointer; border: none; background: none; }

.app { min-height: 100vh; display: flex; flex-direction: column; }

/* ========== Header ========== */
.header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(24px) saturate(200%);
  border-bottom: 1px solid var(--gray-4);
}
.header-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 32px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.brand { display: flex; align-items: center; gap: 14px; }
.brand-logo {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, var(--blue), var(--purple));
  border-radius: 12px;
  display: grid;
  place-items: center;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}
.brand-logo svg { width: 22px; height: 22px; color: white; }
.brand-text { font-size: 20px; font-weight: 700; letter-spacing: -0.5px; }
.nav { display: flex; gap: 8px; }
.nav-item {
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-9);
  border-radius: var(--radius-sm);
  transition: all 0.2s;
}
.nav-item:hover { background: var(--gray-3); color: var(--white); }
.nav-danger:hover { background: var(--red-dim); color: var(--red); }

/* ========== Hero ========== */
.hero {
  text-align: center;
  padding: 72px 32px 48px;
}
.hero h1 {
  font-size: clamp(36px, 6vw, 56px);
  font-weight: 800;
  letter-spacing: -2px;
  background: linear-gradient(180deg, #ffffff 0%, #666666 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  line-height: 1.1;
}
.hero p {
  margin-top: 16px;
  font-size: 18px;
  color: var(--gray-8);
}

/* ========== Workspace ========== */
.main {
  flex: 1;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  padding: 0 32px 64px;
}
.workspace {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 28px;
}
@media (max-width: 1024px) { .workspace { grid-template-columns: 1fr; } }

/* ========== Card ========== */
.card {
  background: var(--gray-1);
  border: 1px solid var(--gray-4);
  border-radius: var(--radius);
  overflow: hidden;
}
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  background: linear-gradient(180deg, var(--gray-2), var(--gray-1));
  border-bottom: 1px solid var(--gray-4);
}
.card-title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  font-weight: 600;
}
.indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.indicator.green { background: var(--green); box-shadow: 0 0 12px var(--green); }
.indicator.blue { background: var(--blue); box-shadow: 0 0 12px var(--blue); }
.count-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 5px 12px;
  background: var(--blue);
  color: white;
  border-radius: 100px;
}
.status-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--gray-8);
}
.spin {
  width: 14px;
  height: 14px;
  border: 2px solid var(--gray-5);
  border-top-color: var(--blue);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.card-body { padding: 24px; }
.alert-error {
  margin: 20px 24px;
  padding: 14px 18px;
  background: var(--red-dim);
  border: 1px solid rgba(239, 68, 68, 0.25);
  border-radius: var(--radius-sm);
  color: var(--red);
  font-size: 14px;
}

/* ========== Footer ========== */
.footer {
  padding: 28px 32px;
  text-align: center;
  font-size: 14px;
  color: var(--gray-7);
  border-top: 1px solid var(--gray-4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.footer a { color: var(--gray-9); transition: color 0.2s; }
.footer a:hover { color: var(--blue); }
</style>

<style>
/* ==========================================================
   Query Builder 组件样式覆盖 - 顶级设计风格
   使用高优先级选择器覆盖组件默认样式
   ========================================================== */

.builder-container {
  min-height: 320px;
}

/* ===== 全局字体覆盖 ===== */
.builder-container .qb-container,
.builder-container .qb-container * {
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', sans-serif !important;
  color: #fafafa !important;
}

/* ===== 主容器 ===== */
.builder-container .qb-container {
  background: linear-gradient(180deg, #0f0f0f, #0a0a0a) !important;
  border: 1px solid #1f1f1f !important;
  border-radius: 12px !important;
  padding: 24px !important;
  box-shadow: 0 0 0 1px rgba(255,255,255,0.05), 0 2px 10px rgba(0,0,0,0.5) !important;
}

/* ===== 规则容器 ===== */
.builder-container .qb-rules-container {
  display: flex !important;
  flex-direction: column !important;
  gap: 16px !important;
  margin-bottom: 20px !important;
}

/* ===== 规则行 ===== */
.builder-container .qb-rule {
  display: flex !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  gap: 0 !important;
  background: #171717 !important;
  border: 1px solid #2a2a2a !important;
  border-radius: 10px !important;
  padding: 14px 18px !important;
  margin: 0 0 4px 0 !important;
  transition: all 0.2s ease !important;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15) !important;
  overflow: hidden !important;
}

.builder-container .qb-rule:hover {
  border-color: #3a3a3a !important;
  background: #1f1f1f !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25) !important;
}

/* ===== 规则名称标签 ===== */
.builder-container .qb-rule-name {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(168, 85, 247, 0.1)) !important;
  border: 1px solid rgba(59, 130, 246, 0.3) !important;
  border-radius: 8px !important;
  padding: 10px 16px !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  color: #fafafa !important;
}

/* ===== 操作符选择区域 ===== */
.builder-container .qb-rule-operator {
  width: auto !important;
}

.builder-container .qb-rule-operator select {
  width: auto !important;
  min-width: 100px !important;
}

/* ===== 规则容器（输入区域） ===== */
.builder-container .qb-rule-container {
  flex: 1 1 0 !important;
  min-width: 0 !important;
  justify-content: flex-start !important;
}

/* ===== 下拉框 ===== */
.builder-container .qb-container select,
.builder-container .qb-select {
  appearance: none !important;
  -webkit-appearance: none !important;
  background-color: #0f0f0f !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236a6a6a' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: right 12px center !important;
  background-size: 14px !important;
  border: 1px solid #2a2a2a !important;
  border-radius: 8px !important;
  color: #fafafa !important;
  padding: 12px 40px 12px 14px !important;
  font-size: 14px !important;
  font-weight: 500 !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
}

.builder-container .qb-container select:hover,
.builder-container .qb-select:hover {
  border-color: #3a3a3a !important;
  background-color: #171717 !important;
}

.builder-container .qb-container select:focus,
.builder-container .qb-select:focus {
  outline: none !important;
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2) !important;
}

/* ===== 输入框 ===== */
.builder-container .qb-container input,
.builder-container .qb-input {
  background: #0f0f0f !important;
  border: 1px solid #2a2a2a !important;
  border-radius: 8px !important;
  color: #fafafa !important;
  padding: 12px 14px !important;
  font-size: 14px !important;
  min-width: 80px !important;
  width: 100% !important;
  transition: all 0.15s ease !important;
}

.builder-container .qb-container input:hover,
.builder-container .qb-input:hover {
  border-color: #3a3a3a !important;
  background: #171717 !important;
}

.builder-container .qb-container input:focus,
.builder-container .qb-input:focus {
  outline: none !important;
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2) !important;
}

.builder-container .qb-container input::placeholder {
  color: #4a4a4a !important;
}

/* ===== 按钮通用样式 ===== */
.builder-container .qb-container button,
.builder-container .qb-btn {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  padding: 12px 18px !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  background: #171717 !important;
  border: 1px solid #2a2a2a !important;
  border-radius: 8px !important;
  color: #8a8a8a !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  white-space: nowrap !important;
}

.builder-container .qb-container button:hover,
.builder-container .qb-btn:hover {
  background: #1f1f1f !important;
  border-color: #3a3a3a !important;
  color: #fafafa !important;
}

/* ===== 操作按钮区域 ===== */
.builder-container .qb-actions {
  margin-left: 0 !important;
  margin-top: 16px !important;
  padding-top: 16px !important;
  border-top: 1px solid #1f1f1f !important;
  display: flex !important;
  gap: 12px !important;
  flex-wrap: wrap !important;
}

.builder-container .qb-actions__add-rule {
  gap: 12px !important;
}

.builder-container .qb-actions__add-rule-rule,
.builder-container .qb-actions__add-rule-group {
  width: auto !important;
}

.builder-container .qb-actions__add-rule-rule select {
  width: auto !important;
  min-width: 140px !important;
}

/* ===== 添加规则按钮 - 绿色主题 ===== */
.builder-container .qb-actions button {
  background: rgba(34, 197, 94, 0.12) !important;
  border: 1px solid rgba(34, 197, 94, 0.35) !important;
  color: #22c55e !important;
}

.builder-container .qb-actions button:hover {
  background: rgba(34, 197, 94, 0.2) !important;
  border-color: #22c55e !important;
  box-shadow: 0 0 16px rgba(34, 197, 94, 0.15) !important;
}

/* ===== 删除按钮 ===== */
.builder-container .qb-rule-actions {
  margin-left: auto !important;
  flex-shrink: 0 !important;
  display: flex !important;
  align-items: center !important;
  align-self: center !important;
}

.builder-container .qb-rule-actions button,
.builder-container .qb-rule-actions--delete {
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  padding: 0 !important;
  background: rgba(239, 68, 68, 0.1) !important;
  border: 1px solid rgba(239, 68, 68, 0.25) !important;
  border-radius: 8px !important;
  color: #ef4444 !important;
  opacity: 1 !important;
  transition: all 0.15s ease !important;
  font-size: 0 !important;
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  vertical-align: middle !important;
  align-self: center !important;
}

.builder-container .qb-rule-actions button::after,
.builder-container .qb-rule-actions--delete::after {
  content: '✕' !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  color: #ef4444 !important;
  line-height: 1 !important;
  position: absolute !important;
  top: 50% !important;
  left: 50% !important;
  transform: translate(-50%, -50%) !important;
}

.builder-container .qb-rule-actions button:hover,
.builder-container .qb-rule-actions--delete:hover {
  background: rgba(239, 68, 68, 0.2) !important;
  border-color: rgba(239, 68, 68, 0.5) !important;
  box-shadow: 0 0 12px rgba(239, 68, 68, 0.15) !important;
}

.builder-container .qb-rule-actions button:hover::after,
.builder-container .qb-rule-actions--delete:hover::after {
  color: #f87171 !important;
}

/* ===== 嵌套组 ===== */
.builder-container .qb-item__group {
  background: rgba(168, 85, 247, 0.06) !important;
  border: 1px dashed rgba(168, 85, 247, 0.3) !important;
  border-radius: 12px !important;
  margin-left: 0 !important;
  margin-top: 16px !important;
  padding: 20px !important;
}

.builder-container .qb-item__group:hover {
  border-color: rgba(168, 85, 247, 0.5) !important;
}

.builder-container .qb-item__group > .qb-rule {
  margin-left: 0 !important;
}

.builder-container .qb-item__group > .qb-rule .qb-rule-operator {
  position: relative !important;
  left: auto !important;
}

/* ===== 拖拽手柄 - 隐藏以保持左右对称 ===== */
.builder-container .qb-rule-handle {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  overflow: hidden !important;
}

/* ===== 移动端适配 ===== */
@media (max-width: 768px) {
  .header-inner { padding: 0 20px; height: 56px; }
  .brand-logo { width: 36px; height: 36px; }
  .brand-text { font-size: 18px; }
  .hero { padding: 48px 20px 36px; }
  .hero h1 { font-size: 32px; }
  .main { padding: 0 20px 48px; }
  .card-head { padding: 16px 20px; }
  .card-body { padding: 20px; }
  
  .builder-container .qb-rule {
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 10px !important;
    padding: 14px !important;
  }
  
  .builder-container .qb-rule-operator {
    width: 100% !important;
  }
  
  .builder-container .qb-rule-container {
    width: 100% !important;
  }
  
  .builder-container .qb-container select,
  .builder-container .qb-container input {
    width: 100% !important;
    min-width: 100% !important;
  }
  
  .builder-container .qb-actions {
    flex-direction: column !important;
  }
  
  .builder-container .qb-actions button {
    width: 100% !important;
  }
  
  .builder-container .qb-item__group {
    padding: 14px !important;
  }
}
</style>
