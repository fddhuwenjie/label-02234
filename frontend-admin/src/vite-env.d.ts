/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'vue3-advanced-query-builder' {
  import type { DefineComponent, Plugin } from 'vue'
  const AdvancedQueryBuilder: DefineComponent & Plugin
  export default AdvancedQueryBuilder
}
