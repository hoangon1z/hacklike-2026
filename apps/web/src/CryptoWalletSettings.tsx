import {useEffect,useState} from 'react';
import {api,ApiError,errorText} from './api';
type Wallet={id:string;label:string;network:string;address:string;enabled:boolean;assignedUserId:string|null;assignedUser:{email:string}|null;checkedAt:string|null;lastError:string|null};
const networks={BSC:'BNB Smart Chain (BEP20)',TRX:'TRON (TRC20)',ETH:'Ethereum (ERC20)',POLYGON:'Polygon'};
export function CryptoWalletSettings(){
 const [rows,setRows]=useState<Wallet[]>([]),[network,setNetwork]=useState('BSC'),[label,setLabel]=useState(''),[address,setAddress]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const load=()=>api<Wallet[]>('/admin/crypto-wallets').then(setRows);
 useEffect(()=>{load().catch(()=>setMessage('Chưa tải được danh sách ví nhận.'));},[]);
 async function save(){setBusy(true);setMessage('');try{await api('/admin/crypto-wallets',{method:'POST',body:JSON.stringify({network,label:label.trim()||networks[network as keyof typeof networks],address:address.trim()})});setAddress('');setLabel('');await load();setMessage('Đã thêm địa chỉ nhận.');}catch(e){setMessage(errorText(e instanceof ApiError?e.code:'INTERNAL_ERROR'));}finally{setBusy(false);}}
 async function toggle(row:Wallet){setBusy(true);setMessage('');try{await api(`/admin/crypto-wallets/${row.id}`,{method:'PATCH',body:JSON.stringify({enabled:!row.enabled})});await load();}catch(e){setMessage(errorText(e instanceof ApiError?e.code:'INTERNAL_ERROR'));}finally{setBusy(false);}}
 return <section className="crypto-wallet-settings">
  <h3>Ví nhận USDT</h3>
  <p>Mỗi ví nhận dùng chung cho nhiều khách trên cùng mạng. Hệ thống tạo số USDT có phần lẻ riêng cho từng yêu cầu và tự quét blockchain để cộng tiền; khách không cần nhập TxID. Khách phải chuyển chính xác số USDT hiển thị.</p>
  <label htmlFor="crypto-wallet-network">Mạng</label><select id="crypto-wallet-network" className="input" value={network} onChange={e=>setNetwork(e.target.value)}>{Object.entries(networks).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
  <label htmlFor="crypto-wallet-label">Tên ví</label><input id="crypto-wallet-label" className="input" value={label} maxLength={80} onChange={e=>setLabel(e.target.value)} placeholder="Ví nhận 01"/>
  <label htmlFor="crypto-wallet-address">Địa chỉ nhận đầy đủ</label><input id="crypto-wallet-address" className="input" value={address} onChange={e=>setAddress(e.target.value)} placeholder={network==='TRX'?'Địa chỉ TRON bắt đầu bằng T':'Địa chỉ bắt đầu bằng 0x'}/>
  <button type="button" className="secondary" disabled={busy||!address.trim()} onClick={save}>Thêm ví nhận</button>
  {message&&<p role="status">{message}</p>}
  {rows.map(row=><article key={row.id} className="crypto-wallet-row"><div><strong>{row.label} · {networks[row.network as keyof typeof networks]??row.network}</strong><p>{row.address}</p><small>Ví nhận dùng chung</small>{row.lastError&&<p className="form-error">{row.lastError}</p>}</div><button type="button" className="secondary" disabled={busy} onClick={()=>toggle(row)}>{row.enabled?'Tắt nhận lệnh mới':'Bật nhận lệnh mới'}</button></article>)}
 </section>;
}
