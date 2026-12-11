import { render as amisRender } from 'amis';
/**
 * 只引入主题样式。
 * amis 的 helper.css（948K）会让 utoopack 在 dev 下报
 * "non-ecmascript placeable asset" 并中断产物写盘（页面白屏），
 * 本项目用到的渲染器不依赖它的动画/工具类，因此不引入。
 */
import 'amis/lib/themes/cxd.css';
import type { CSSProperties } from 'react';
import { useCallback, useMemo, useRef } from 'react';

export interface AmisRendererProps {
  /** amis schema，写法与官方一致 */
  schema: any;
  /**
   * 初始数据域。仅在首次挂载时注入，后续变更不会回灌，
   * 以免父组件 re-render 时覆盖用户在表单里的输入。
   */
  data?: Record<string, any>;
  /**
   * amis 主题，默认 cxd。
   * 注意：各主题的 CSS 变量都定义在 :root 上，同时引入会互相覆盖，
   * 需要别的主题时请在本文件按需引入对应的 themes/*.css。
   */
  theme?: 'cxd' | 'antd' | 'ang' | 'dark';
  locale?: string;
  /**
   * amis 内部 store 的隔离标识。不同页面/实例传不同值，
   * 避免共享 global store 导致数据域互相污染。
   */
  session?: string;
  className?: string;
  style?: CSSProperties;
  /** form 提交（已通过 amis 校验），返回 false 可中断后续动作 */
  onSubmit?: (values: Record<string, any>, action?: any) => any;
  /** 表单值变化 */
  onChange?: (data: Record<string, any>) => void;
  /** 任意按钮/操作触发，透传 amis 原生的 (event, action, data) 参数 */
  onAction?: (...args: any[]) => any;
}

/**
 * amis 渲染引擎的 React 容器。
 *
 * 内部用 amis 的 `render()`（官方 React 内嵌方式，返回标准 JSX，
 * 不依赖 findDOMNode，兼容 React 19），把回调经 ref 固定引用，
 * 避免父组件每次渲染都重建 amis store。
 */
const AmisRenderer: React.FC<AmisRendererProps> = ({
  schema,
  data,
  theme = 'cxd',
  locale = 'zh-CN',
  session = 'global',
  className,
  style,
  onSubmit,
  onChange,
  onAction,
}) => {
  // 回调存 ref，保证传给 amis 的函数引用恒定
  const handlersRef = useRef({ onSubmit, onChange, onAction });
  handlersRef.current = { onSubmit, onChange, onAction };

  // 初始数据只取第一次，后续 props 变化不回灌
  const initialData = useRef(data);

  const handleSubmit = useCallback(
    (values: Record<string, any>, action?: any) =>
      handlersRef.current.onSubmit?.(values, action),
    [],
  );

  const handleChange = useCallback(
    (values: Record<string, any>) => handlersRef.current.onChange?.(values),
    [],
  );

  const handleAction = useCallback(
    (...args: any[]) => handlersRef.current.onAction?.(...args),
    [],
  );

  const options = useMemo(() => ({ session }), [session]);

  const rootProps = useMemo(
    () => ({
      theme,
      locale,
      data: initialData.current,
      onSubmit: handleSubmit,
      onChange: handleChange,
      onAction: handleAction,
    }),
    [theme, locale, handleSubmit, handleChange, handleAction],
  );

  return (
    <div className={className} style={style}>
      {amisRender(schema, rootProps, options)}
    </div>
  );
};

export default AmisRenderer;
