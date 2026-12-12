import {
  type ActionType,
  FooterToolbar,
  type ProColumns,
  ProDescriptions,
  type ProDescriptionsItemProps,
  ProTable,
} from '@ant-design/pro-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormattedMessage, request } from '@umijs/max';
import { Button, Modal, message } from 'antd';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { registerAmisComponent } from '@/components/AmisRenderer/register';
import { removeRule } from '@/services/ant-design-pro/api';
import { toSearchColumn, toValueEnum } from './fields';
import { SchemaCreateForm, SchemaUpdateForm } from './forms';
import type { ColumnDef, TableListSchema } from './schema';

/**
 * 列描述 → ProColumns（仅展示态）。
 *
 * 查询态的列由 schema.search.fields 单独生成（`hideInTable`），
 * 两者合并后交给 ProTable：搜索表单只看前者，表格只看后者。
 */
function toDisplayColumn(
  def: ColumnDef,
  options: {
    edit?: TableListSchema['edit'];
    onReload?: () => void;
    onPreview: (entity: API.RuleListItem) => void;
  },
): ProColumns<API.RuleListItem> {
  const base: ProColumns<API.RuleListItem> = {
    title: def.title,
    dataIndex: def.name,
    sorter: def.sortable,
    // 展示列不进入查询区（查询区由 schema.search.fields 单独声明）
    search: false,
  };

  if (def.type === 'link') {
    return {
      ...base,
      render: (dom, entity) => (
        <Button type="link" onClick={() => options.onPreview(entity)}>
          {dom}
        </Button>
      ),
    };
  }

  if (def.type === 'status') {
    return {
      ...base,
      hideInForm: true,
      valueEnum: def.options ? toValueEnum(def.options) : undefined,
    };
  }

  if (def.type === 'dateTime') {
    return { ...base, valueType: 'dateTime' };
  }

  if (def.type === 'option') {
    return {
      ...base,
      valueType: 'option',
      render: (_, record) => [
        options.edit ? (
          <SchemaUpdateForm
            key="config"
            config={options.edit}
            values={record}
            onOk={options.onReload}
            trigger={
              <Button type="link">
                <FormattedMessage
                  id="pages.searchTable.config"
                  defaultMessage="Configuration"
                />
              </Button>
            }
          />
        ) : null,
        <a key="subscribeAlert" href="https://procomponents.ant.design/">
          <FormattedMessage
            id="pages.searchTable.subscribeAlert"
            defaultMessage="Subscribe to alerts"
          />
        </a>,
      ],
    };
  }

  return {
    ...base,
    renderText: def.suffix ? (val: string) => `${val}${def.suffix}` : undefined,
  };
}

/**
 * 列表页的 amis 渲染器。
 *
 * 所有可见组件——查询区、分页、新建弹窗、编辑步骤、详情弹窗、批量工具栏——
 * 都按 schema 的声明挂载项目自己的 ProTable / ProForm / antd 组件；
 * 本文件只做「schema → 组件 props」的装配，不含业务字段与文案。
 */
