const test=require('node:test'),assert=require('node:assert/strict'),R=require('../range.js');

test('batch rotate deduplicates indices and preserves original plan',()=>{
 const p=[{id:'a',page:0,rotation:0},{id:'a',page:1,rotation:90},{id:'b',page:0,rotation:270}];
 assert.deepEqual(R.editOutput(p,'1, 3, 1','rotate').map(x=>x.rotation),[90,90,0]);
 assert.deepEqual(p.map(x=>x.rotation),[0,90,270]);
});
test('batch remove and ordered extract preserve source identity and orientation',()=>{
 const p=[{id:'a',page:0,rotation:0},{id:'a',page:1,rotation:90},{id:'b',page:0,rotation:270}];
 assert.deepEqual(R.editOutput(p,'1,3','remove'),[p[1]]);
 assert.deepEqual(R.editOutput(p,'3, 1-2, 3','keep'),[p[2],p[0],p[1],p[2]]);
 for(const [range,op] of [['0','keep'],['4','rotate'],['1','unknown']])assert.throws(()=>R.editOutput(p,range,op));
});
test('output review distinguishes repeated source pages and added rotation',()=>{
 const p=[{id:'a',page:0,rotation:0},{id:'a',page:0,rotation:90},{id:'b',page:0,rotation:270}];
 assert.deepEqual(R.review(p),{pages:3,sources:2,duplicates:1,rotated:2});
 assert.deepEqual(R.review([]),{pages:0,sources:0,duplicates:0,rotated:0});
});

test('coverage includes unused documents and counts repeated pages once',()=>{
 const docs=[{id:'a',pages:3},{id:'b',pages:2}],p=[{id:'a',page:0,rotation:0},{id:'a',page:0,rotation:90},{id:'a',page:2,rotation:0}];
 assert.deepEqual(R.coverage(docs,p),[{id:'a',total:3,used:2,missing:[2],repeated:[{page:1,count:2}]},{id:'b',total:2,used:0,missing:[1,2],repeated:[]}]);
 assert.equal(p.length,3);
});
