'use strict';

function privateINR(paise) {
  return '₹'+(paise/100).toLocaleString('en-IN',{maximumFractionDigits:2});
}

function describeRisk(r) {
  return [
    'Max loss '+visitor.money(r.maxLossUsd)+' · Lock at '+visitor.money(r.lockEquityUsd),
    r.dailyOpeningPercent ? 'Daily loss '+r.dailyOpeningPercent+'%' : 'No daily cap',
    'Hold '+r.minimumHoldMinutes+' min',r.maxPositions+' open at once',
    r.maxDailyTrades ? r.maxDailyTrades+' trades/day' : 'Unlimited daily trades',
    'Pause after 3 losses '+r.lossPauseMinutes+' min',r.notes
  ].filter(Boolean).join(' · ');
}

function privatePanel(identity) {
  const {root}=panel('Create an invitation','Only the invited verified account can see the price. Each recipient gets a separate single-use link.');
  const form=node(root,'form','','inv-form');
  form.id='privateForm';
  form.innerHTML=`
    <label>Offer type<select name="kind"><option>Personal</option><option>Group</option><option>VIP</option></select></label>
    <label id="vipPayment" hidden>Razorpay mode
      <select name="paymentMode" required disabled>
        <option value="">Choose a payment mode</option>
        <option value="test">Test Mode · ₹0 debit</option>
        <option value="live">Live Mode · real payment</option>
      </select></label>
    <label>Trading plan<select name="amount"></select></label>
    <label class="inv-wide"><span id="recipientHint">Email, optional name</span><textarea name="recipients" required rows="2" placeholder="client@example.com, Client name"></textarea></label>
    <label>Fee currency<select name="currency"><option value="INR">INR (₹)</option><option value="USD">USD ($)</option></select></label>
    <label><span id="feeLabel">Final package fee (INR)</span><input name="packageFee"  required type="number" min="1" step="0.01"></label>
    <label>Free additional accounts<select name="extra"><option>0</option><option>1</option><option>2</option></select></label>
    <label>Included resets per account<select name="resets"><option>0</option><option>1</option><option>2</option><option>3</option></select></label>
    <label>Valid for (hours)<input name="hours" type="number" required min="1" max="8760" value="24"></label>
    <label>Offer code (optional)<input name="code" maxlength="32" placeholder="Automatically applied"></label>
    <div class="inv-wide inv-form" id="vipLimits" hidden>
      <label>Overall drawdown %<input type="number" required name="drawdown" min=".01" max="100" step=".01"></label>
      <label>Daily loss % (0 = unlimited)<input type="number" required name="daily" min="0" max="100" step=".01"></label>
      <label>Hold (minutes)<input type="number" required name="hold" min="0" max="1440"></label>
      <label>Max open positions<input type="number" required name="positions" min="1" max="100"></label>
      <label>Trades/day (0 = unlimited)<input type="number" required name="trades" min="0" max="10000"></label>
      <label>3-loss pause (minutes)<input type="number" required name="pause" min="0" max="1440"></label>
      <label class="inv-wide">Additional trading terms<textarea name="notes" maxlength="600" rows="2"></textarea></label>
    </div>
    <p class="inv-wide note" id="invSummary"></p>
    <button class="primary" type="submit">Create private link(s) →</button>
    <output role="status" class="inv-wide"></output>`;
  const fields=form.elements;
  const message=form.querySelector('output');
  for (const [size,plan] of FundedOffer.plans) fields.amount.add(new Option(plan.name+' · '+visitor.money(size),size));
  function defaults(){
    const plan=FundedOffer.plans.get(Number(fields.amount.value));

    const pro=Number(fields.amount.value)>=250000;
    const limits=pro?[7.5,0,5,10,0,60]:[4,1,15,1,10,120];
    ['drawdown','daily','hold','positions','trades','pause'].forEach((k,i)=>fields[k].value=limits[i]);
  }
  function preview(){
    const plan=FundedOffer.plans.get(Number(fields.amount.value));
    const rupees=fields.currency.value==='INR';
    $('feeLabel').textContent='Final package fee ('+fields.currency.value+')';
    fields.packageFee.max=rupees?'':String(plan.regular);
    const fee=Number(fields.packageFee.value);
    const vip=fields.kind.value==='VIP';
    fields.packageFee.placeholder=vip && rupees ? 'Minimum ₹1' : '';
    $('vipLimits').hidden=$('vipPayment').hidden=fields.paymentMode.disabled=!vip;
    const testing=vip && fields.paymentMode.value==='test';
    form.querySelector('button').textContent=testing?'Create test VIP link →':'Create private link(s) →';
    $('recipientHint').textContent=fields.kind.value==='Group'?'Up to 50 recipients · one email, optional name per line':'Email, optional name';
    const hint = testing ? 'TEST · No debit, trading account or commission. ' :
      vip && !fields.paymentMode.value ? 'Select Test or Live. ' : 'LIVE · Real payment. ';
    $('invSummary').textContent=hint+(1+Number(fields.extra.value))+' × '+plan.name+' · Regular fee per account '+visitor.money(plan.regular)+
      (testing?' · Test amount ':' · Total payable ')+(rupees?privateINR(Math.round(fee*100)):visitor.money(fee))+' · No additional offer or combo discounts';
  }
  let requestId=crypto.randomUUID();
  fields.amount.onchange=()=>{defaults();preview();};
  fields.currency.onchange=()=>{fields.packageFee.value='';preview();};
  form.oninput=()=>{requestId=crypto.randomUUID();preview();};
  defaults();
  preview();
  const history=panel('Invitations','Copy each link individually and mark it sent after sharing. Views count after verification.');
  const searchBox=node(history.root,'input');
  searchBox.type='search';
  searchBox.placeholder='Filter loaded invitations';
  const table=node(history.root,'div');
  const more=button(history.root,'Load older',()=>load(true));
  button(history.heading,'Refresh',()=>load(false));
  let rows=[],serial=0;
  const api=body=>FundedOffer.call('private',identity,body);
  async function load(append){
    const version=++serial;
    more.disabled=true;
    try {
      const last=append && rows.at(-1);
      const result=await api({action:'list',cursor:last?{createdAt:last.createdAt,id:last.id}:null});
      if (!root.isConnected || version!==serial) return;
      rows=append?rows.concat(result.rows):result.rows;
      more.hidden=result.rows.length<100;
      draw();
    } catch (error) {message.textContent=error.message;}
    finally {if(version===serial) more.disabled=false;}
  }
  function draw(){
    table.replaceChildren();
    const term=searchBox.value.trim().toLowerCase();
    grid(table,['Recipient','Package','Status / expiry','Actions'],rows.filter(row=>
      [row.email,row.name,row.code,row.status,row.id].join(' ').toLowerCase().includes(term)),(row,cell)=>{
      const who=cell();
      node(who,'strong',row.name||row.kind);
      node(who,'div',row.email);
      const offer=cell();
      node(offer,'strong',row.testMode?'TEST MODE · ₹0 debit':'LIVE MODE');
      node(offer,'strong',row.quantity+' × '+visitor.money(row.amount)+' for '+(row.feePaise?privateINR(row.feePaise):visitor.money(row.feeUsd)));
      node(offer,'div',row.kind+' · '+row.resets+' resets each · '+row.code);
      const details=node(offer,'details');
      node(details,'summary','Trading terms');
      node(details,'p',describeRisk(row.riskTerms));
      const state=cell();
      node(state,'strong',row.status);
      node(state,'div',new Date(row.expiresAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST');
      if(row.paymentId) node(state,'small',row.paymentId);
      const actions=node(cell(),'div','','actions');
      if(row.revokedAt || row.paidAt) return;
      async function update(action,hours){
        await api({action,id:row.id,hours});
        await load(false);
      }
      if(row.status!=='Expired'){
        button(actions,'Copy link',async el=>{
          const url='https://twsenterprises.in/funded-offer.html?id='+row.id+(row.kind==='VIP'?'#vip':'');
          try {await navigator.clipboard.writeText(url);el.textContent='Copied ✓';}
          catch {prompt('Copy invitation',url);}
        },'primary');
        if(!row.sentAt && !row.viewedAt) button(actions,'Mark sent',()=>update('sent'));
      }
      button(actions,'Extend',()=>{
        const hours=prompt('Additional hours from expiry or now, whichever is later','24');
        if(hours) return update('extend',Number(hours));
      });
      button(actions,'Revoke',()=>{
        if(confirm('Revoke the invitation for '+row.email+'? An in-progress payment may require review.')) return update('revoke');
      },'reject');
    });
  }
  searchBox.oninput=draw;
  form.onsubmit=async event=>{
    event.preventDefault();
    const payload=Object.fromEntries(new FormData(form));
    if(payload.currency==='INR') payload.feePaise=Math.round(Number(payload.packageFee)*100);
    else payload.feeUsd=Number(payload.packageFee);
    delete payload.packageFee;
    for(const k of ['amount','resets','hours','drawdown','daily','hold','positions','trades','pause']) payload[k]=Number(payload[k]);
    payload.quantity=1+Number(payload.extra);
    const submit=form.querySelector('button');
    submit.disabled=true;
    message.textContent='Creating invitations…';
    try {
      const testing=payload.kind==='VIP' && payload.paymentMode==='test';
      if (payload.kind==='VIP' && !testing && (payload.paymentMode!=='live' ||
        !confirm('Create a LIVE invitation? The recipient will pay real money.'))) {
        message.textContent='No invitation created.';
        return;
      }
      const result=await api({...payload,action:testing?'createTest':'create',requestId});
      form.reset();
      requestId=crypto.randomUUID();
      defaults();
      preview();
      message.textContent=(testing?'TEST · ':'LIVE · ')+result.ids.length+' created. Copy the links below.';
      searchBox.value='';
      await load(false);
      if(root.isConnected) history.root.scrollIntoView({block:'start'});
    } catch(error){message.textContent=error.message;}
    finally {submit.disabled=false;}
  };
  load(false);
}
