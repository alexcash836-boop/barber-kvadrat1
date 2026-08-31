import crypto from 'node:crypto';
import { SERVICES, BARBER, slotsStore, bookingsStore, json, slotKeys, validDate, validTime, timeToMin, nowTyumenParts, escapeHtml, telegram } from './_shared.mjs';
export default async (req) => {
  if(req.method!=='POST') return json({error:'Метод не поддерживается'},405);
  let body; try{body=await req.json()}catch{return json({error:'Неверные данные'},400)}
  const {service:serviceKey,date,time,name,phone,note=''}=body||{}; const service=SERVICES[serviceKey];
  if(!service||!validDate(date)||!validTime(time)) return json({error:'Выберите услугу, дату и время'},400);
  const cleanName=String(name||'').trim().slice(0,60); const cleanPhone=String(phone||'').trim(); const cleanNote=String(note||'').trim().slice(0,300);
  if(cleanName.length<2 || !/^\+7\d{10}$/.test(cleanPhone)) return json({error:'Проверьте имя и телефон'},400);
  const start=timeToMin(time); if(start<600 || start%30!==0 || start+service.duration>1260) return json({error:'Это время недоступно'},400);
  const now=nowTyumenParts(); if(date<now.date || (date===now.date && start<=now.minutes+15)) return json({error:'Нельзя записаться на прошедшее время'},400);
  const id=crypto.randomUUID(); const cancelToken=crypto.randomBytes(24).toString('hex'); const slotStore=slotsStore(); const bookingStore=bookingsStore(); const keys=slotKeys(date,time,service.duration);
  const existing=await Promise.all(keys.map(k=>slotStore.get(k))); if(existing.some(Boolean)) return json({error:'Это время уже заняли. Выберите другое.'},409);
  try{
    for(const key of keys) await slotStore.set(key,id);
    const verify=await Promise.all(keys.map(k=>slotStore.get(k))); if(verify.some(v=>v!==id)) throw new Error('Слот уже занят');
    const booking={id,cancelToken,service:serviceKey,serviceName:service.name,duration:service.duration,price:service.price,date,time,name:cleanName,phone:cleanPhone,note:cleanNote,barber:BARBER,createdAt:new Date().toISOString()};
    await bookingStore.setJSON(`booking/${id}`,booking);
    const text=`✂️ <b>НОВАЯ ЗАПИСЬ — КВАДРАТ</b>\n\n👤 Клиент: <b>${escapeHtml(cleanName)}</b>\n📞 Телефон: <b>${escapeHtml(cleanPhone)}</b>\n🧔 Барбер: <b>${BARBER}</b>\n🛠 Услуга: <b>${service.name}</b>\n📅 Дата: <b>${date}</b>\n🕒 Время: <b>${time}</b>\n⏱ Длительность: <b>${service.duration} мин</b>\n💰 Стоимость: <b>${service.price} ₽</b>${cleanNote?`\n📝 Комментарий: ${escapeHtml(cleanNote)}`:''}`;
    await telegram(text);
    return json({ok:true,booking});
  }catch(e){
    await bookingStore.delete(`booking/${id}`).catch(()=>{});
    for(const key of keys){try{if(await slotStore.get(key)===id) await slotStore.delete(key)}catch{}}
    if(e.message==='Слот уже занят') return json({error:'Это время только что заняли. Выберите другое.'},409);
    console.error(e); return json({error:'Запись не создана. Проверьте настройку Telegram и повторите.'},500);
  }
};
