const k=require('./node_modules/katex'),fs=require('fs');const a=JSON.parse(fs.readFileSync('tex.json'));let bad=[];
fs.writeFileSync('texo.json',JSON.stringify(a.map(t=>{try{return k.renderToString(t,{displayMode:true,output:'html',strict:false,throwOnError:true})}catch(e){bad.push([t,e.message]);return null}})));
console.log('formulas',a.length,'bad',bad.length,bad.slice(0,8));
