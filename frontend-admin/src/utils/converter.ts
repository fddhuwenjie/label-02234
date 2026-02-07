import { operatorMapping } from '../config';

interface QueryBuilderRule {
  identifier: string;
  operator: string;
  value: string | number;
  level: number;
  isGroup?: boolean;
  children?: QueryBuilderRule[];
}

interface QueryBuilderOutput {
  levelOperators: Array<{ identifier: string; level: number }>;
  rules: QueryBuilderRule[];
}

interface BackendRule {
  field: string;
  operator: string;
  value: string | number | string[] | number[];
}

interface BackendRuleGroup {
  combinator: 'and' | 'or';
  rules: (BackendRule | BackendRuleGroup)[];
}

// 不需要值的操作符
const NO_VALUE_OPERATORS = ['is_null', 'is_not_null'];

/**
 * 将 vue3-advanced-query-builder 的输出转换为后端 API 格式
 */
export function convertToBackendFormat(query: QueryBuilderOutput): BackendRuleGroup {
  const topLevelOperator = query.levelOperators.find(op => op.level === 0);
  const combinator = (topLevelOperator?.identifier?.toLowerCase() || 'and') as 'and' | 'or';
  const rules = convertRules(query.rules, query.levelOperators);
  
  return { combinator, rules };
}

/**
 * 递归转换规则列表
 */
function convertRules(
  rules: QueryBuilderRule[], 
  levelOperators: Array<{ identifier: string; level: number }>
): (BackendRule | BackendRuleGroup)[] {
  const result: (BackendRule | BackendRuleGroup)[] = [];
  
  for (const rule of rules) {
    if (rule.isGroup && rule.children && rule.children.length > 0) {
      const groupOperator = levelOperators.find(op => op.level === rule.level + 1);
      const groupCombinator = (groupOperator?.identifier?.toLowerCase() || 'and') as 'and' | 'or';
      const childRules = convertRules(rule.children, levelOperators);
      
      if (childRules.length > 0) {
        result.push({ combinator: groupCombinator, rules: childRules });
      }
    } else if (!rule.isGroup && rule.identifier && rule.operator) {
      // 只处理有完整数据的规则
      const backendOperator = operatorMapping[rule.operator] || rule.operator;
      
      // 检查是否需要值
      const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
      
      // 如果需要值但值为空，跳过这条规则
      if (needsValue && (rule.value === undefined || rule.value === null || rule.value === '')) {
        continue;
      }
      
      let value = rule.value;
      
      // 处理 in 操作符
      if (rule.operator === 'in' && typeof value === 'string') {
        value = value.split(',').map(v => v.trim()).filter(v => v) as any;
        if ((value as string[]).length === 0) continue;
      }
      
      // 处理 between 操作符
      if (rule.operator === 'between' && typeof value === 'string') {
        const parts = value.split(',').map(v => v.trim()).filter(v => v);
        if (parts.length !== 2) continue;
        value = parts as any;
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

/**
 * 检查查询是否有效（至少有一个完整的规则）
 */
export function isQueryValid(query: QueryBuilderOutput): boolean {
  if (!query || !query.rules || query.rules.length === 0) {
    return false;
  }
  
  return hasCompleteRule(query.rules);
}

function hasCompleteRule(rules: QueryBuilderRule[]): boolean {
  for (const rule of rules) {
    if (rule.isGroup && rule.children) {
      if (hasCompleteRule(rule.children)) return true;
    } else if (!rule.isGroup && rule.identifier && rule.operator) {
      const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
      if (!needsValue) return true;
      if (rule.value !== undefined && rule.value !== null && rule.value !== '') return true;
    }
  }
  return false;
}

/**
 * 统计完整规则数量
 */
export function countRules(query: QueryBuilderOutput): number {
  if (!query || !query.rules) return 0;
  return countCompleteRules(query.rules);
}

function countCompleteRules(rules: QueryBuilderRule[]): number {
  let count = 0;
  for (const rule of rules) {
    if (rule.isGroup && rule.children) {
      count += countCompleteRules(rule.children);
    } else if (!rule.isGroup && rule.identifier && rule.operator) {
      const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);
      if (!needsValue || (rule.value !== undefined && rule.value !== null && rule.value !== '')) {
        count++;
      }
    }
  }
  return count;
}
