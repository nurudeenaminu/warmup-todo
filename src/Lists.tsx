import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ConfirmButton } from './ConfirmButton'
import { Icon } from './Icon'
import { Share } from './Share'
import { supabase, type Item, type List } from './supabase'

type Run = (query: PromiseLike<{ error: { message: string } | null }>) => Promise<boolean>

export function Lists({ email, userId }: { email: string; userId: string }) {
  const [lists, setLists] = useState<List[]>()
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState('')
  const [removed, setRemoved] = useState<Item>()

  const load = useCallback(async () => {
    const [l, i] = await Promise.all([
      supabase.from('lists').select('id,name,user_id,list_members(user_id,label)').order('created_at'),
      supabase.from('items').select('id,list_id,text,done,due_date,position').order('position'),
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
          {lists?.map(list => <ListCard key={list.id} list={list} items={items.filter(i => i.list_id === list.id)} run={run} userId={userId} reload={load}
            onRemove={async item => { if (await run(supabase.from('items').delete().eq('id', item.id))) setRemoved(item) }} />)}
        </div>
        {removed && (
          <div className="toast" role="status">
            <span>Deleted "{removed.text}"</span>
            <button onClick={async () => {
              const { list_id, text, done, due_date, position } = removed
              if (await run(supabase.from('items').insert({ list_id, text, done, due_date, position }))) setRemoved(undefined)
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
      {!value.trim() && <p className="error" role="alert">This cannot be empty.</p>}
    </form>
  )
}

function ListCard({ list, items, run, onRemove, userId, reload }: { list: List; items: Item[]; run: Run; onRemove: (item: Item) => void; userId: string; reload: () => void }) {
  const [renaming, setRenaming] = useState(false)
  const [filter, setFilter] = useState<'All' | 'Open' | 'Done'>('All')
  const open = items.filter(i => !i.done).length
  const shown = items
    .filter(i => filter === 'All' || i.done === (filter === 'Done'))
    .sort((a, b) => Number(a.done) - Number(b.done))

  // Places an item where the target is. Open and done items stay in their own groups.
  function move(id: string, targetId?: string) {
    const from = shown.findIndex(i => i.id === id)
    const to = shown.findIndex(i => i.id === targetId)
    if (from < 0 || to < 0 || from === to || shown[from].done !== shown[to].done) return
    const order = shown.filter(i => i.id !== id)
    order.splice(to, 0, shown[from])
    const [prev, next] = [order[to - 1], order[to + 1]].map(i => i?.done === shown[from].done ? i.position : undefined)
    const position = prev !== undefined && next !== undefined ? (prev + next) / 2 : prev !== undefined ? prev + 1 : next! - 1
    void run(supabase.from('items').update({ position }).eq('id', id))
  }

  return (
    <section>
      {renaming ? (
        <EditForm initial={list.name} max={100} onCancel={() => setRenaming(false)}
          onSave={name => run(supabase.from('lists').update({ name }).eq('id', list.id))} />
      ) : (
        <div className="row">
          <h2>{list.name}</h2>
          <Share list={list} userId={userId} reload={reload} />
          {list.user_id === userId && <>
          <button className="tool" aria-label={`Rename ${list.name}`} title="Rename list" onClick={() => setRenaming(true)}><Icon name="nib" /></button>
          <ConfirmButton title="Delete this list?" message={`"${list.name}" and all its items will be removed. This cannot be undone.`} action="Delete list"
            onConfirm={() => void run(supabase.from('lists').delete().eq('id', list.id))}
            trigger={{ className: 'tool', label: `Delete ${list.name}`, children: <Icon name="shredder" /> }} />
          </>}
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
          <ConfirmButton title="Clear completed items?" message={`${items.length - open} finished item(s) in "${list.name}" will be removed. This cannot be undone.`} action="Clear them"
            onConfirm={() => void run(supabase.from('items').delete().eq('list_id', list.id).eq('done', true))}
            trigger={{ className: 'link', children: 'Clear completed' }} />
        )}
      </div>
      <ul>{shown.map((item, n) => <ItemRow key={item.id} item={item} run={run} onRemove={onRemove}
        onDrop={target => move(item.id, target)} onStep={step => move(item.id, shown[n + step]?.id)} />)}</ul>
    </section>
  )
}

// Highlights the dragged row and the row under the pointer. Returns that target row's id.
function mark(grip: HTMLElement, x?: number, y?: number) {
  document.querySelectorAll('.over, .dragging').forEach(el => el.classList.remove('over', 'dragging'))
  if (x === undefined || y === undefined) return
  const source = grip.closest('li')
  const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-item]')
  source?.classList.add('dragging')
  // Only rows in the same list and the same open or done group accept a drop.
  if (target && target !== source && target.parentElement === source?.parentElement && target.classList.contains('done') === source?.classList.contains('done')) {
    target.classList.add('over')
    return target.dataset.item
  }
}

function ItemRow({ item, run, onRemove, onDrop, onStep }: { item: Item; run: Run; onRemove: (item: Item) => void; onDrop: (targetId?: string) => void; onStep: (step: number) => void }) {
  const [editing, setEditing] = useState(false)
  const update = (patch: Partial<Item>) => run(supabase.from('items').update(patch).eq('id', item.id))
  const overdue = !item.done && !!item.due_date && item.due_date < new Date().toLocaleDateString('en-CA')

  if (editing) return <li><EditForm initial={item.text} max={500} onSave={text => update({ text })} onCancel={() => setEditing(false)} /></li>
  return (
    <li data-item={item.id} className={item.done ? 'done' : overdue ? 'overdue' : ''}>
      <button className="grip" aria-label={`Move ${item.text}. Use the up and down arrow keys.`} title="Drag to reorder"
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); mark(e.currentTarget, e.clientX, e.clientY) }}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) mark(e.currentTarget, e.clientX, e.clientY) }}
        onPointerCancel={e => mark(e.currentTarget)}
        onPointerUp={e => { const target = mark(e.currentTarget, e.clientX, e.clientY); mark(e.currentTarget); onDrop(target) }}
        onKeyDown={e => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
          e.preventDefault()
          onStep(e.key === 'ArrowUp' ? -1 : 1)
        }}><Icon name="grip" /></button>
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
