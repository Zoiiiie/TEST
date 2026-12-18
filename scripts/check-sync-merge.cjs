const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('site/sync.js', 'utf8');
const env = { Storage: class {}, document: { getElementById: () => true }, window: {} };
vm.runInNewContext(source.slice(0, source.indexOf('  const dialog=')) + 'window.merge=mergeBundle;})();',env);
const bundle = (journal,note) => ({tasks:{},reflections:{day:{journal,note}},knowledge:{entries:[],topics:[]}});
const base=bundle('A','B'),mobile=bundle('A','手机修改'),web=bundle('电脑修改','B');
const conflicts=[];
const resolve=(path,local,remote)=>{conflicts.push(path);return remote;};
const merge=(l,r,b)=>JSON.parse(JSON.stringify(env.window.merge(l,r,b,resolve)));
assert.deepEqual(merge(mobile,web,base),bundle('电脑修改','手机修改'));
assert.equal(conflicts.length,0);
merge(bundle('手机修改同一字段','B'),web,base);
assert.equal(conflicts.length,1);
assert.deepEqual(merge(mobile,web,mobile),web);
console.log('通过：首次登录、不同字段合并、同字段冲突');
const date='2026-01-02',first='2026-01-03',second='2026-01-04';
function locationBundle(to){
  const value=bundle('A','B'),task={id:'carry',title:'迁移验收',children:[]};
  if(to!==date)task.dateChanges=[{id:date+'|'+to,from:date,to}];
  value.tasks[date]={work:[],life:[]};
  value.tasks[to]={work:[task],life:[]};return value;
}
const original=locationBundle(date);
const together=merge(locationBundle(first),locationBundle(first),original);
assert.equal(Object.values(together.tasks).flatMap(d=>d.work).length,1);
const separate=merge(locationBundle(first),locationBundle(second),original);
assert.equal(Object.values(separate.tasks).flatMap(d=>d.work).length,1);
assert.equal(separate.tasks[second].work[0].id,'carry');
console.log('通过：离线两端移动至相同或不同日期，只保留一个有效任务');
function nested(parent){
 const x=locationBundle(date),w=x.tasks[date].work,t=w.pop();
 for(const id of ['A','B','C'])w.push({id,children:id===parent?[t]:[]});
 return x;
}
assert.deepEqual(merge(nested('B'),nested('C'),nested('A')),nested('C'));
