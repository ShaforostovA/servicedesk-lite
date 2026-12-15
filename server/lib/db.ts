/// <reference types="node" />
import pg from 'pg'
import type { Pool, PoolClient } from 'pg'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createError } from 'h3'
export type DB=PoolClient
let pool:Pool|undefined
export function getPool(){
 if(pool)return pool
 let local:Record<string,string>={}
 try{local=Object.fromEntries(readFileSync(resolve(process.cwd(),'database/.env.local'),'utf8').split(/\r?\n/).filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]))}catch{}
 const password=process.env.SD_DB_APP_PASSWORD||local.SD_DB_APP_PASSWORD
 const url=process.env.SD_DATABASE_URL
 if(!password&&!url)throw createError({statusCode:503,statusMessage:'Database not configured'})
 pool=new pg.Pool(url?{connectionString:url,max:10,connectionTimeoutMillis:5000}:{host:process.env.SD_DB_HOST||'127.0.0.1',port:Number(process.env.SD_DB_PORT||local.SD_DB_PORT||55432),database:'servicedesk',user:'sd_app',password,max:10,connectionTimeoutMillis:5000})
 pool.on('error',()=>console.error('[ServiceDesk] idle database connection error'))
 return pool
}
export async function tx<T>(fn:(db:DB)=>Promise<T>, write=false):Promise<T>{const db=await getPool().connect();try{await db.query('BEGIN');if(write)await db.query('SELECT pg_advisory_xact_lock(827441, 3)');else await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');const result=await fn(db);await db.query('COMMIT');return result}catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}finally{db.release()}}
export function bad(message:string,statusCode=400):never{throw createError({statusCode,statusMessage:statusCode===403?'Forbidden':statusCode===404?'Not found':'Request rejected',data:{message}})}
export function uuid(v:unknown,optional=false):string|null{if(optional&&(v===''||v==null))return null;if(typeof v!=='string'||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(v))return bad('Некорректный идентификатор.');return v}
export function text(v:unknown,max:number,required=true):string{if(typeof v!=='string'||v.length>max||required&&!v.trim())return bad('Проверьте обязательные поля и длину текста.');return v.trim()}
export function bool(v:unknown):boolean{if(typeof v!=='boolean')return bad('Ожидается логическое значение.');return v}
export function num(v:unknown,min:number,max:number):number{if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)return bad(`Ожидается целое число ${min}–${max}.`);return v}
export function array(v:unknown,max=100):unknown[]{if(!Array.isArray(v)||v.length>max)return bad('Некорректный список.');return v}
export function record(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))return bad('Некорректные данные.');return v as Record<string,unknown>}
