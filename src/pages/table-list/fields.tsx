import type { ProColumns } from '@ant-design/pro-components';
import {
  ProFormDateTimePicker,
  ProFormDigit,
  ProFormRadio,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { type FormInstance, Input } from 'antd';
import type { ReactNode } from 'react';

/**
 * 表单字段的声明式描述。
 *
 * `list/table-list` 的查询区、新建弹窗、编辑步骤表单全部由这份描述生成，
 * 渲染侧只负责把 `type` 映射到项目自己的 ProForm / antd 控件，不含任何业务字段。
 */
export type FieldType =
  | 'text'
  | 'password'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'dateTime'
  | 'digit';

export interface FieldOption {
  label: string;
  value: string | number;
  /** 状态徽标的语义色，仅状态列使用 */
  status?: 'Default' | 'Processing' | 'Success' | 'Error';
}

/** 受控于其它字段的条件分支，用来表达「状态=关闭时不显示时间」「状态=异常时改成输入框」这类规则 */
export interface FieldCase {
  /** 依赖的字段名 */
  field: string;
  /** 命中的值；省略表示「有值即命中」 */
  equals?: string | number | Array<string | number>;
  /** 命中后直接隐藏该字段 */
  hidden?: boolean;
  /** 命中后替换控件类型 / placeholder */
  overrides?: {
    type?: FieldType;
    placeholder?: string;
  };
}

export interface FieldDef {
  name: string;
  /** 省略则渲染成无 label 的控件（新建弹窗沿用原页面的紧凑布局） */
  label?: string;
  /** 默认 text */
  type?: FieldType;
  placeholder?: string;
  required?: boolean;
  /** 最小长度 / 最小值 */
  min?: number;
  /** 校验失败提示 */
  message?: string;
  width?: 'sm' | 'md' | 'lg' | 'xl';
  options?: FieldOption[];
  initialValue?: unknown;
  cases?: FieldCase[];
}

/** 把 schema 的 options 转成 ProForm / ProTable 都认的 valueEnum */
export function toValueEnum(options: FieldOption[] = []) {
  return Object.fromEntries(
    options.map(({ label, value, status }) => [
      value,
      status ? { text: label, status } : { text: label },
    ]),
  );
}

/** 把 schema 的 required / min 转成 antd 校验规则 */
export function toRules(def: FieldDef) {
  if (!def.required && def.min === undefined) return undefined;

  return [
    {
      ...(def.required ? { required: true } : {}),
      ...(def.min !== undefined ? { min: def.min } : {}),
      ...(def.message ? { message: def.message } : {}),
    },
  ];
}

/**
 * 渲染一个表单字段，用于新建弹窗与编辑步骤表单。
 */
export function renderFormField(def: FieldDef): ReactNode {
  // 只把 schema 明确写了的属性传给控件：显式传 undefined 会让 ProForm
  // 在重渲染时把字段值重置掉（第三步时间选择后校验仍报「必填」就是这个问题）
  const common = {
    key: def.name,
    name: def.name,
    label: def.label,
    width: def.width ?? 'md',
    ...(def.placeholder ? { placeholder: def.placeholder } : {}),
    ...(toRules(def) ? { rules: toRules(def) } : {}),
    ...(def.initialValue !== undefined
      ? { initialValue: def.initialValue }
      : {}),
  };

  switch (def.type) {
    case 'password':
      return <ProFormText.Password {...common} key={def.name} />;
    case 'textarea':
      return <ProFormTextArea {...common} key={def.name} />;
    case 'select':
      return <ProFormSelect {...common} key={def.name} options={def.options} />;
    case 'radio':
      return (
        <ProFormRadio.Group {...common} key={def.name} options={def.options} />
      );
    case 'dateTime':
      return <ProFormDateTimePicker {...common} key={def.name} />;
    case 'digit':
      return <ProFormDigit {...common} key={def.name} />;
    default:
      return <ProFormText {...common} key={def.name} />;
  }
}

// 本项目使用的 pro-components 版本用 columns[].search 控制「是否出现在查询区」，
// valueType 需保持为字面量联合，避免被推断成 string。
const VALUE_TYPE: Record<
  FieldType,
  ProColumns<Record<string, any>>['valueType']
> = {
  text: 'text',
  password: 'password',
  textarea: 'textarea',
  select: 'select',
  radio: 'radio',
  dateTime: 'dateTime',
  digit: 'digit',
};

function matchCase(def: FieldDef, form: FormInstance) {
  return def.cases?.find((item) => {
    const value = form.getFieldValue(item.field);
    if (item.equals === undefined) return value !== undefined && value !== null;
    const expected = Array.isArray(item.equals) ? item.equals : [item.equals];
    return expected.map(String).includes(String(value ?? ''));
  });
}

/**
 * 条件命中的字段：把 ProColumns 给的控件 props 换成本地 antd 控件。
 * 目前只覆盖「文本输入」这一种替换（异常原因输入框），其余分支继续走默认控件或隐藏。
 */
function renderCaseControl(
  def: FieldDef,
  item: FieldCase,
  props: Record<string, unknown>,
): ReactNode | undefined {
  const type = item.overrides?.type ?? def.type;
  if (type === 'text' || type === 'password') {
    return (
      <Input
        {...props}
        placeholder={item.overrides?.placeholder ?? def.placeholder}
      />
    );
  }
  return undefined;
}

/**
 * 渲染一个查询字段（ProTable 的搜索表单由 columns 生成，
 * 因此这里把 field 描述转成一条只出现在搜索区的 ProColumns）。
 */
export function toSearchColumn<
  T extends Record<string, any> = Record<string, any>,
>(def: FieldDef): ProColumns<T> {
  const column: ProColumns<T> = {
    title: def.label ?? def.name,
    dataIndex: def.name,
    hideInTable: true,
    valueType: VALUE_TYPE[def.type ?? 'text'],
    valueEnum: def.options ? toValueEnum(def.options) : undefined,
    formItemProps: toRules(def) ? { rules: toRules(def) } : undefined,
    fieldProps: def.placeholder ? { placeholder: def.placeholder } : undefined,
  };

  if (def.cases?.length) {
    column.formItemRender = ((_schema, config, form) => {
      const hit = matchCase(def, form);
      if (!hit) return config.defaultRender(_schema);
      if (hit.hidden) return false;
      return (
        renderCaseControl(
          def,
          hit,
          config as unknown as Record<string, unknown>,
        ) ?? config.defaultRender(_schema)
      );
    }) as ProColumns<T>['formItemRender'];
  }

  return column;
}
