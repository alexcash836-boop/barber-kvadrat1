const УСЛУГИ = {
  haircut: { name: 'Стрижка головы', duration: 30, price: 1500 },
  beard: { name: 'Оформление бороды', duration: 30, price: 1500 },
  combo: { name: 'Комплекс', duration: 60, price: 2500 }
};
const форма = document.getElementById('форма-записи');
const дата = document.getElementById('дата');
const время = document.getElementById('время');
const сеткаВремени = document.getElementById('сетка-времени');
const статусВремени = document.getElementById('статус-времени');
const сообщение = document.getElementById('сообщение');
const кнопкаОтправить = document.getElementById('отправить');
const диалог = document.getElementById('успех-диалог');
const секцияМоя = document.getElementById('моя-запись');
const карточкаМоя = document.getElementById('карточка-моей-записи');
let установка;

function локальнаяДата(d = new Date()) {
  const y = d.getFullYear(); const m = String(d.getMonth()+1).padStart(2,'0'); const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
const сегодня = new Date();
const через30 = new Date(); через30.setDate(через30.getDate()+30);
дата.min = локальнаяДата(сегодня); дата.max = локальнаяДата(через30);

function выбраннаяУслуга(){ return УСЛУГИ[new FormData(форма).get('service')]; }
function форматДаты(iso){ return new Intl.DateTimeFormat('ru-RU',{weekday:'long',day:'numeric',month:'long'}).format(new Date(`${iso}T12:00:00`)); }
function деньги(n){ return new Intl.NumberFormat('ru-RU').format(n)+' ₽'; }

async function загрузитьВремя(){
  время.value=''; сеткаВремени.innerHTML='';
  if(!дата.value){ статусВремени.textContent='Выберите дату'; return; }
  статусВремени.textContent='Проверяем свободное время…';
  try{
    const serviceKey = new FormData(форма).get('service');
    const r = await fetch(`/.netlify/functions/availability?date=${encodeURIComponent(дата.value)}&service=${serviceKey}`,{cache:'no-store'});
    const data = await r.json();
    if(!r.ok) throw new Error(data.error || 'Не удалось получить время');
    статусВремени.textContent = data.slots.length ? `Свободно: ${data.slots.length} вариантов` : 'На эту дату свободного времени нет';
    data.slots.forEach(t => {
      const b=document.createElement('button'); b.type='button'; b.className='слот'; b.textContent=t; b.setAttribute('role','radio'); b.setAttribute('aria-checked','false');
      b.addEventListener('click',()=>{ document.querySelectorAll('.слот').forEach(x=>{x.classList.remove('выбран');x.setAttribute('aria-checked','false')}); b.classList.add('выбран'); b.setAttribute('aria-checked','true'); время.value=t; });
      сеткаВремени.appendChild(b);
    });
  }catch(e){ статусВремени.textContent='Не удалось загрузить время. Обновите страницу.'; }
}

document.querySelectorAll('input[name="service"]').forEach(x=>x.addEventListener('change',загрузитьВремя));
дата.addEventListener('change',загрузитьВремя);
document.querySelectorAll('.карточка-услуги').forEach(card=>card.addEventListener('click',()=>{
  const radio = document.querySelector(`input[name="service"][value="${card.dataset.service}"]`); radio.checked=true; radio.dispatchEvent(new Event('change')); document.getElementById('запись').scrollIntoView({behavior:'smooth'});
}));

function нормТелефон(v){ const d=v.replace(/\D/g,''); if(d.length===11 && (d[0]==='7'||d[0]==='8')) return '+7'+d.slice(1); if(d.length===10) return '+7'+d; return null; }
форма.addEventListener('submit', async e=>{
  e.preventDefault(); сообщение.className='сообщение'; сообщение.textContent='';
  const fd = new FormData(форма); const phone = нормТелефон(String(fd.get('phone')||''));
  if(!fd.get('name')?.trim()){ сообщение.classList.add('ошибка'); сообщение.textContent='Введите имя.'; return; }
  if(!phone){ сообщение.classList.add('ошибка'); сообщение.textContent='Введите корректный номер телефона.'; return; }
  if(!fd.get('date')){ сообщение.classList.add('ошибка'); сообщение.textContent='Выберите дату.'; return; }
  if(!fd.get('time')){ сообщение.classList.add('ошибка'); сообщение.textContent='Выберите свободное время.'; return; }
  кнопкаОтправить.disabled=true; кнопкаОтправить.textContent='Записываем…';
  try{
    const payload={service:fd.get('service'),date:fd.get('date'),time:fd.get('time'),name:fd.get('name').trim(),phone,note:String(fd.get('note')||'').trim()};
    const r=await fetch('/.netlify/functions/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const data=await r.json();
    if(!r.ok){ if(r.status===409) загрузитьВремя(); throw new Error(data.error || 'Не удалось записаться'); }
    localStorage.setItem('kvadratBooking',JSON.stringify(data.booking));
    document.getElementById('текст-подтверждения').textContent=`${data.booking.serviceName}, ${форматДаты(data.booking.date)} в ${data.booking.time}. Барбер: Денис Швецов.`;
    показатьМоюЗапись(); диалог.showModal(); форма.reset(); document.querySelector('input[value="haircut"]').checked=true; дата.value=''; время.value=''; сеткаВремени.innerHTML=''; статусВремени.textContent='Выберите дату';
  }catch(err){ сообщение.classList.add('ошибка'); сообщение.textContent=err.message; }
  finally{ кнопкаОтправить.disabled=false; кнопкаОтправить.textContent='Подтвердить запись'; }
});

document.getElementById('закрыть-диалог').addEventListener('click',()=>диалог.close());
async function отменитьЗапись(){
  const b=JSON.parse(localStorage.getItem('kvadratBooking')||'null'); if(!b) return;
  if(!confirm('Отменить эту запись? Время снова станет свободным.')) return;
  try{
    const r=await fetch('/.netlify/functions/cancel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:b.id,cancelToken:b.cancelToken})}); const data=await r.json();
    if(!r.ok) throw new Error(data.error||'Не удалось отменить запись'); localStorage.removeItem('kvadratBooking'); показатьМоюЗапись(); alert('Запись отменена.');
  }catch(e){ alert(e.message); }
}
function показатьМоюЗапись(){
  const b=JSON.parse(localStorage.getItem('kvadratBooking')||'null');
  if(!b){ секцияМоя.classList.add('скрыто'); карточкаМоя.innerHTML=''; return; }
  секцияМоя.classList.remove('скрыто');
  карточкаМоя.innerHTML=`<p class="надстрока">Подтверждено</p><h3>${b.serviceName}</h3><div class="детали"><div><small>Дата</small><b>${форматДаты(b.date)}</b></div><div><small>Время</small><b>${b.time}</b></div><div><small>Барбер</small><b>Денис Швецов</b></div><div><small>Стоимость</small><b>${деньги(b.price)}</b></div></div><button id="отменить" class="кнопка кнопка-опас" type="button">Отменить запись</button>`;
  document.getElementById('отменить').addEventListener('click',отменитьЗапись);
}
показатьМоюЗапись();

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();установка=e;document.getElementById('кнопка-установки').classList.remove('скрыто')});
document.getElementById('кнопка-установки').addEventListener('click',async()=>{if(!установка)return;установка.prompt();await установка.userChoice;установка=null;document.getElementById('кнопка-установки').classList.add('скрыто')});
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/service-worker.js'));
