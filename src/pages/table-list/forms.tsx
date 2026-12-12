import { PlusOutlined } from '@ant-design/icons';
import { ModalForm, StepsForm } from '@ant-design/pro-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Modal, message } from 'antd';
import React, { cloneElement, useCallback, useState } from 'react';
import { addRule, updateRule } from '@/services/ant-design-pro/api';
import { renderFormField } from './fields';
import type { CreateDef, EditDef } from './schema';

/**
 * 新建弹窗：按钮、标题、宽度、字段、成功/失败提示全部来自 schema。
 */
export const SchemaCreateForm: React.FC<{
  config: CreateDef;
  onOk?: () => void;
}> = ({ config, onOk }) => {
  const [messageApi, contextHolder] = message.useMessage();
  const queryClient = useQueryClient();

  const { mutateAsync: run, isPending: loading } = useMutation({
    mutationFn: addRule,
    onSuccess: () => {
      messageApi.success(config.successMessage);
      queryClient.invalidateQueries({ queryKey: ['rule'] });
      onOk?.();
    },
    onError: () => {
      messageApi.error(config.errorMessage ?? config.successMessage);
    },
  });

  return (
    <>
      {contextHolder}
      <ModalForm
        title={config.title}
        trigger={
          <Button
            type="primary"
            icon={config.triggerIcon ? <PlusOutlined /> : undefined}
          >
            {config.triggerText}
          </Button>
        }
        width={config.width}
        modalProps={{ okButtonProps: { loading } }}
        onFinish={async (value) => {
          try {
            await run({ data: value as API.RuleListItem });
            return true;
          } catch {
            return false;
          }
        }}
      >
        {config.fields.map(renderFormField)}
      </ModalForm>
    </>
  );
};

/**
 * 编辑弹窗：步骤标题、每步初始值、字段与校验全部来自 schema；
 * 步骤数量不限，单步时等价于普通弹窗表单。
 */
export const SchemaUpdateForm: React.FC<{
  config: EditDef;
  values: Partial<API.RuleListItem>;
  onOk?: () => void;
  trigger?: React.ReactElement<any>;
}> = ({ config, values, onOk, trigger }) => {
  const [messageApi, contextHolder] = message.useMessage();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { mutateAsync: run } = useMutation({
    mutationFn: updateRule,
    onSuccess: () => {
      messageApi.success(config.successMessage);
      queryClient.invalidateQueries({ queryKey: ['rule'] });
      onOk?.();
    },
    onError: () => {
      messageApi.error(config.errorMessage ?? config.successMessage);
    },
  });

  const onCancel = useCallback(() => setOpen(false), []);
  const onOpen = useCallback(() => setOpen(true), []);

  const onFinish = useCallback(
    async (formValues?: Record<string, any>) => {
      await run({ data: formValues });
      onCancel();
    },
    [onCancel, run],
  );

  return (
    <>
      {contextHolder}
      {trigger ? cloneElement(trigger, { onClick: onOpen }) : null}
      <StepsForm
        stepsProps={{ size: 'small' }}
        stepsFormRender={(dom, submitter) => (
          <Modal
            width={config.width}
            styles={{ body: { padding: '32px 40px 48px' } }}
            destroyOnHidden
            title={config.title}
            open={open}
            footer={submitter}
            onCancel={onCancel}
          >
            {dom}
          </Modal>
        )}
        onFinish={onFinish}
      >
        {config.steps.map((step) => (
          <StepsForm.StepForm
            key={step.title}
            title={step.title}
            initialValues={
              step.initialValues === '$record' ? values : step.initialValues
            }
          >
            {step.fields.map(renderFormField)}
          </StepsForm.StepForm>
        ))}
      </StepsForm>
    </>
  );
};
