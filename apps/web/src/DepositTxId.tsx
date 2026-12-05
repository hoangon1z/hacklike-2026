import {useState} from 'react';
import {api,ApiError,errorText} from './api';
import {DepositRecord} from './useDepositMonitor';
export function DepositTxId({request,onAccepted}:{request:DepositRecord;onAccepted:(request:DepositRecord)=>void}){
 const [value,setValue]=useState(request.submittedTxHash??''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(){if(busy)return;setBusy(true);setMessage('');try{const row=await api<DepositRecord>(`/payments/deposits/${request.publicId}/txid`,{method:'POST',body:JSON.stringify({txId:value.trim()})});onAccepted(row);setMessage('Đã nhận TxID. Hệ thống đang kiểm tra giao dịch trên blockchain.');}catch(e){setMessage(errorText(e instanceof ApiError?e.code:'INTERNAL_ERROR'));}finally{setBusy(false);}}
 if(['COMPLETED','OVERPAID','MANUAL_REVIEW','REJECTED'].includes(request.status))return null;
 return <section className="crypto-wallet-settings" style={{marginTop:20}}><h3>Xác nhận đã chuyển USDT</h3><p>Sau khi chuyển tiền, sao chép mã giao dịch (TxID) từ ví hoặc sàn và dán bên dưới. Chỉ gửi giao dịch của bạn; không gửi thêm tiền khi đang chờ xác nhận.</p>
 <label htmlFor={`txid-${request.publicId}`}>TxID</label><input id={`txid-${request.publicId}`} className="input" value={value} maxLength={66} onChange={e=>setValue(e.target.value.trim())} placeholder="Dán mã giao dịch USDT" disabled={busy}/>
 <button className="primary" disabled={busy||!/^(0x)?[a-f0-9]{64}$/i.test(value)} onClick={submit}>{busy?'Đang gửi…':'Kiểm tra giao dịch'}</button>
 {request.verificationError&&<p className="form-error" role="alert">{request.verificationError}</p>}{message&&<p role="status">{message}</p>}
 </section>;
}
