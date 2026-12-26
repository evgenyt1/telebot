import test from 'node:test'
import assert from 'node:assert/strict'
import {envelope} from './telebot.mjs'

const message = {chat:{type:'private',id:42},from:{id:42},text:'send it',message_id:7}
test('only accepts owner text in their own private chat',()=>{
  for(const change of [{chat:{type:'group',id:42}},{from:{id:41}},{chat:{type:'private',id:41}},{text:null}]){
    assert.equal(envelope({...message,...change},42),null)
  }
})
test('routes a reply by its stored origin',()=>{
  assert.deepEqual(JSON.parse(envelope(message,42,'thread-a')),{messageId:7,replyToThread:'thread-a',text:'send it'})
  assert.equal(JSON.parse(envelope(message,42)).replyToThread,null)
})
