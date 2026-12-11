export interface ActionContext { selectedIds: readonly string[]; rowCount: number }
export interface ActionRule { permission?: string; selection?: 'none' | 'single' | 'multiple'; hidden?: boolean; disabled?: boolean }
export function actionVisible(action: ActionRule, permissions?: ReadonlySet<string>) { return !action.hidden && (!action.permission || !!permissions?.has(action.permission)); }
export function actionEnabled(action: ActionRule, context: ActionContext, busy = false) {
  return !busy && !action.disabled && (action.selection === 'single' ? context.selectedIds.length === 1 : action.selection === 'multiple' ? context.selectedIds.length > 0 : true);
}
export type OperationStatus = 'idle' | 'running' | 'refreshing' | 'success' | 'error' | 'warning' | 'cancelled';
export interface OperationState { status: OperationStatus; message: string }
export interface OperationOptions<T> { successMessage?: string; refresh?: (result: T, signal: AbortSignal) => void | Promise<void> }
export function createOperationRunner(onState: (state: OperationState) => void) {
  let current: AbortController | undefined;
  return {
    get busy() { return !!current; },
    abort() { current?.abort(); },
    async run<T>(execute: (signal: AbortSignal) => T | Promise<T>, options: OperationOptions<T> = {}): Promise<T> {
      if (current) throw new Error('操作正在执行，请勿重复提交');
      const controller = new AbortController(); current = controller;
      const check = () => { if (controller.signal.aborted) throw new DOMException('操作已取消', 'AbortError'); };
      onState({ status: 'running', message: '' });
      try {
        const result = await execute(controller.signal); check();
        if (options.refresh) {
          onState({ status: 'refreshing', message: '' });
          try { await options.refresh(result, controller.signal); check(); }
          catch (error) { check(); onState({ status: 'warning', message: '操作已成功，但刷新失败：' + (error as Error).message + '。请仅重试刷新。' }); return result; }
        }
        onState({ status: 'success', message: options.successMessage ?? '' }); return result;
      } catch (error) {
        onState({ status: controller.signal.aborted ? 'cancelled' : 'error', message: controller.signal.aborted ? '操作已取消' : (error as Error).message || '操作失败，请重试' });
        throw error;
      } finally { if (current === controller) current = undefined; }
    },
  };
}
