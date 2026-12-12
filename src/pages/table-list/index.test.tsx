import { describe, expect, it } from 'vitest';
import { createTableListSchema } from './schema';

/** 用默认文案取代 intl，方便断言 schema 的结构 */
const t = (_id: string, defaultMessage: string) => defaultMessage;

describe('createTableListSchema', () => {
  const schema = createTableListSchema(t);

  it('declares the list source and row key', () => {
    expect(schema.type).toBe('pro-table-list');
    expect(schema.api).toBe('/api/rule');
    expect(schema.rowKey).toBe('key');
  });

  it('declares table columns in order', () => {
    expect(schema.columns.map((column) => column.name)).toEqual([
      'name',
      'desc',
      'callNo',
      'status',
      'updatedAt',
      'option',
    ]);
    expect(schema.columns.map((column) => column.title)).toEqual([
      'Rule name',
      'Description',
      'Number of service calls',
      'Status',
      'Last scheduled time',
      'Operating',
    ]);
  });

  it('declares search fields with conditional rules', () => {
    expect(schema.search.fields).toHaveLength(5);
    expect(schema.search.fields.map((field) => field.name)).toEqual([
      'name',
      'desc',
      'callNo',
      'status',
      'updatedAt',
    ]);
    expect(schema.search.fields[4].cases).toHaveLength(2);
  });

  it('declares create form fields and messages', () => {
    expect(schema.create?.fields).toHaveLength(2);
    expect(schema.create?.fields[0]).toMatchObject({
      name: 'name',
      required: true,
    });
    expect(schema.create?.successMessage).toBe('Added successfully');
  });

  it('declares edit steps', () => {
    expect(schema.edit?.steps).toHaveLength(3);
    expect(schema.edit?.steps.map((step) => step.title)).toEqual([
      '基本信息',
      '配置规则属性',
      '设定调度周期',
    ]);
  });

  it('declares detail and selection config', () => {
    expect(schema.detail).toMatchObject({
      enabled: true,
      titleField: 'name',
      fields: ['name', 'desc', 'callNo', 'status', 'updatedAt'],
    });
    expect(schema.selection?.actions?.map((action) => action.action)).toEqual([
      'delete',
      'noop',
    ]);
  });
});
