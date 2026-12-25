import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from './skills.mjs';
test('aliases and duplicate requirements',()=>assert.equal(compare('JS','JavaScript JS SQL').score,50));
test('distinct language names',()=>assert.deepEqual(compare('C++ JavaScript C#','Java C C++').found,['C++']));
test('custom terms',()=>assert.equal(compare('Jira Apache Spark','','JIRA,Apache Spark,jira').total,2));
test('no arbitrary score',()=>assert.equal(compare('Java','unknown').score,null));
