import { useRef, type ReactNode } from 'react'

type Props = { title: string; message: string; action: string; onConfirm: () => void; trigger: { className: string; label?: string; children: ReactNode } }

export function ConfirmButton({ title, message, action, onConfirm, trigger }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className={trigger.className} aria-label={trigger.label} title={trigger.label} onClick={() => dialog.current?.showModal()}>{trigger.children}</button>
      <dialog ref={dialog} className="confirm" aria-label={title}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="row">
          <button className="quiet" onClick={() => dialog.current?.close()}>Cancel</button>
          <button className="danger" onClick={() => { dialog.current?.close(); onConfirm() }}>{action}</button>
        </div>
      </dialog>
    </>
  )
}