const ProTableList: React.FC<TableListSchema> = (schema) => {
  const {
    title,
    api,
    rowKey,
    pagination,
    search,
    columns: columnDefs,
    create,
    edit,
    detail,
    selection,
  } = schema;

  const queryClient = useQueryClient();
  const actionRef = useRef<ActionType | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [currentRow, setCurrentRow] = useState<API.RuleListItem>();
  const [selectedRows, setSelectedRows] = useState<API.RuleListItem[]>([]);
  const [messageApi, contextHolder] = message.useMessage();

  const onPreview = useCallback((entity: API.RuleListItem) => {
    setCurrentRow(entity);
    setShowDetail(true);
  }, []);

  const onReload = useCallback(() => {
    actionRef.current?.reload();
  }, []);

  const onCloseDetail = useCallback(() => {
    setCurrentRow(undefined);
    setShowDetail(false);
  }, []);

  const { mutate: delRun, isPending: deleting } = useMutation({
    mutationFn: removeRule,
    onSuccess: () => {
      setSelectedRows([]);
      actionRef.current?.reloadAndRest?.();
      queryClient.invalidateQueries({ queryKey: ['rule'] });
      messageApi.success(
        selection?.messages?.deleteSuccess ?? 'Deleted successfully',
      );
    },
    onError: () => {
      messageApi.error(
        selection?.messages?.deleteError ?? 'Delete failed, please try again',
      );
    },
  });

  const displayColumns = useMemo<ProColumns<API.RuleListItem>[]>(
    () =>
      columnDefs.map((def) =>
        toDisplayColumn(def, { edit, onReload, onPreview }),
      ),
    [columnDefs, edit, onPreview, onReload],
  );

  const columns = useMemo<ProColumns<API.RuleListItem>[]>(
    () => [
      ...displayColumns,
      ...search.fields.map((field) => toSearchColumn<API.RuleListItem>(field)),
    ],
    [displayColumns, search.fields],
  );

  /** 详情弹窗只展示 schema.detail.fields 指定的列，避免把操作列和查询列带进去 */
  const detailColumns = useMemo(() => {
    if (!detail) return [];

    const names = new Set(detail.fields);
    return displayColumns.filter(
      (column) =>
        typeof column.dataIndex === 'string' && names.has(column.dataIndex),
    ) as ProDescriptionsItemProps<API.RuleListItem>[];
  }, [displayColumns, detail]);

  /** 必须 memo 化：ProTable 把 request 当依赖，内联函数会无限重取 */
  const fetchList = useCallback(
    async (params: API.PageParams & Record<string, any>) => {
      const { current, pageSize, ...rest } = params;
      const res = await request<API.RuleList>(api, {
        method: 'GET',
        params: { current, pageSize, ...rest },
      });

      return {
        data: res?.data ?? [],
        total: res?.total ?? 0,
        success: true,
      };
    },
    [api],
  );

  const handleBatchAction = useCallback(
    async (action: 'delete' | 'noop') => {
      if (action === 'noop') return;

      if (!selectedRows.length) {
        messageApi.warning(
          selection?.messages?.emptySelection ?? '请选择删除项',
        );
        return;
      }

      await delRun({ data: { key: selectedRows.map((row) => row.key) } });
    },
    [delRun, messageApi, selection?.messages?.emptySelection, selectedRows],
  );

  const detailTitle = detail
    ? (currentRow as unknown as Record<string, React.ReactNode> | undefined)?.[
        detail.titleField
      ]
    : undefined;

  return (
    <>
      {contextHolder}
      <ProTable<API.RuleListItem, API.PageParams>
        headerTitle={title}
        actionRef={actionRef}
        rowKey={rowKey}
        search={{ labelWidth: search.labelWidth }}
        pagination={pagination === false ? false : pagination}
        toolBarRender={() =>
          create
            ? [
                <SchemaCreateForm
                  key="create"
                  config={create}
                  onOk={onReload}
                />,
              ]
            : []
        }
        request={fetchList}
        columns={columns}
        rowSelection={
          selection?.enabled
            ? { onChange: (_, rows) => setSelectedRows(rows) }
            : undefined
        }
      />

      {selection?.enabled && selectedRows.length > 0 && (
        <FooterToolbar
          extra={
            <div>
              {selection.summary?.prefix}{' '}
              <span style={{ fontWeight: 600 }}>{selectedRows.length}</span>{' '}
              {selection.summary?.item}
              &nbsp;&nbsp;
              {selection.summary?.totalCalls && (
                <span>
                  {selection.summary.totalCalls}{' '}
                  {selectedRows.reduce(
                    (pre, item) => pre + (item.callNo ?? 0),
                    0,
                  )}{' '}
                  {selection.summary.suffix}
                </span>
              )}
            </div>
          }
        >
          {(selection.actions ?? []).map((action) => (
            <Button
              key={action.key}
              type={action.primary ? 'primary' : 'default'}
              loading={action.action === 'delete' && deleting}
              onClick={() => handleBatchAction(action.action)}
            >
              {action.text}
            </Button>
          ))}
        </FooterToolbar>
      )}

      {detail?.enabled && (
        <Modal
          width={detail.width}
          open={showDetail}
          title={detailTitle}
          footer={null}
          onCancel={onCloseDetail}
          destroyOnHidden
        >
          {detailTitle && (
            <ProDescriptions<API.RuleListItem>
              column={detail.column}
              request={async () => ({ data: currentRow || {} })}
              params={{ id: detailTitle }}
              columns={detailColumns}
            />
          )}
        </Modal>
      )}
    </>
  );
};

registerAmisComponent('pro-table-list', ProTableList);

export default ProTableList;
