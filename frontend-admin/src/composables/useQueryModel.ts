import { ref, computed, Ref, ComputedRef } from 'vue';

export interface QueryBuilderRule {
  identifier: string;
  operator: string;
  value: string | number;
  level: number;
  isGroup?: boolean;
  children?: QueryBuilderRule[];
}

export interface LevelOperator {
  identifier: string;
  level: number;
}

export interface QueryBuilderOutputObject {
  levelOperators: LevelOperator[];
  rules: QueryBuilderRule[];
}

export type QueryBuilderOutput = QueryBuilderOutputObject | QueryBuilderRule[] | unknown;

const NO_VALUE_OPERATORS = ['is_null', 'is_not_null'];

export interface UseQueryModelReturn {
  currentQuery: Ref<QueryBuilderOutputObject>;
  hasRules: ComputedRef<boolean>;
  rulesCount: ComputedRef<number>;
  isQueryValid: (query: QueryBuilderOutput) => boolean;
  countRules: (query: QueryBuilderOutput) => number;
  resetQuery: () => void;
  setQuery: (query: QueryBuilderOutput) => void;
  serialize: () => QueryBuilderOutputObject;
  normalizeQuery: (query: QueryBuilderOutput) => QueryBuilderOutputObject;
}

export function useQueryModel(initialQuery?: QueryBuilderOutput): UseQueryModelReturn {
  const currentQuery = ref<QueryBuilderOutputObject>({
    levelOperators: [{ identifier: 'AND', level: 0 }],
    rules: []
  });

  if (initialQuery) {
    currentQuery.value = normalizeQuery(initialQuery);
  }

  function normalizeQuery(query: QueryBuilderOutput): QueryBuilderOutputObject {
    if (!query || typeof query !== 'object') {
      return { levelOperators: [], rules: [] };
    }

    if (Array.isArray(query)) {
      return { levelOperators: [], rules: query as QueryBuilderRule[] };
    }

    const obj = query as QueryBuilderOutputObject;
    return {
      levelOperators: Array.isArray(obj.levelOperators) ? obj.levelOperators : [],
      rules: Array.isArray(obj.rules) ? obj.rules : []
    };
  }

  function hasCompleteRule(rules: QueryBuilderRule[]): boolean {
    for (const rule of rules) {
      if (rule.identifier && rule.operator) {
        const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
        if (!needsValue) return true;
        if (rule.value !== undefined && rule.value !== null && rule.value !== '') return true;
      }
      if (rule.isGroup && rule.children) {
        if (hasCompleteRule(rule.children)) return true;
      }
    }
    return false;
  }

  function countCompleteRules(rules: QueryBuilderRule[]): number {
    let count = 0;
    for (const rule of rules) {
      if (rule.identifier && rule.operator) {
        const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
        if (!needsValue || (rule.value !== undefined && rule.value !== null && rule.value !== '')) {
          count++;
        }
      }
      if (rule.isGroup && rule.children) {
        count += countCompleteRules(rule.children);
      }
    }
    return count;
  }

  const hasRules = computed<boolean>(() => {
    try {
      return isQueryValid(currentQuery.value);
    } catch {
      return false;
    }
  });

  const rulesCount = computed<number>(() => {
    try {
      return countRules(currentQuery.value);
    } catch {
      return 0;
    }
  });

  function isQueryValid(query: QueryBuilderOutput): boolean {
    const normalized = normalizeQuery(query);
    if (normalized.rules.length === 0) {
      return false;
    }
    return hasCompleteRule(normalized.rules);
  }

  function countRules(query: QueryBuilderOutput): number {
    const normalized = normalizeQuery(query);
    return countCompleteRules(normalized.rules);
  }

  function resetQuery(): void {
    currentQuery.value = {
      levelOperators: [{ identifier: 'AND', level: 0 }],
      rules: []
    };
  }

  function setQuery(query: QueryBuilderOutput): void {
    currentQuery.value = normalizeQuery(query);
  }

  function serialize(): QueryBuilderOutputObject {
    return { ...currentQuery.value };
  }

  return {
    currentQuery,
    hasRules,
    rulesCount,
    isQueryValid,
    countRules,
    resetQuery,
    setQuery,
    serialize,
    normalizeQuery
  };
}

export { NO_VALUE_OPERATORS };
