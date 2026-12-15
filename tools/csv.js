const fs=require("fs");
module.exports=function(file){const t=fs.readFileSync(file,"utf8").replace(/^﻿/,"");const rows=[];let row=[],f="",q=false;
for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++;}else q=false;}else f+=c;}else if(c=='"')q=true;else if(c==','){row.push(f);f="";}else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;row.push(f);f="";if(row.length>1)rows.push(row);row=[];}else f+=c;}
if(f||row.length){row.push(f);rows.push(row);}
const h=rows.shift();return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]||"").trim()])));};
