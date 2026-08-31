import { bookingsStore, slotsStore, json, slotKeys, escapeHtml, telegram } from './_shared.mjs';
export default async (req)=>{
  if(req.method!=='POST') return json({error:'Метод не поддерживается'},405);
  let body; try{body=await req.json()}catch{return json({error:'Неверные данные'},400)}
  const {id,cancelToken}=body||{}; if(!id||!cancelToken) return json({error:'Нет данных записи'},400);
  const bs=bookingsStore(), ss=slotsStore(); const b=await bs.get(`booking/${id}`,{type:'json'}); if(!b) return json({error:'Запись уже отсутствует'},404); if(b.cancelToken!==cancelToken) return json({error:'Нельзя отменить эту запись'},403);
  const keys=slotKeys(b.date,b.time,b.duration);
  try{
    await telegram(`❌ <b>ОТМЕНА ЗАПИСИ — КВАДРАТ</b>\n\n👤 Клиент: <b>${escapeHtml(b.name)}</b>\n📞 Телефон: <b>${escapeHtml(b.phone)}</b>\n🛠 Услуга: <b>${b.serviceName}</b>\n📅 Дата: <b>${b.date}</b>\n🕒 Время: <b>${b.time}</b>`);
    await bs.delete(`booking/${id}`);
    for(const k of keys){if(await ss.get(k)===id) await ss.delete(k)}
    return json({ok:true});
  }catch(e){console.error(e);return json({error:'Не удалось отменить запись. Позвоните в барбершоп.'},500)}
};
