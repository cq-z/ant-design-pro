import { registerRenderer } from 'amis';
import type { ComponentType } from 'react';

const registered = new Set<string>();

/**
 * 把项目自己的 React 组件注册成 amis 渲染器，
 * 之后即可在 schema 里用 `{ type: 'xxx' }` 引用。
 */
export function registerAmisComponent(
  type: string,
  component: ComponentType<any>,
) {
  if (registered.has(type)) return;
  registerRenderer({ type, component: component as any });
  registered.add(type);
}
