import test from 'node:test';import assert from 'node:assert';import {score,evaluate} from './core.js';
const r:any={category:'Bags',name:'black bag',description:'laptop bag',location:'library',time:'2026-12-09T10:00',tags:[]};
test('similar scores high',()=>assert.ok(score(r,r).total>=70));
test('unrelated scores low',()=>assert.ok(score(r,{...r,category:'Keys',name:'key',description:'steel',location:'gate',time:'2026-01-01'}).total<45));
test('wrong answer rejected',()=>assert.equal(evaluate(['blue keychain'],['red']).status,'REJECTED'));
test('right answer still reviewed',()=>assert.equal(evaluate(['blue keychain'],['blue keychain']).status,'PENDING_REVIEW'));
