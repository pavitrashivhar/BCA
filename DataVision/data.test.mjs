import test from 'node:test';
import assert from 'node:assert/strict';
import {csv,aggregate,numeric,encode} from './data.mjs';
test('CSV multiline and quotes',()=>assert.deepEqual(csv('a,b\r\n"x,y","a""b\nc"'),[['a','b'],['x,y','a"b\nc']]));
test('aggregate handles negatives and blanks',()=>{
 const result=aggregate([['A','-5'],['A','15'],['B',''],['C','₹1,000']],0,1,'Average');
 assert.deepEqual(result.series,[['A',5],['C',1000]]);
 assert.equal(result.total,1010);
 assert.equal(numeric(''),null);
});
test('CSV resists formula execution',()=>assert.equal(encode([['=1+1']]),'"\'=1+1"'));
