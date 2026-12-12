import type { FieldDef, FieldOption } from './fields';

type Translate = (id: string, defaultMessage: string) => string;

/** 表格列的声明式描述，渲染时映射成 ProColumns */
export interface ColumnDef {
  /** 对应 dataIndex */
  name: string;
  title: string;
  /** link: 点击看详情；status: 状态徽标；dateTime: 时间；option: 操作列 */
  type?: 'link' | 'status' | 'dateTime' | 'option';
  /** 文本后缀，例如「万」 */
  suffix?: string;
  sortable?: boolean;
  /** 状态列的可选值与徽标色 */
  options?: FieldOption[];
}

export interface PaginationDef {
  pageSize: number;
  showSizeChanger?: boolean;
  pageSizeOptions?: number[];
  showQuickJumper?: boolean;
}

export interface SearchDef {
  labelWidth: number;
  fields: FieldDef[];
}

export interface CreateDef {
  title: string;
  triggerText: string;
  /** 触发按钮是否带 + 图标 */
  triggerIcon?: boolean;
  width: number | string;
  fields: FieldDef[];
  successMessage: string;
  errorMessage?: string;
}

export interface EditStepDef {
  title: string;
  /** `$record` 表示用当前行数据回填（编辑场景的第一步） */
  initialValues?: Record<string, unknown> | '$record';
  fields: FieldDef[];
}

export interface EditDef {
  title: string;
  width: number;
  successMessage: string;
  errorMessage?: string;
  steps: EditStepDef[];
}

export interface DetailDef {
  enabled: boolean;
  width: number;
  column: number;
  /** 弹窗标题取哪个字段（同时作为展示的记录标识） */
  titleField: string;
  /** 展示哪些列（对应 ColumnDef.name） */
  fields: string[];
}

export interface SelectionDef {
  enabled: boolean;
  summary?: {
    /** 已选文案，如「已选择」 */
    prefix: string;
    /** 量词，如「项」 */
    item: string;
    /** 合计点击量文案 */
    totalCalls?: string;
    /** 数字后缀，如「万」 */
    suffix?: string;
  };
  actions?: Array<{
    key: string;
    text: string;
    /** delete 走删除接口，noop 只展示 */
    action: 'delete' | 'noop';
    primary?: boolean;
  }>;
  /** 删除相关的提示文案 */
  messages?: {
    deleteSuccess?: string;
    deleteError?: string;
    emptySelection?: string;
  };
}

/**
 * `list/table-list` 的完整 schema。
 *
 * 页面上的可见部分——查询区字段、分页、新建弹窗、编辑步骤、详情弹窗、批量工具栏——
 * 全部在这里声明，`pro-table-list` 渲染器（./renderers）只按配置挂载项目自己的
 * ProTable / ProForm / antd 组件，不再内含任何业务字段。
 */
export interface TableListSchema {
  type: 'pro-table-list';
  title: string;
  /** 列表接口 */
  api: string;
  rowKey: string;
  pagination: PaginationDef | false;
  search: SearchDef;
  columns: ColumnDef[];
  create?: CreateDef;
  edit?: EditDef;
  detail?: DetailDef;
  selection?: SelectionDef;
}

