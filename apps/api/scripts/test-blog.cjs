const {test} = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (mod,file) => {
  mod._compile(ts.transpileModule(require('node:fs').readFileSync(file,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true},
  }).outputText,file);
};
const {BlogAdminController,PublicBlogController} = require('../src/blog.controller.ts');
test('publishing, unpublishing, XML, escaping and private drafts',async()=>{
  process.env.PUBLIC_SITE_URL = 'https://hacklike43.net';
  const rows = new Map();
  const db = {systemSetting:{
    upsert({where,create,update}) {
      const current = rows.get(where.key);
      rows.set(where.key,{...current,...(current?update:create),updatedAt:new Date()});
    },
    findMany({where}) {
      return [...rows.values()].filter(row=>
        (typeof where.key==='string'?row.key===where.key:row.key.startsWith(where.key.startsWith)) &&
        (!where.value || row.value[where.value.path[0]]===where.value.equals));
    },
  }};
  const admin = new BlogAdminController(db), blog = new PublicBlogController(db);
  const post = {title:'Bài mẫu',slug:'bai-mau',description:'</script><script>alert(1)</script>',body:'<img src=x>',published:false};
  const save = published=>admin.save({...post,published},{sub:'test'});
  await save(false);
  assert.equal((await admin.list()).data.length,1);
  assert.doesNotMatch(await blog.page(),/Bài mẫu/);
  assert.doesNotMatch(await blog.sitemap(),/bai-mau/);
  await assert.rejects(blog.page(post.slug),e=>e.getStatus()===404);
  await save(true);
  assert.match(await blog.sitemap(),/https:\/\/hacklike43.net\/blog\/bai-mau/);
  assert.match(await blog.page(),/Bài mẫu/);
  const html = await blog.page(post.slug);
  assert.doesNotMatch(html,/<img src=x>|<script>alert/);
  assert.match(html,/BlogPosting/);
  await save(false);
  await assert.rejects(blog.page(post.slug),e=>e.getStatus()===404);
  assert.doesNotMatch(await blog.sitemap(),/bai-mau/);
});
