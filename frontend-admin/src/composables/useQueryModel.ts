import { ref, computed, type Ref, type ComputedRef } from 'vue';
import type { LevelOperator, QueryBuilderRule, QueryBuilderOutput, QueryBuilderOutputObject } from '../types/query';

export interface UseQueryModelReturn {
  currentQuery: Ref<QueryBuilderOutputObject>;
  hasRules: ComputedRef<boolean>;
  rulesCount: ComputedRef<number>;
  isQueryValid: (query: QueryBuilderOutput) => boolean;
  countRules: (query: QueryBuilderOutput) => number;
  resetQuery: () => void;
  serialize: () => string;
  deserialize: (jsonString: string) => void;
  getQueryRef: () => Ref<QueryBuilderOutputObject>;
}

const NO_VALUE_OPERATORS = ['is_null', 'is_not_null'];

function normalizeQuery(query: QueryBuilderOutput): QueryBuilderOutputObject {
  if (!query || typeof query !== 'object') {
    return { levelOperators: [], rules: [] };
  }

  if (Array.isArray(query)) {
    return { levelOperators: [], rules: query };
  }

  return {
    levelOperators: Array.isArray(query.levelOperators) ? query.levelOperators : [],
    rules: Array.isArray(query.rules) ? query.rules : []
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

export function useQueryModel(): UseQueryModelReturn {
  const currentQuery = ref<QueryBuilderOutputObject>({
    levelOperators: [{ identifier: 'AND', level: 0 }],
    rules: []
  });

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

  function serialize(): string {
    return JSON.stringify(currentQuery.value);
  }

  function deserialize(jsonString: string): void {
    try {
      const parsed = JSON.parse(jsonString);
      currentQuery.value = normalizeQuery(parsed);
    } catch {
      resetQuery();
    }
  }

  function getQueryRef(): Ref<QueryBuilderOutputObject> {
    return currentQuery;
  }

  return {
    currentQuery,
    hasRules,
    rulesCount,
    isQueryValid,
    countRules,
    resetQuery,
    serialize,
    deserialize,
    getQueryRef
  };
}
