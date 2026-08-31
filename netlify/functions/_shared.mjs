import { getStore } from '@netlify/blobs';
export const SERVICES = {
  haircut: { name: 'Стрижка головы', duration: 30, price: 1500 },
  beard: { name: 'Оформление бороды', duration: 30, price: 1500 },
  combo: { name: 'Комплекс', duration: 60, price: 2500 }
};
export const BARBER = 'Денис Швецов';
export const TZ = 'Asia/Yekaterinburg';
export const slotsStore = () => getStore({ name: 'kvadrat-slots', consistency: 'strong' });
export const bookingsStore = () => getStore({ name: 'kvadrat-bookings', consistency: 'strong' });
export const json = (data, status=200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store' } });
export function slotKeys(date,time,duration){
  const [h,m]=time.split(':').map(Number); const total=h*60+m; const keys=[];
  for(let off=0;off<duration;off+=30){const mins=total+off;keys.push(`${date}/${String(Math.floor(mins/60)).padStart(2,'0')}-${String(mins%60).padStart(2,'0')}`)}
  return keys;
}
export function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)}
export function validTime(s){return /^\d{2}:\d{2}$/.test(s)}
export function timeToMin(t){const [h,m]=t.split(':').map(Number);return h*60+m}
export function nowTyumenParts(){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const o=Object.fromEntries(parts.map(p=>[p.type,p.value])); return {date:`${o.year}-${o.month}-${o.day}`,minutes:Number(o.hour)*60+Number(o.minute)};
}
export function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':'&quot;',"'":"&#039;"}[c]))}
export async function telegram(text){
  const token=process.env.TELEGRAM_BOT_TOKEN, chatId=process.env.TELEGRAM_CHAT_ID;
  if(!token || !chatId) throw new Error('Telegram не настроен в переменных Netlify');
  const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chatId,text,parse_mode:'HTML',disable_web_page_preview:true})});
  const data=await r.json(); if(!r.ok || !data.ok) throw new Error(data.description||'Ошибка Telegram'); return data;
}
