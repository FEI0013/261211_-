import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { Button } from '../primitives';
import { Modal } from './Modal';
export function PrintPreview({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  return <>{open && createPortal(<div className="print-document">{children}</div>, document.body)}<Modal open={open} title={title} size="lg" onClose={onClose} footer={<><Button onClick={onClose}>关闭</Button><Button variant="primary" onClick={() => window.print()}>打印 / 保存 PDF</Button></>}><div className="ui-print-content">{children}</div></Modal></>;
}
