import { useRef, useState } from 'react';
import { Button } from '../primitives';
import { BusinessForm } from '../form/BusinessForm';
import type { BusinessFormHandle, FormField, FormValues } from '../form/types';
import { Modal, type ModalProps } from './Modal';

export function FormDialog({ open, title, fields, initialValues, onSubmit, onClose, size = 'md' }: { open: boolean; title: string; fields: readonly FormField[]; initialValues?: FormValues; onSubmit: (values: FormValues) => Promise<void> | void; onClose: () => void; size?: ModalProps['size'] }) {
  const form = useRef<BusinessFormHandle>(null), [busy, setBusy] = useState(false);
  return <Modal open={open} title={title} size={size} busy={busy} onClose={onClose} onSaveShortcut={() => void form.current?.submit()} footer={<><Button disabled={busy} onClick={onClose}>取消</Button><Button variant="primary" loading={busy} onClick={() => void form.current?.submit()}>保存</Button></>}><BusinessForm ref={form} label={title + '表单'} fields={fields} initialValues={initialValues} showActions={false} onBusyChange={setBusy} onSubmit={async values => { await onSubmit(values); onClose(); }} /></Modal>;
}
