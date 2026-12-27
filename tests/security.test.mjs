// Two real users against the live API: proves one cannot read or change the other's data.
import { createClient } from '@supabase/supabase-js'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const client = () => createClient(url, key, { auth: { persistSession: false } })
const owner = client(), intruder = client(), visitor = client()
let list, item

async function signUp(db) {
  const email = `ci-${randomUUID().slice(0, 12)}@users.warmup-todo.pages.dev`
  const { data, error } = await db.auth.signUp({ email, password: randomUUID() })
  assert.ifError(error)
  assert.ok(data.session, 'no session: is "Confirm email" off?')
}

before(async () => {
  await signUp(owner)
  await signUp(intruder)
  const l = await owner.from('lists').insert({ name: 'private' }).select().single()
  assert.ifError(l.error)
  list = l.data
  const i = await owner.from('items').insert({ list_id: list.id, text: 'secret' }).select().single()
  assert.ifError(i.error)
  item = i.data
})

after(async () => { if (list) await owner.from('lists').delete().eq('id', list.id) })

for (const table of ['lists', 'items']) {
  test(`signed-out visitors cannot read ${table}`, async () => {
    const { data, error } = await visitor.from(table).select()
    assert.ok(error)
    assert.equal(data, null)
  })
  test(`another user sees no ${table}`, async () => {
    const { data, error } = await intruder.from(table).select()
    assert.ifError(error)
    assert.deepEqual(data, [])
  })
}

test('another user cannot change or delete the data', async () => {
  await intruder.from('lists').update({ name: 'hacked' }).eq('id', list.id)
  await intruder.from('items').update({ done: true }).eq('id', item.id)
  await intruder.from('items').delete().eq('id', item.id)
  await intruder.from('lists').delete().eq('id', list.id)
  const l = await owner.from('lists').select('name').eq('id', list.id).single()
  const i = await owner.from('items').select('done').eq('id', item.id).single()
  assert.equal(l.data?.name, 'private')
  assert.equal(i.data?.done, false)
})

test('another user cannot add items to the list', async () => {
  const { error } = await intruder.from('items').insert({ list_id: list.id, text: 'intrusion' })
  assert.ok(error)
})
