const test=require('node:test'),assert=require('node:assert/strict'),R=require('../range.js');
test('ordered ranges and duplicates',()=>assert.deepEqual(R.parse('3, 1-2, 3',5,10),[2,0,1,2]));
test('inclusive page boundaries',()=>assert.deepEqual(R.parse('1-3',3,3),[0,1,2]));
test('invalid and reversed ranges',()=>{for(const x of ['','0','3-1','1-4','1,','1.5','-1','1e2'])assert.throws(()=>R.parse(x,3,200))});
test('bounded output plan',()=>{assert.throws(()=>R.parse('1-3',3,2));assert.throws(()=>R.parse('1,1',3,1));assert.throws(()=>R.parse('1',3,0))});
