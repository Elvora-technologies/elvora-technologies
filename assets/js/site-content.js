(async()=>{
  const enquiry=document.getElementById('elvora-enquiry-form');
  if(enquiry){const label=document.createElement('label');label.textContent='Project brief attachment (optional, up to 2 MB)';const input=document.createElement('input');input.id='client-attachment';input.type='file';input.accept='.pdf,.txt,.docx,.png,.jpg';input.className='f-input';label.append(input);enquiry.querySelector('button[type=submit]').before(label);}
  const r=await fetch('/api/site');if(!r.ok)return;const {settings:s,caseStudies}=await r.json();
  if(s.headline)document.querySelector('.hero-headline').textContent=s.headline;
  if(s.description)document.querySelector('.hero-desc').textContent=s.description;
  if(s.clientCount){const count=Math.max(0,Number(s.clientCount)||0);document.querySelector('[data-client-count]').textContent=count;document.querySelector('[data-client-count]').dataset.target=count;document.querySelector('.hero-client-proof strong').textContent=count+'+ clients served.';document.querySelector('.client-proof-number').setAttribute('aria-label',`More than ${count} clients served`);}
  function section(title,text){const el=document.createElement('section');el.className='container';el.style.padding='50px 24px';const h=document.createElement('h2');h.textContent=title;const p=document.createElement('p');p.textContent=text;p.style.whiteSpace='pre-wrap';el.append(h,p);return el;}
  if(s.services){const values=s.services.split('\n').filter(x=>x.includes('|'));document.querySelectorAll('#services .bento-card').forEach((card,i)=>{if(!values[i])return;const [title,...description]=values[i].split('|');card.querySelector('.bento-title').textContent=title.trim();card.querySelector('.bento-desc').textContent=description.join('|').trim();card.querySelector('.service-enquire-btn').dataset.serviceName=title.trim();});}
  if(s.faq){const values=s.faq.split('\n').filter(x=>x.includes('|'));document.querySelectorAll('#faq .faq-item-linear').forEach((item,i)=>{if(!values[i])return;const [question,...answer]=values[i].split('|');item.querySelector('.faq-question-linear span').textContent=question.trim();item.querySelector('.faq-answer-linear p').textContent=answer.join('|').trim();});}
  if(caseStudies.length){const host=section('Client stories','Work shared with client approval.');for(const item of caseStudies){const article=document.createElement('article');article.className='pillar-cell';const h=document.createElement('h3');h.textContent=item.title;const p=document.createElement('p');p.textContent=item.detail;article.append(h,p);if(/^https?:\/\//.test(item.url||'')){const a=document.createElement('a');a.href=item.url;a.textContent='View client story';a.rel='noopener';article.append(a);}host.append(article);}document.querySelector('#about').after(host);}
  const contact=document.querySelector('#contact .container');
  const booking=document.createElement('div');booking.className='booking-panel';
  const h=document.createElement('h3');h.textContent='Find a time to talk';booking.append(h);
  if(/^https:\/\//.test(s.bookingUrl||'')){const a=document.createElement('a');a.href=s.bookingUrl;a.textContent='Book a consultation';a.className='btn-solid-white';booking.append(a);}
  else {const f=document.createElement('form');f.innerHTML='<label>Your name<input name="name" required class="f-input" autocomplete="name"></label><label>Email<input name="email" required type="email" class="f-input" autocomplete="email"></label><label>Preferred time (your local time)<input name="startDate" required type="datetime-local" class="f-input"></label><label>What would you like to discuss?<textarea name="detail" class="f-input"></textarea></label><label><input type="checkbox" name="consent" required> I agree to be contacted about this request.</label><button class="btn-solid-white" type="submit">Request a consultation</button><p role="status"></p>';
    f.onsubmit=async event=>{event.preventDefault();const button=f.querySelector('button'),status=f.querySelector('[role=status]');button.disabled=true;try{const d=Object.fromEntries(new FormData(f));d.consent=true;d.startDate=new Date(d.startDate).toISOString();const response=await fetch('/api/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const value=await response.json();if(!response.ok)throw Error(value.error);status.textContent='Request received. Our team will confirm availability.';f.reset();}catch(e){status.textContent=e.message;}finally{button.disabled=false;}};booking.append(f);
  }
  contact.append(booking);
})().catch(()=>{});
// Keep accordion state available to assistive technology.
document.querySelectorAll('.faq-item-linear, .faq-item').forEach((item,index)=>{
  const b=item.querySelector('button'),answer=item.querySelector('.faq-answer-linear, .faq-answer');if(!b)return;
  b.setAttribute('aria-expanded',String(item.classList.contains('active')));if(answer){answer.id||=`faq-answer-${index}`;b.setAttribute('aria-controls',answer.id);}
  const observer=new MutationObserver(()=>b.setAttribute('aria-expanded',String(item.classList.contains('active'))));observer.observe(item,{attributes:true,attributeFilter:['class']});
});
