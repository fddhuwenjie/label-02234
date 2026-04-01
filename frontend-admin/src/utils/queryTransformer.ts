import { operatorMapping } from '../config';
import type { QueryBuilderOutput, QueryBuilderRule, QueryBuilderOutputObject, LevelOperator } from '../composables/useQueryModel';

export interface BackendRule {
  field: string;
  operator: string;
  value: string | number | string[] | number[];
}

export interface BackendRuleGroup {
  combinator: 'and' | 'or';
  rules: (BackendRule | BackendRuleGroup)[];
}

export interface ErrorInfo {
  code?: number;
  message: string;
  detail?: string;
}

export interface ConvertSuccessResult {
  success: true;
  sql?: string;
  query?: object;
}

export interface ConvertErrorResult {
  success: false;
  error: ErrorInfo;
}

export type ConvertResult = ConvertSuccessResult | ConvertErrorResult;

export const ERROR_CODE_MAP: Readonly<Record<number, string>> = {
  1000: '服务器内部错误',
  1001: '请求参数验证失败',
  2001: '查询结构无效',
  2002: '无效的组合器（需为 AND/OR）',
  2003: '无效的操作符',
  2004: '无效的字段名',
  2005: '无效的字段值',
  2006: '查询嵌套层级过深',
  2007: '单组规则数量过多',
  2008: '查询条件不能为空',
  3001: 'SQL 转换失败',
  3002: 'ES DSL 转换失败',
  4001: '请求频率超限，请稍后重试',
  4002: '输入包含非法字符',
};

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

function processRuleValue(rule: QueryBuilderRule): { valid: boolean; value: string | number | string[] | number[] } {
  let value: string | number | string[] | number[] = rule.value;

  if (rule.operator === 'in' && typeof value === 'string') {
    const parts = value.split(',').map(v => v.trim()).filter(v => v);
    if (parts.length === 0) {
      return { valid: false, value: '' };
    }
    value = parts;
  }

  if (rule.operator === 'between' && typeof value === 'string') {
    const parts = value.split(',').map(v => v.trim()).filter(v => v);
    if (parts.length !== 2) {
      return { valid: false, value: '' };
    }
    value = parts;
  }

  return { valid: true, value };
}

function convertRules(
  rules: QueryBuilderRule[],
  levelOperators: LevelOperator[]
): (BackendRule | BackendRuleGroup)[] {
  const result: (BackendRule | BackendRuleGroup)[] = [];

  for (const rule of rules) {
    const isRealGroup = rule.isGroup && rule.children && rule.children.length > 0;

    if (isRealGroup) {
      if (rule.identifier && rule.operator) {
        const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
        if (!needsValue || (rule.value !== undefined && rule.value !== null && rule.value !== '')) {
          const backendOperator = operatorMapping[rule.operator] || rule.operator;
          const { valid, value } = processRuleValue(rule);
          if (valid) {
            result.push({
              field: rule.identifier,
              operator: backendOperator,
              value: needsValue ? value : ''
            });
          }
        }
      }

      const groupOperator = levelOperators.find(op => op.level === rule.level + 1);
      const groupCombinator = (groupOperator?.identifier?.toLowerCase() || 'and') as 'and' | 'or';
      const childRules = convertRules(rule.children || [], levelOperators);

      if (childRules.length > 0) {
        result.push({ combinator: groupCombinator, rules: childRules });
      }
    } else if (rule.identifier && rule.operator) {
      const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);

      if (needsValue && (rule.value === undefined || rule.value === null || rule.value === '')) {
        continue;
      }

      const backendOperator = operatorMapping[rule.operator] || rule.operator;
      const { valid, value } = processRuleValue(rule);

      if (!valid) {
        continue;
      }

      result.push({
        field: rule.identifier,
        operator: backendOperator,
        value: needsValue ? value : ''
      });
    }
  }

  return result;
}

export function convertToBackendFormat(query: QueryBuilderOutput): BackendRuleGroup {
  const normalized = normalizeQuery(query);

  const topLevelOperator = normalized.levelOperators.find(op => op.level === 0);
  const combinator = (topLevelOperator?.identifier?.toLowerCase() || 'and') as 'and' | 'or';
  const rules = convertRules(normalized.rules, normalized.levelOperators);

  return { combinator, rules };
}

export function getErrorMessage(code: number | undefined): string {
  if (code === undefined) return '未知错误';
  return ERROR_CODE_MAP[code] || '未知错误';
}

export async function convertQueryToSqlAndEs(query: QueryBuilderOutput): Promise<{
  sqlResult: string;
  esResult: object | null;
  errorInfo: ErrorInfo | null;
}> {
  const backendQuery = convertToBackendFormat(query);

  if (backendQuery.rules.length === 0) {
    return { sqlResult: '', esResult: null, errorInfo: null };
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

  let sqlResult = '';
  let esResult: object | null = null;
  let errorInfo: ErrorInfo | null = null;

  if (sqlData.success) {
    sqlResult = sqlData.sql;
  } else {
    const code = sqlData.error?.code;
    errorInfo = {
      code,
      message: ERROR_CODE_MAP[code] || sqlData.error?.message || '转换失败',
      detail: sqlData.error?.details,
    };
  }

  if (esData.success) {
    esResult = esData.query;
  }

  return { sqlResult, esResult, errorInfo };
}
