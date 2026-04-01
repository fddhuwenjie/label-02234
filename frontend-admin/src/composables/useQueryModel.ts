import { ref, computed, Ref } from 'vue';

export interface QueryBuilderRule {
  identifier: string;
  operator: string;
  value: string | number;
  level: number;
  isGroup?: boolean;
  children?: QueryBuilderRule[];
}

export interface LevelOperator {
  name?: string;
  identifier: string;
  level?: number;
}

export interface QueryBuilderOutputObject {
  levelOperators: LevelOperator[];
  rules: QueryBuilderRule[];
}

export type QueryBuilderOutput = QueryBuilderOutputObject | QueryBuilderRule[];

export interface FieldConfig {
  name: string;
  identifier: string;
  type: string;
  icon: string;
  placeholder: string;
  options?: Array<{ value: string; label: string }>;
  operators: string[];
}

export interface QueryBuilderConfig {
  levelOperators: LevelOperator[];
  ruleOperators: Array<{ name: string; identifier: string; hasInput: boolean }>;
  rules: FieldConfig[];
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

export function serializeQuery(query: QueryBuilderOutput): string {
  return JSON.stringify(query);
}

export function deserializeQuery(json: string): QueryBuilderOutputObject {
  try {
    const parsed = JSON.parse(json);
    return normalizeQuery(parsed);
  } catch {
    return createEmptyQuery();
  }
}

export function createEmptyQuery(): QueryBuilderOutputObject {
  return {
    levelOperators: [{ identifier: 'AND', level: 0 }],
    rules: []
  };
}

export function isQueryValid(query: QueryBuilderOutput): boolean {
  const normalized = normalizeQuery(query);
  if (normalized.rules.length === 0) {
    return false;
  }
  return hasCompleteRule(normalized.rules);
}

export function countRules(query: QueryBuilderOutput): number {
  const normalized = normalizeQuery(query);
  return countCompleteRules(normalized.rules);
}

export interface UseQueryModelReturn {
  currentQuery: Ref<QueryBuilderOutputObject>;
  hasRules: Ref<boolean>;
  rulesCount: Ref<number>;
  resetQuery: () => void;
  isValid: () => boolean;
  serialize: () => string;
  deserialize: (json: string) => void;
}

export function useQueryModel(): UseQueryModelReturn {
  const currentQuery = ref<QueryBuilderOutputObject>(createEmptyQuery());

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

  function resetQuery(): void {
    currentQuery.value = createEmptyQuery();
  }

  function isValid(): boolean {
    return isQueryValid(currentQuery.value);
  }

  function serialize(): string {
    return serializeQuery(currentQuery.value);
  }

  function deserialize(json: string): void {
    currentQuery.value = deserializeQuery(json);
  }

  return {
    currentQuery,
    hasRules,
    rulesCount,
    resetQuery,
    isValid,
    serialize,
    deserialize
  };
}
