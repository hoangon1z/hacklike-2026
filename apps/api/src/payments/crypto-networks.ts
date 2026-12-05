import { createHash } from 'node:crypto';
import { getAddress } from 'ethers';
export const CRYPTO_NETWORKS={
 BSC:{label:'BNB Smart Chain (BEP20)',method:'USDT_BEP20',chainId:'0x38',decimals:18,token:'0x55d398326f99059ff775485246999027b3197955',rpc:'https://bsc-rpc.publicnode.com'},
 TRX:{label:'TRON (TRC20)',method:'USDT_TRC20',chainId:'',decimals:6,token:'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',rpc:'https://api.trongrid.io'},
 ETH:{label:'Ethereum (ERC20)',method:'USDT_ERC20',chainId:'0x1',decimals:6,token:'0xdac17f958d2ee523a2206206994597c13d831ec7',rpc:'https://ethereum-rpc.publicnode.com'},
 POLYGON:{label:'Polygon',method:'USDT_POLYGON',chainId:'0x89',decimals:6,token:'0xc2132d05d31c914a87c6611c10748aeb04b58e8f',rpc:'https://polygon-bor-rpc.publicnode.com'},
} as const;
export type CryptoNetwork=keyof typeof CRYPTO_NETWORKS;
const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function tronHex(address:string){
 let n=0n;for(const c of address){const i=alphabet.indexOf(c);if(i<0)throw new Error('INVALID_TRON_ADDRESS');n=n*58n+BigInt(i);}
 const raw=Buffer.from(n.toString(16).padStart(50,'0'),'hex');
 const body=raw.subarray(0,21),checksum=createHash('sha256').update(createHash('sha256').update(body).digest()).digest().subarray(0,4);
 if(raw.length!==25||body[0]!==0x41||!checksum.equals(raw.subarray(21)))throw new Error('INVALID_TRON_ADDRESS');
 return body.subarray(1).toString('hex');
}
export function receivingAddress(network:CryptoNetwork,address:string){
 const value=address.trim();
 if(network==='TRX'){if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(value))throw new Error('INVALID_TRON_ADDRESS');tronHex(value);return value;}
 if(!/^0x[0-9a-f]{40}$/i.test(value)||/^0x0{40}$/i.test(value))throw new Error('INVALID_EVM_ADDRESS');
 return getAddress(value).toLowerCase();
}
export function rpcQuantity(value:string){if(!/^0x[0-9a-f]+$/i.test(value))throw new Error('INVALID_RPC_QUANTITY');const n=Number(BigInt(value));if(!Number.isSafeInteger(n)||n<0)throw new Error('INVALID_RPC_QUANTITY');return n;}
