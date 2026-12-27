import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Icon } from './Icon'
import { supabase, type Item, type List } from './supabase'

type Run = (query: PromiseLike<{ error: { message: string } | null }>) => Promise<boolean>

export function Lists({ email }: { email: string }) {
  const [lists, setLists] = useState<List[]>()
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState('')
  const [removed, setRemoved] = useState<Item>()

  const load = useCallback(async () => {
    const [l, i] = await Promise.all([
      supabase.from('lists').select('id,name').order('created_at'),
      supabase.from('items').select('id,list_id,text,done,due_date').order('created_at'),
    ])
    if (l.error || i.error) return setError('Could not load your lists. Check your connection and refresh.')
    setLists(l.data)
    setItems(i.data)
  }, [])

  useEffect(() => { void load() }, [load])

  const run: Run = async query => {
    const { error } = await query
    setError(error ? `That change was not saved: ${error.message}` : '')
    await load()
    return !error
  }

  return (
    <>
      <header>
        <h1>Tick</h1>
        <span>{email}</span>
        <button className="link" onClick={() => supabase.auth.signOut()}><Icon name="door" />Log out</button>
      </header>
      <main>
        <AddForm label="New list name" button="Create list" max={100} onAdd={name => run(supabase.from('lists').insert({ name }))} />
        {error && <p className="error" role="alert">{error}</p>}
        {!lists && !error && <p>Loading…</p>}
        {lists?.length === 0 && <p>No lists yet. Name your first one above.</p>}
        <div className="grid">
          {lists?.map(list => <ListCard key={list.id} list={list} items={items.filter(i => i.list_id === list.id)} run={run}
            onRemove={async item => { if (await run(supabase.from('items').delete().eq('id', item.id))) setRemoved(item) }} />)}
        </div>
        {removed && (
          <div className="toast" role="status">
            <span>Deleted "{removed.text}"</span>
            <button onClick={async () => {
              const { list_id, text, done, due_date } = removed
              if (await run(supabase.from('items').insert({ list_id, text, done, due_date }))) setRemoved(undefined)
            }}><Icon name="boomerang" />Undo</button>
          </div>
        )}
      </main>
    </>
  )
}

function AddForm({ label, button, max, onAdd }: { label: string; button: string; max: number; onAdd: (v: string) => Promise<boolean> }) {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [empty, setEmpty] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setEmpty(!value.trim())
    if (!value.trim() || busy) return
    setBusy(true)
    if (await onAdd(value.trim())) setValue('')
    setBusy(false)
  }
  return (
    <form className="row" onSubmit={submit}>
      <input aria-label={label} placeholder={label} maxLength={max} value={value} onChange={e => setValue(e.target.value)} />
      <button disabled={busy}><Icon name="tally" />{button}</button>
      {empty && !value.trim() && <p className="error" role="alert">Type a name first.</p>}
    </form>
  )
}

function EditForm({ initial, max, onSave, onCancel }: { initial: string; max: number; onSave: (v: string) => Promise<boolean>; onCancel: () => void }) {
  const [value, setValue] = useState(initial)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (value.trim() && await onSave(value.trim())) onCancel()
  }
  return (
    <form className="row" onSubmit={submit} onKeyDown={e => e.key === 'Escape' && onCancel()}>
      <input autoFocus aria-label="Edit text" maxLength={max} value={value} onChange={e => setValue(e.target.value)} />
      <button>Save</button>
      <button type="button" className="link" onClick={onCancel}>Cancel</button>
    </form>
  )
}

function ListCard({ list, items, run, onRemove }: { list: List; items: Item[]; run: Run; onRemove: (item: Item) => void }) {
  const [renaming, setRenaming] = useState(false)
  const [filter, setFilter] = useState<'All' | 'Open' | 'Done'>('All')
  const open = items.filter(i => !i.done).length
  const shown = items
    .filter(i => filter === 'All' || i.done === (filter === 'Done'))
    .sort((a, b) => Number(a.done) - Number(b.done))

  return (
    <section>
      {renaming ? (
        <EditForm initial={list.name} max={100} onCancel={() => setRenaming(false)}
          onSave={name => run(supabase.from('lists').update({ name }).eq('id', list.id))} />
      ) : (
        <div className="row">
          <h2>{list.name}</h2>
          <button className="tool" aria-label={`Rename ${list.name}`} title="Rename list" onClick={() => setRenaming(true)}><Icon name="nib" /></button>
          <button className="tool" aria-label={`Delete ${list.name}`} title="Delete list" onClick={() => {
            if (confirm(`Delete "${list.name}" and all its items?`)) void run(supabase.from('lists').delete().eq('id', list.id))
          }}><Icon name="shredder" /></button>
        </div>
      )}
      <p><mark>{open} open</mark> {items.length - open} of {items.length} done</p>
      <progress max={items.length || 1} value={items.length - open} aria-label={`${list.name} progress`} />
      <AddForm label="New item" button="Add" max={500} onAdd={text => run(supabase.from('items').insert({ list_id: list.id, text }))} />
      <div className="row">
        {(['All', 'Open', 'Done'] as const).map(f => (
          <button key={f} className="link" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>
        ))}
        {items.length > open && (
          <button className="link" onClick={() => run(supabase.from('items').delete().eq('list_id', list.id).eq('done', true))}>Clear completed</button>
        )}
      </div>
      <ul>{shown.map(item => <ItemRow key={item.id} item={item} run={run} onRemove={onRemove} />)}</ul>
    </section>
  )
}

function ItemRow({ item, run, onRemove }: { item: Item; run: Run; onRemove: (item: Item) => void }) {
  const [editing, setEditing] = useState(false)
  const update = (patch: Partial<Item>) => run(supabase.from('items').update(patch).eq('id', item.id))
  const overdue = !item.done && !!item.due_date && item.due_date < new Date().toLocaleDateString('en-CA')

  if (editing) return <li><EditForm initial={item.text} max={500} onSave={text => update({ text })} onCancel={() => setEditing(false)} /></li>
  return (
    <li className={item.done ? 'done' : overdue ? 'overdue' : ''}>
      <label className="check">
        <input type="checkbox" checked={item.done} onChange={() => update({ done: !item.done })} />
        <span>{item.text}</span>
      </label>
      <div className="row">
        <input type="date" aria-label={`Due date for ${item.text}`} value={item.due_date ?? ''} onChange={e => update({ due_date: e.target.value || null })} />
        {overdue && <strong><Icon name="hourglass" />Overdue</strong>}
        <button className="tool push" aria-label={`Edit ${item.text}`} title="Edit" onClick={() => setEditing(true)}><Icon name="nib" /></button>
        <button className="tool" aria-label={`Delete ${item.text}`} title="Delete" onClick={() => onRemove(item)}><Icon name="scissors" /></button>
      </div>
    </li>
  )
}
