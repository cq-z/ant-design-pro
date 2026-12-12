import { PageContainer } from '@ant-design/pro-components';
import { useIntl } from '@umijs/max';
import { useCallback, useMemo } from 'react';
import AmisRenderer from '@/components/AmisRenderer';
// 引入即注册 pro-table-list 渲染器（项目原生的 ProTable 列表页）
import './renderers';
import { createTableListSchema } from './schema';

/**
 * `list/table-list` 查询表格。
 *
 * 页面内容全部由 amis 解析 schema 渲染，schema 里的 `pro-table-list`
 * 指向项目自己的 ProTable 实现。
 */
const TableList: React.FC = () => {
  const intl = useIntl();

  const t = useCallback(
    (id: string, defaultMessage: string) =>
      intl.formatMessage({ id, defaultMessage }),
    [intl],
  );

  const schema = useMemo(() => createTableListSchema(t), [t]);

  return (
    <PageContainer>
      <AmisRenderer schema={schema} session="table-list" />
    </PageContainer>
  );
};

export default TableList;
