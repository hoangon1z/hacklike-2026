"""Browser regression: mocked API; no real wallet access, transfers, or ledger writes."""
import os
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.support.ui import WebDriverWait,Select
options=webdriver.ChromeOptions()
for arg in ['--headless','--no-sandbox','--disable-dev-shm-usage','--window-size=1440,1000']:options.add_argument(arg)
options.binary_location='/usr/bin/chromium'
d=webdriver.Chrome(service=Service('/app/chromedriver'),options=options)
mock=r'''
const networks=[{network:'BSC',label:'BNB Smart Chain (BEP20)',method:'USDT_BEP20'},{network:'TRX',label:'TRON (TRC20)',method:'USDT_TRC20'},{network:'ETH',label:'Ethereum (ERC20)',method:'USDT_ERC20'},{network:'POLYGON',label:'Polygon',method:'USDT_POLYGON'}];
window.testState={rows:[],posted:[],wallets:[],copied:null};
Object.defineProperty(window,'ethereum',{get(){throw new Error('Wallet connection is forbidden');}});
Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.testState.copied=value;}}});
window.fetch=async(url,options={})=>{
 const p=String(url),state=window.testState;let data;
 if(p.includes('/auth/me'))data={id:'qr-browser',email:'test@example.invalid',displayName:'Test',role:location.search.includes('admin')?'SUPER_ADMIN':'CUSTOMER',status:'ACTIVE',wallet:{balance:String(state.rows.reduce((sum,r)=>sum+Number(r.creditedVnd||0),0)),reserved:'0'}};
 else if(p.includes('/health/capabilities'))data={banking:true,bankAccounts:[{id:'bank',bankName:'MBBank',last4:'0000'}],usdt:true,usdtBep20:true,cryptoNetworks:networks,usdtRate:25000};
 else if(p.endsWith('/txid')){data=state.rows.find(r=>p.includes(r.publicId));data.submittedTxHash=JSON.parse(options.body).txId;data.status='CONFIRMING';}
 else if(p.includes('/payments/deposits')){
  if(options.method==='POST'){
   const b=JSON.parse(options.body);state.posted.push(b);const crypto=b.method!=='BANKING',network=networks.find(n=>n.method===b.method)?.network;
   data={id:'r'+state.rows.length,publicId:'DEP-'+(state.rows.length+1),method:b.method,status:'WAITING',requestedVnd:String(crypto?b.amountUsdt*25000:b.amountVnd),creditedVnd:null,verificationProvider:crypto?'CRYPTO_TXID':'SEPAY',expectedUsdt:crypto?String(b.amountUsdt):null,paymentCode:'TEST',network,destinationAddress:crypto?'0x'+'a'.repeat(40):null,expiresAt:new Date(Date.now()+1800000).toISOString(),banking:crypto?null:{id:'bank',bankName:'MBBank',accountNumber:'0000',accountName:'TEST'}};
   state.rows.unshift(data);
  }else data=state.rows;
 }else if(p.includes('/admin/crypto-wallets')){
  if(options.method==='POST'){const b=JSON.parse(options.body);data={id:'w'+state.wallets.length,...b,enabled:true,assignedUserId:null,assignedUser:null,lastError:null};state.wallets.push(data);}else data=state.wallets;
 }else if(p.includes('/admin/settings'))data={supportTelegram:'',supportFanpage:'',usdtRate:25000,providerRateMultiplier:25000,defaultMarkupPercent:20,minimumSafeMarginPercent:2,providerLowBalanceThreshold:2000000,bankingEnabled:true,usdtBep20Enabled:true,preventLossSales:true,readiness:{bankingCredentials:true,usdtWallet:true}};
 else data=[];
 return new Response(JSON.stringify({success:true,data}),{status:200,headers:{'content-type':'application/json'}});
};
'''
d.execute_cdp_cmd('Page.addScriptToEvaluateOnNewDocument',{'source':mock})
def wait(fn):return WebDriverWait(d,18).until(lambda _:fn())
def button(text):return next(x for x in d.find_elements(By.TAG_NAME,'button') if x.text==text)
try:
 d.get(os.environ['DEPOSIT_TEST_URL']+'/deposit')
 wait(lambda:bool(d.find_elements(By.CSS_SELECTOR,'.tabs button')))
 button('USDT BEP20').click()
 wait(lambda:bool(d.find_elements(By.ID,'deposit-network')))
 assert len(Select(d.find_element(By.ID,'deposit-network')).options)==4
 button('10 USDT').click();button('Tạo yêu cầu nạp').click()
 wait(lambda:bool(d.find_elements(By.CSS_SELECTOR,'.payment-qr-panel svg')))
 panel=d.find_element(By.CSS_SELECTOR,'.payment-instruction')
 assert '0x'+'a'*40 in panel.text and '10' in panel.text and '250.000' in panel.text and 'BEP20' in panel.text
 assert not any('MetaMask' in b.text or 'kết nối' in b.text.lower() for b in d.find_elements(By.TAG_NAME,'button'))
 assert not d.find_elements(By.CSS_SELECTOR,'input[placeholder="0x…"]')
 d.find_element(By.CSS_SELECTOR,'button[aria-label="Sao chép địa chỉ ví nhận"]').click()
 wait(lambda:d.execute_script('return window.testState.copied')=='0x'+'a'*40)
 assert d.execute_script('return window.testState.posted.find(r=>r.method!=="BANKING").amountUsdt')==10
 assert not d.find_elements(By.CSS_SELECTOR,'dialog[open]')
 field=d.find_element(By.CSS_SELECTOR,'input[placeholder="Dán mã giao dịch USDT"]');field.send_keys('0x'+'b'*64)
 button('Kiểm tra giao dịch').click()
 wait(lambda:d.execute_script("return window.testState.rows.find(r=>r.method==='USDT_BEP20').status")=='CONFIRMING')
 d.set_window_size(390,844)
 assert d.execute_script("const p=document.querySelector('.payment-instruction');return p.getBoundingClientRect().right<=innerWidth&&p.scrollWidth<=p.clientWidth")
 d.execute_script("const row=window.testState.rows.find(r=>r.method==='USDT_BEP20');row.status='COMPLETED';row.creditedVnd=row.requestedVnd;")
 wait(lambda:bool(d.find_elements(By.CSS_SELECTOR,'dialog[open]')))
 assert 'Nạp tiền thành công' in d.find_element(By.CSS_SELECTOR,'dialog[open]').text
 print('PASS customer: separate tabs, four networks, whole USDT/VND quote, QR/address copy, TxID submission without wallet connection, pending→completed and mobile layout',flush=True)
 d.set_window_size(1440,1000);d.get(os.environ['DEPOSIT_TEST_URL']+'/admin/settings?admin')
 wait(lambda:bool(d.find_elements(By.ID,'crypto-wallet-network')))
 for network,address in [('BSC','0x'+'a'*40),('TRX','TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'),('ETH','0x'+'b'*40),('POLYGON','0x'+'c'*40)]:
  Select(d.find_element(By.ID,'crypto-wallet-network')).select_by_value(network)
  field=d.find_element(By.ID,'crypto-wallet-address');field.clear();field.send_keys(address)
  button('Thêm ví nhận').click()
  wait(lambda:any(address in r.text for r in d.find_elements(By.CSS_SELECTOR,'.crypto-wallet-row')))
 assert len(d.find_elements(By.CSS_SELECTOR,'.crypto-wallet-row'))==4
 print('PASS admin: add multiple receiving addresses across BEP20, TRC20, Ethereum and Polygon',flush=True)
finally:d.quit()
