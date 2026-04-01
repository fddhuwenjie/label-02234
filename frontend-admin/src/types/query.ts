export interface LevelOperator {
  identifier: string;
  level: number;
}

export interface QueryBuilderRule {
  identifier: string;
  operator: string;
  value: string | number;
  level: number;
  isGroup?: boolean;
  children?: QueryBuilderRule[];
}

export interface QueryBuilderOutputObject {
  levelOperators: LevelOperator[];
  rules: QueryBuilderRule[];
}

export type QueryBuilderOutput = QueryBuilderOutputObject | QueryBuilderRule[];

export interface BackendRule {
  field: string;
  operator: string;
  value: string | number | string[] | number[];
}

export interface BackendRuleGroup {
  combinator: 'and' | 'or';
  rules: (BackendRule | BackendRuleGroup)[];
}

export interface QueryConfig {
  levelOperators: Array<{ name: string; identifier: string }>;
  ruleOperators: Array<{ name: string; identifier: string; hasInput: boolean }>;
  rules: Array<{
    name: string;
    identifier: string;
    type: string;
    icon: string;
    placeholder: string;
    options?: Array<{ value: string; label: string }>;
    operators: string[];
  }>;
}

export interface ConvertResult {
  sql: string;
  esQuery: object | null;
}

export interface ErrorInfo {
  code?: number;
  message: string;
  detail?: string;
}
