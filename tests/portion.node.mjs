import test from 'node:test';
import assert from 'node:assert/strict';
import { correctPortion as correct } from '../public/portion-demo/portion.mjs';
const source = Object.freeze({name:'示例',weight_g:200,calories:261,protein:5.4,carbs:56,fat:0.6});
test('half portion scales all nutrients without mutating the recognition',()=>assert.deepEqual(correct(source,100),{name:'示例',weight_g:100,calories:131,protein:2.7,carbs:28,fat:0.3}));
test('baseline restores original including metadata',()=>assert.deepEqual(correct(source,200),source));
test('invalid inputs cannot create false zeros, NaN or Infinity',()=>{
 for (const n of [0,-1,Infinity,NaN]) { assert.equal(correct(source,n),null); assert.equal(correct({...source,weight_g:n},120),null); }
 assert.equal(correct({...source,calories:-10},120),null);
 assert.equal(correct({...source,protein:NaN},120),null);
});
