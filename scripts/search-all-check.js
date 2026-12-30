'use strict';
const assert=require('node:assert/strict');
const clients=require.resolve('../server/supabase');
const make=(id,cat='dakwerken')=>({partner_id:id,profile_status:'published',primary_category_id:cat,public_snapshot:{displayName:'Test '+id,slug:'test-'+id,publicSnapshotVersion:1,primaryCategoryId:cat,services:[]}});
let rows=[make(1),make(2,'badkamer'),make(3),{...make(4),profile_status:'draft'},make(5),make(6)];
rows[4].public_snapshot=null;
rows[5].public_snapshot.primaryCategoryId='badkamer';
const db={from(table){
 let list=rows.slice();
 return {select(){return this},eq(k,v){list=list.filter(r=>r[k]===v);return this},order(){return this},
 range(a,b){return {data:list.slice(a,b+1)}},in(k,ids){return {data:ids.map(id=>table==='partners'?{id,account_status:id===3?'inactive':'active'}:{partner_id:id,draft:{service_area:{mode:'heel_belgie'}}})}}};
}};
require.cache[clients]={exports:{createAdminClient:()=>db}};
const search=require('../server/marketplace-public').searchProfessionals;
(async()=>{
 rows[0].public_snapshot.logoUrl='https://example.org/public-logo.png';
 assert.equal((await search({})).total,2);
 assert.equal((await search({category:'dakwerken'})).results[0].logoUrl,rows[0].public_snapshot.logoUrl);
 assert.equal((await search({category:'badkamer'})).results[0].logoUrl,null);
 assert.equal((await search({category:'dakwerken'})).total,1);
 assert.equal((await search({category:'badkamer'})).results[0].slug,'test-2');
 assert.equal((await search({category:'onbekend'})).code,'not_found');
 assert.equal((await search({postcode:'2100'})).total,2);
 assert.equal((await search({includeUnpriced:'false'})).total,0);
 rows=Array.from({length:1001},(_,i)=>make(i+10));
 const last=await search({page:84,pageSize:12});
 assert.equal(last.total,1001);assert.equal(last.results.length,5);
 rows=[];assert.equal((await search({})).total,0);
 console.log('Search: browse, category, visibility, location, pricing, 1001 profiles, empty OK');
})().catch(e=>{console.error(e);process.exitCode=1});
