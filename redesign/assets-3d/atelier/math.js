// Exact decimal comparisons for quantity and scale limits. No presets or storage.
function amount(value){
  const s=value.trim();
  if(!/^(?:\d{1,9}(?:[.,]\d{1,9})?|[.,]\d{1,9})$/.test(s)) return null;
  const [whole,frac='']=s.replace(',','.').split('.');
  const n=BigInt(whole+frac.padEnd(9,'0'));
  return n>0n?n:null;
}
function calculate(values){
  if(values.some(v=>!v.trim())) return {state:'blank'};
  const [m,v,d]=values.map(amount);
  if(!m||!v||!d) return {state:'invalid'};
  const total=m*1000n;
  if(d>total) return {state:'mass'};
  const conc=Number(total)/Number(v);
  const vol=Number(d*v)/Number(total*1000000000n);
  return {state:d*v>total*1000000000n?'range':'ok',conc,per:conc/100,vol,units:vol*100};
}
function numberText(n,lang){
  return n.toLocaleString(lang==='es'?'es-ES':'en-US',{maximumSignificantDigits:8,useGrouping:false});
}
