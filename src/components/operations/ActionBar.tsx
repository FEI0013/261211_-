import { useRef, type ReactNode } from 'react';
import { Button, Notice, type ButtonProps } from '../primitives';
import { useModal } from '../modal/ModalProvider';
import { useOperation } from './useOperation';
import { actionEnabled, actionVisible, type ActionContext, type ActionRule } from './model';
export interface OperationAction extends ActionRule {
  id: string; label: string; icon?: ReactNode; variant?: ButtonProps['variant'];
  confirm?: string | ((context: ActionContext) => string);
  run: (context: ActionContext, signal: AbortSignal) => void | Promise<void>;
}
export interface ActionBarProps { actions: readonly OperationAction[]; context: ActionContext; permissions?: ReadonlySet<string>; disabled?: boolean; label?: string }
export function ActionBar({ actions, context, permissions, disabled = false, label = '业务操作' }: ActionBarProps) {
  const modal = useModal(), operation = useOperation(), latest = useRef({ context, permissions, disabled, actions }); latest.current = { context, permissions, disabled, actions };
  const execute = (action: OperationAction) => {
    if (!actionVisible(action, permissions) || !actionEnabled(action, context, disabled || operation.busy)) return;
    const snapshot = { ...context, selectedIds: [...context.selectedIds] };
    void operation.run(async signal => {
      if (action.confirm && !await modal.confirm(typeof action.confirm === 'function' ? action.confirm(snapshot) : action.confirm, { title: action.label, danger: action.variant === 'danger' })) return;
      if (signal.aborted) throw new DOMException('操作已取消', 'AbortError');
      const now = latest.current;
      const currentAction = now.actions.find(item => item.id === action.id);
      if (!currentAction || !actionVisible(currentAction, now.permissions) || !actionEnabled(currentAction, now.context, now.disabled) || snapshot.selectedIds.length !== now.context.selectedIds.length || snapshot.selectedIds.some(id => !now.context.selectedIds.includes(id))) throw new Error('操作条件或勾选记录已变化，请重新选择');
      await currentAction.run(snapshot, signal);
    }).catch(() => { /* useOperation keeps the error visible without clearing input or selection. */ });
  };
  return <div className="ui-stack"><div className="ui-actions" role="group" aria-label={label}>{actions.filter(action => actionVisible(action, permissions)).map(action => <Button key={action.id} size="sm" variant={action.variant} icon={action.icon} disabled={!actionEnabled(action, context, disabled || operation.busy)} onClick={() => execute(action)}>{action.label}</Button>)}</div>{operation.status === 'error' && <Notice tone="error">{operation.message}</Notice>}</div>;
}
