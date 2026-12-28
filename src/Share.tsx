import { useRef, useState, type FormEvent } from 'react'
import { ConfirmButton } from './ConfirmButton'
import { Icon } from './Icon'
import { supabase, type List } from './supabase'

type Props = { list: List; userId: string; reload: () => void }

export function Share({ list, userId, reload }: Props) {
  const [who, setWho] = useState('')
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const count = list.list_members.length
  const remove = async (user: string) => {
    const { error } = await supabase.from('list_members').delete().eq('list_id', list.id).eq('user_id', user)
    setError(error ? 'Could not remove access. Try again.' : '')
    reload()
  }

  if (list.user_id !== userId) return (
    <div>Shared with you. <ConfirmButton title="Leave this list?" message={`You will lose access to "${list.name}".`} action="Leave list"
      onConfirm={() => void remove(userId)} trigger={{ className: 'link', children: 'Leave' }} /></div>
  )

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!who.trim()) return setError('Enter a username or email.')
    const { error } = await supabase.rpc('share_list', { list: list.id, who })
    setError(error?.message ?? '')
    if (!error) { setWho(''); reload() }
  }

  return (
    <>
      <button className="tool" aria-label={`Share ${list.name}, shared with ${count}`} title="Share list" onClick={() => { setError(''); dialog.current?.showModal() }}>
        <Icon name="share" />{count > 0 && count}
      </button>
      <dialog ref={dialog} className="confirm share" aria-label={`Share ${list.name}`}>
      <h3>Share "{list.name}"</h3>
      <p>People you add can view and change its items.</p>
      <form className="row" onSubmit={submit}>
        <input aria-label={`Share ${list.name} with username or email`} placeholder="Username or email" value={who} onChange={e => setWho(e.target.value)} />
        <button>Add person</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {list.list_members.map(m => (
        <div key={m.user_id}>{m.label} <ConfirmButton title="Remove this person?" message={`${m.label} will lose access to "${list.name}".`} action="Remove"
          onConfirm={() => void remove(m.user_id)} trigger={{ className: 'link', label: `Remove ${m.label}`, children: 'Remove' }} /></div>
      ))}
      <button className="link" onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </>
  )
}
