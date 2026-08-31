import { SERVICES, slotsStore, json, validDate, nowTyumenParts } from './_shared.mjs';
export default async (req) => {
  if(req.method!=='GET') return json({error:'Метод не поддерживается'},405);
  const u=new URL(req.url); const date=u.searchParams.get('date')||''; const serviceKey=u.searchParams.get('service')||''; const service=SERVICES[serviceKey];
  if(!validDate(date)||!service) return json({error:'Неверная дата или услуга'},400);
  const now=nowTyumenParts(); if(date<now.date) return json({slots:[]});
  const store=slotsStore(); const slots=[];
  for(let min=600; min+service.duration<=1260; min+=30){
    if(date===now.date && min <= now.minutes+15) continue;
    const needed=[]; for(let off=0;off<service.duration;off+=30){const x=min+off; needed.push(`${date}/${String(Math.floor(x/60)).padStart(2,'0')}-${String(x%60).padStart(2,'0')}`)}
    const occupied=await Promise.all(needed.map(k=>store.get(k)));
    if(occupied.every(v=>v===null)){slots.push(`${String(Math.floor(min/60)).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`)}
  }
  return json({date,service:serviceKey,duration:service.duration,slots});
};
