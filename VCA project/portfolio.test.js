const test=require('node:test');
const assert=require('node:assert/strict');
const {importUser,renderPortfolio}=require('./portfolio');
test('import, filter, render and escape',async()=>{
 const profile=await importUser('demo',async url=>({ok:true,json:()=>url.includes('/repos')?
 [{fork:true},{archived:true},{name:'Demo',language:'JS',description:'<script>alert(1)</script>',homepage:'javascript:alert(1)',html_url:'https://example.org/demo'}]:{login:'demo'}}));
 assert.equal(profile.projects.length,1);
 assert.equal(profile.skills,'JS');
 for(const theme of ['Studio','Midnight','Editorial']){
   const html=renderPortfolio({...profile,theme});
   assert.match(html,/https:\/\/example.org\/demo/);
   assert.doesNotMatch(html,/<script|javascript:/);
   assert.match(html,/&lt;script&gt;/);
 }
 profile.projects[0].visible=false;
 assert.doesNotMatch(renderPortfolio(profile),/Selected projects/);
});
test('missing user',()=>assert.rejects(importUser('abc',async()=>({status:404})),/not found/));
