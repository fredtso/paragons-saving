const form=document.querySelector('#signup');
const notice=document.querySelector('#result');
const button=form.querySelector('button');
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled)return;
  const values=new FormData(form);
  button.disabled=true;
  notice.textContent='Saving…';
  try {
    const response=await fetch('/api/signup',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:values.get('name'),email:values.get('email'),accepted:values.has('accepted')})});
    if (!response.ok) throw Error();
    const result=await response.json();
    if(result.ok!==true || typeof result.receipt!=='string' || !['pending_approval','approved','declined'].includes(result.status)) throw Error();
    const status={pending_approval:'Saved for approval',approved:'Already approved',declined:'Already declined'};
    notice.textContent=status[result.status]+'. Receipt: '+result.receipt;
  } catch {notice.textContent='Could not confirm a save. Check the sample details and retry; the same email won’t create a second request.';}
  finally {button.disabled=false;}
});
