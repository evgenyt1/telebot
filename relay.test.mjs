import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

const gateway=randomUUID()
async function connect(t,source) {
  const dir=mkdtempSync(join(tmpdir(),'relay-'))
  const cli=join(dir,'t3')
  writeFileSync(cli,'#!/bin/sh\nprintf "%s\\n" "$@" > "$0.args"\ncat > "$0.input"\n',{mode:0o700})
  const client=new Client({name:'test',version:'1'})
  t.after(async()=>{await client.close();rmSync(dir,{recursive:true,force:true})})
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[join(import.meta.dirname,'relay.mjs'),gateway,cli],
    env:{T3CODE_THREAD_ID:source}
  }))
  return {client,cli,send:message=>client.callTool({name:'telegram_notify',arguments:{message}})}
}

test('discovers one tool and passes literal text and the caller via stdin',async t=>{
  const source='thread:delegate:'+randomUUID()+'%2Fsample'
  const {client,cli,send}=await connect(t,source)
  const {tools}=await client.listTools()
  assert.deepEqual(tools.map(tool=>tool.name),['telegram_notify'])
  assert.deepEqual(Object.keys(tools[0].inputSchema.properties),['message'])
  const message='Review?\n"$(echo hello)"'
  assert.equal((await send(message)).isError,false)
  assert.equal(readFileSync(cli+'.args','utf8'),'thread\nsend\n'+gateway+'\n-\n')
  assert.deepEqual(JSON.parse(readFileSync(cli+'.input','utf8').split('\n')[1]),{sourceThread:source,message})
})
for(const source of ['',gateway,'--help','bad\nid']) test('rejects unusable context '+source.slice(0,7),async t=>{
  const {cli,send}=await connect(t,source)
  assert.equal((await send('test')).isError,true)
  assert.equal(existsSync(cli+'.input'),false)
})

test('stdin fallback preserves the source and rejects empty messages',async t=>{
  const {spawnSync}=await import('node:child_process')
  const source='mcp:launch:'+randomUUID()
  const {cli}=await connect(t,source)
  const run=input=>spawnSync(process.execPath,[join(import.meta.dirname,'relay.mjs'),gateway,cli,'--stdin'],{input,env:{...process.env,T3CODE_THREAD_ID:source}})
  assert.equal(run('  ').status,1)
  assert.equal(existsSync(cli+'.input'),false)
  assert.equal(run('Hello\n').status,0)
  assert.deepEqual(JSON.parse(readFileSync(cli+'.input','utf8').split('\n')[1]),{sourceThread:source,message:'Hello'})
})
