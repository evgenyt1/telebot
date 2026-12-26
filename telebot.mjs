import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {setTimeout as sleep} from 'node:timers/promises'

export function envelope(message, owner, source) {
  if (message?.chat?.type !== 'private' || message.chat.id !== owner ||
      message.from?.id !== owner || !message.text) return null
  return JSON.stringify({messageId:message.message_id, replyToThread:source ?? null, text:message.text})
}

async function main([command, source]) {
  process.umask(0o077)
  const dir = homedir() + '/.config/telebot/'
  const token = readFileSync(dir+'token','utf8').trim()
  const {owner,thread,offset} = JSON.parse(readFileSync(dir+'config.json','utf8'))
  if (!Number.isSafeInteger(owner) || !thread || !Number.isSafeInteger(offset)) throw Error('Invalid config')
  const db = new DatabaseSync(dir+'state.sqlite')
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS replies(id INTEGER PRIMARY KEY, source TEXT); CREATE TABLE IF NOT EXISTS cursor(id INTEGER PRIMARY KEY, next INTEGER)')
  db.prepare('INSERT OR IGNORE INTO cursor VALUES(1,?)').run(offset)
  async function api(method, body) {
    const response = await fetch('https://api.telegram.org/bot'+token+'/'+method, {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
      signal:AbortSignal.timeout(45000)
    })
    const data = await response.json()
    if (!data.ok) throw Error('Telegram '+response.status)
    return data.result
  }
  if (command === 'send') {
    const text = readFileSync(0,'utf8').trim()
    if (!text || text.length > 4096) throw Error('Invalid message length')
    const sent = await api('sendMessage',{chat_id:owner,text})
    if (source) db.prepare('INSERT INTO replies VALUES(?,?)').run(sent.message_id,source)
    console.log('Sent',sent.message_id)
    return
  }
  if (command !== 'listen') throw Error('Expected listen or send')
  for (;;) {
    try {
      const next = db.prepare('SELECT next FROM cursor').get().next
      const updates = await api('getUpdates',{offset:next,timeout:25,allowed_updates:['message']})
      for (const update of updates) {
        const m = update.message
        const reply = m?.reply_to_message?.message_id
        const origin = reply && db.prepare('SELECT source FROM replies WHERE id=?').get(reply)?.source
        const payload = envelope(m,owner,origin)
        if (payload) {
          const input = 'Telebot owner via Telegram. Answer via node telebot.mjs send using stdin. For a relay reply, forward to replyToThread via t3_thread_send unless directed otherwise. Owner message JSON:\n'+payload
          const result = spawnSync('t3',['thread','send',thread,'-'],{input,timeout:30000})
          if (result.status !== 0) throw Error('T3 unavailable')
        }
        db.prepare('UPDATE cursor SET next=?').run(update.update_id+1)
      }
    } catch (error) {
      console.error(new Date().toISOString(), error.name, error.message === 'T3 unavailable' ? error.message : 'Polling failed')
      await sleep(5000)
    }
  }
}

if (import.meta.main) main(process.argv.slice(2)).catch(error=>{
  console.error('Telebot failed',error.name)
  process.exitCode=1
})