export function createTableListSchema(t: Translate): TableListSchema {
  const statusOptions: FieldOption[] = [
    {
      value: 0,
      label: t('pages.searchTable.nameStatus.default', 'Shut down'),
      status: 'Default',
    },
    {
      value: 1,
      label: t('pages.searchTable.nameStatus.running', 'Running'),
      status: 'Processing',
    },
    {
      value: 2,
      label: t('pages.searchTable.nameStatus.online', 'Online'),
      status: 'Success',
    },
    {
      value: 3,
      label: t('pages.searchTable.nameStatus.abnormal', 'Abnormal'),
      status: 'Error',
    },
  ];

  const nameLabel = t(
    'pages.searchTable.updateForm.ruleName.nameLabel',
    'Rule name',
  );

  return {
    type: 'pro-table-list',
    title: t('pages.searchTable.title', 'Enquiry form'),
    api: '/api/rule',
    rowKey: 'key',

    pagination: {
      pageSize: 20,
      showSizeChanger: true,
      pageSizeOptions: [20, 50, 100],
    },

    // 查询区：字段、控件类型、校验、条件显隐全部在这里
    search: {
      labelWidth: 120,
      fields: [
        {
          name: 'name',
          label: nameLabel,
          type: 'text',
        },
        {
          name: 'desc',
          label: t('pages.searchTable.titleDesc', 'Description'),
          type: 'textarea',
        },
        {
          name: 'callNo',
          label: t('pages.searchTable.titleCallNo', 'Number of service calls'),
          type: 'text',
        },
        {
          name: 'status',
          label: t('pages.searchTable.titleStatus', 'Status'),
          type: 'select',
          options: statusOptions,
        },
        {
          name: 'updatedAt',
          label: t('pages.searchTable.titleUpdatedAt', 'Last scheduled time'),
          type: 'dateTime',
          // 状态=关闭时不显示；状态=异常时换成原因输入框
          cases: [
            { field: 'status', equals: 0, hidden: true },
            {
              field: 'status',
              equals: 3,
              overrides: {
                type: 'text',
                placeholder: t(
                  'pages.searchTable.exception',
                  'Please enter the reason for the exception!',
                ),
              },
            },
          ],
        },
      ],
    },

    columns: [
      {
        name: 'name',
        title: nameLabel,
        type: 'link',
      },
      {
        name: 'desc',
        title: t('pages.searchTable.titleDesc', 'Description'),
      },
      {
        name: 'callNo',
        title: t('pages.searchTable.titleCallNo', 'Number of service calls'),
        suffix: t('pages.searchTable.tenThousand', ' 万 '),
        sortable: true,
      },
      {
        name: 'status',
        title: t('pages.searchTable.titleStatus', 'Status'),
        type: 'status',
        options: statusOptions,
      },
      {
        name: 'updatedAt',
        title: t('pages.searchTable.titleUpdatedAt', 'Last scheduled time'),
        type: 'dateTime',
        sortable: true,
      },
      {
        name: 'option',
        title: t('pages.searchTable.titleOption', 'Operating'),
        type: 'option',
      },
    ],

    // 新建弹窗
    create: {
      title: t('pages.searchTable.createForm.newRule', 'New rule'),
      triggerText: t('pages.searchTable.new', 'New'),
      triggerIcon: true,
      width: '400px',
      successMessage: 'Added successfully',
      errorMessage: 'Adding failed, please try again!',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          message: t('pages.searchTable.ruleName', 'Rule name is required'),
        },
        { name: 'desc', type: 'textarea' },
      ],
    },

    // 编辑：三步表单
    edit: {
      title: t('pages.searchTable.updateForm.ruleConfig', '规则配置'),
      width: 640,
      successMessage: 'Configuration is successful',
      errorMessage: 'Configuration failed, please try again!',
      steps: [
        {
          title: t('pages.searchTable.updateForm.basicConfig', '基本信息'),
          initialValues: '$record',
          fields: [
            {
              name: 'name',
              label: nameLabel,
              type: 'text',
              required: true,
              message: t(
                'pages.searchTable.updateForm.ruleName.nameRules',
                '请输入规则名称！',
              ),
            },
            {
              name: 'desc',
              label: t(
                'pages.searchTable.updateForm.ruleDesc.descLabel',
                '规则描述',
              ),
              type: 'textarea',
              placeholder: t(
                'pages.searchTable.updateForm.ruleDesc.descPlaceholder',
                '请输入至少五个字符',
              ),
              required: true,
              min: 5,
              message: t(
                'pages.searchTable.updateForm.ruleDesc.descRules',
                '请输入至少五个字符的规则描述！',
              ),
            },
          ],
        },
        {
          title: t(
            'pages.searchTable.updateForm.ruleProps.title',
            '配置规则属性',
          ),
          initialValues: { target: '0', template: '0' },
          fields: [
            {
              name: 'target',
              label: t('pages.searchTable.updateForm.object', '监控对象'),
              type: 'select',
              options: [
                { value: '0', label: '表一' },
                { value: '1', label: '表二' },
              ],
            },
            {
              name: 'template',
              label: t(
                'pages.searchTable.updateForm.ruleProps.templateLabel',
                '规则模板',
              ),
              type: 'select',
              options: [
                { value: '0', label: '规则模板一' },
                { value: '1', label: '规则模板二' },
              ],
            },
            {
              name: 'type',
              label: t(
                'pages.searchTable.updateForm.ruleProps.typeLabel',
                '规则类型',
              ),
              type: 'radio',
              options: [
                { value: '0', label: '强' },
                { value: '1', label: '弱' },
              ],
            },
          ],
        },
        {
          title: t(
            'pages.searchTable.updateForm.schedulingPeriod.title',
            '设定调度周期',
          ),
          initialValues: { type: '1', frequency: 'month' },
          fields: [
            {
              name: 'time',
              label: t(
                'pages.searchTable.updateForm.schedulingPeriod.timeLabel',
                '开始时间',
              ),
              type: 'dateTime',
              required: true,
              message: t(
                'pages.searchTable.updateForm.schedulingPeriod.timeRules',
                '请选择开始时间！',
              ),
            },
            {
              name: 'frequency',
              // 原页面此处复用了「监控对象」文案，保持一致
              label: t('pages.searchTable.updateForm.object', '监控对象'),
              type: 'select',
              options: [
                { value: 'month', label: '月' },
                { value: 'week', label: '周' },
              ],
            },
          ],
        },
      ],
    },

    // 详情弹窗
    detail: {
      enabled: true,
      width: 600,
      column: 2,
      titleField: 'name',
      fields: ['name', 'desc', 'callNo', 'status', 'updatedAt'],
    },

    // 勾选与批量工具栏
    selection: {
      enabled: true,
      summary: {
        prefix: t('pages.searchTable.chosen', 'Chosen'),
        item: t('pages.searchTable.item', '项'),
        totalCalls: t(
          'pages.searchTable.totalServiceCalls',
          'Total number of service calls',
        ),
        suffix: t('pages.searchTable.tenThousand', '万'),
      },
      actions: [
        {
          key: 'batchDelete',
          text: t('pages.searchTable.batchDeletion', 'Batch deletion'),
          action: 'delete',
        },
        {
          key: 'batchApprove',
          text: t('pages.searchTable.batchApproval', 'Batch approval'),
          action: 'noop',
          primary: true,
        },
      ],
      messages: {
        deleteSuccess: 'Deleted successfully and will refresh soon',
        deleteError: 'Delete failed, please try again',
        emptySelection: '请选择删除项',
      },
    },
  };
}
