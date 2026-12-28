import { useState, type FormEvent } from 'react'
import { ConfirmButton } from './ConfirmButton'
import { supabase, type List } from './supabase'

type Props = { list: List; userId: string; reload: () => void }

export function Share({ list, userId, reload }: Props) {
  const [who, setWho] = useState('')
  const [error, setError] = useState('')
  const remove = async (user: string) => {
    const { error } = await supabase.from('list_members').delete().eq('list_id', list.id).eq('user_id', user)
    setError(error ? 'Could not remove access. Try again.' : '')
    reload()
  }

  if (list.user_id !== userId) return (
    <p>Shared with you. <ConfirmButton title="Leave this list?" message={`You will lose access to "${list.name}".`} action="Leave list"
      onConfirm={() => void remove(userId)} trigger={{ className: 'link', children: 'Leave' }} /></p>
  )

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!who.trim()) return setError('Enter a username or email.')
    const { error } = await supabase.rpc('share_list', { list: list.id, who })
    setError(error?.message ?? '')
    if (!error) { setWho(''); reload() }
  }

  return (
    <details>
      <summary>Share{list.list_members.length > 0 && ` (${list.list_members.length})`}</summary>
      <form className="row" onSubmit={submit}>
        <input aria-label={`Share ${list.name} with username or email`} placeholder="Username or email" value={who} onChange={e => setWho(e.target.value)} />
        <button>Add person</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {list.list_members.map(m => (
        <p key={m.user_id}>{m.label} <ConfirmButton title="Remove this person?" message={`${m.label} will lose access to "${list.name}".`} action="Remove"
          onConfirm={() => void remove(m.user_id)} trigger={{ className: 'link', label: `Remove ${m.label}`, children: 'Remove' }} /></p>
      ))}
    </details>
  )
}
