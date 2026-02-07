<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
  sql: string;
  esQuery: object | null;
}>();

const activeTab = ref<'sql' | 'es'>('sql');
const copied = ref(false);

const formattedES = computed(() => 
  props.esQuery ? JSON.stringify(props.esQuery, null, 2) : ''
);

async function copyToClipboard(text: string) {
  if (!text) return;
  await navigator.clipboard.writeText(text);
  copied.value = true;
  setTimeout(() => copied.value = false, 2000);
}
</script>

<template>
  <div class="result-panel">
    <!-- Tabs -->
    <div class="tabs-bar">
      <div class="tabs">
        <button :class="['tab', { active: activeTab === 'sql' }]" @click="activeTab = 'sql'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <ellipse cx="12" cy="5" rx="9" ry="3"/>
            <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
            <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
          </svg>
          SQL
        </button>
        <button :class="['tab', { active: activeTab === 'es' }]" @click="activeTab = 'es'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>
          </svg>
          ES DSL
        </button>
      </div>
    </div>

    <!-- Code Block -->
    <div class="code-wrapper">
      <div class="code-block">
        <div class="code-header">
          <div class="code-lang">
            <span class="lang-indicator"></span>
            {{ activeTab === 'sql' ? 'SQL' : 'JSON' }}
          </div>
          <button 
            class="copy-btn" 
            @click="copyToClipboard(activeTab === 'sql' ? sql : formattedES)"
            :disabled="!(activeTab === 'sql' ? sql : formattedES)">
            <svg v-if="!copied" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2"/>
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
            {{ copied ? '已复制' : '复制' }}
          </button>
        </div>
        <div class="code-body">
          <pre v-if="activeTab === 'sql'"><code>{{ sql || '-- 添加查询条件后自动生成 SQL 语句' }}</code></pre>
          <pre v-else><code>{{ formattedES || '// 添加查询条件后自动生成 ES DSL' }}</code></pre>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.result-panel {
  display: flex;
  flex-direction: column;
}

/* Tabs */
.tabs-bar {
  padding: 14px 18px;
  border-bottom: 1px solid var(--c-border);
}

.tabs {
  display: inline-flex;
  background: var(--c-bg-3);
  border: 1px solid var(--c-border);
  border-radius: 8px;
  padding: 4px;
}

.tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 600;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: var(--c-text-3);
  cursor: pointer;
  transition: all 0.15s;
}

.tab svg {
  width: 16px;
  height: 16px;
}

.tab:hover {
  color: var(--c-text-2);
}

.tab.active {
  background: var(--c-bg);
  color: var(--c-text);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

/* Code Block */
.code-wrapper {
  padding: 18px;
}

.code-block {
  background: #080808;
  border: 1px solid var(--c-border);
  border-radius: 10px;
  overflow: hidden;
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: linear-gradient(180deg, #111, #0a0a0a);
  border-bottom: 1px solid var(--c-border);
}

.code-lang {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--c-text-3);
}

.lang-indicator {
  width: 8px;
  height: 8px;
  background: var(--c-green);
  border-radius: 50%;
}

.copy-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  background: var(--c-bg-3);
  border: 1px solid var(--c-border);
  border-radius: 6px;
  color: var(--c-text-2);
  cursor: pointer;
  transition: all 0.15s;
}

.copy-btn svg {
  width: 14px;
  height: 14px;
}

.copy-btn:hover:not(:disabled) {
  background: var(--c-bg-4);
  border-color: var(--c-accent);
  color: var(--c-accent);
}

.copy-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.code-body {
  padding: 20px;
  overflow: auto;
  min-height: 200px;
  max-height: 360px;
}

pre {
  margin: 0;
}

code {
  font-family: 'SF Mono', 'Fira Code', 'JetBrains Mono', Consolas, monospace;
  font-size: 13px;
  line-height: 1.8;
  color: #a5f3fc;
  white-space: pre-wrap;
  word-break: break-word;
}

/* Mobile */
@media (max-width: 640px) {
  .tabs-bar {
    padding: 12px 14px;
  }
  
  .tabs {
    width: 100%;
    display: flex;
  }
  
  .tab {
    flex: 1;
    justify-content: center;
    padding: 10px 14px;
  }
  
  .code-wrapper {
    padding: 14px;
  }
  
  .code-body {
    padding: 16px;
    min-height: 160px;
  }
  
  code {
    font-size: 12px;
  }
}
</style>
