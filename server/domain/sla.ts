export interface WorkCalendar { startHour:number; endHour:number; weekdays:number[] }
export const defaultCalendar:WorkCalendar={startHour:9,endHour:18,weekdays:[1,2,3,4,5]}
export function validCalendar(c:WorkCalendar):boolean {return Number.isInteger(c.startHour)&&Number.isInteger(c.endHour)&&c.startHour>=0&&c.endHour<=24&&c.startHour<c.endHour&&Array.isArray(c.weekdays)&&c.weekdays.length>0&&c.weekdays.every(x=>Number.isInteger(x)&&x>=0&&x<=6)}
/** Working hours in UTC, minute-based, end exclusive. No holidays in this release. */
export function addWorkMinutes(start:Date,minutes:number,c:WorkCalendar=defaultCalendar):Date {
 if(!Number.isFinite(start.getTime())||!Number.isInteger(minutes)||minutes<0||minutes>525600||!validCalendar(c))throw new Error('Invalid SLA input')
 let cursor=new Date(start);let remain=minutes*60000
 while(remain>0){const from=new Date(cursor);from.setUTCHours(c.startHour,0,0,0);const to=new Date(cursor);to.setUTCHours(c.endHour,0,0,0)
  if(!c.weekdays.includes(cursor.getUTCDay())||cursor>=to){cursor.setUTCHours(24,0,0,0);continue}
  if(cursor<from)cursor=from
  const available=to.getTime()-cursor.getTime();if(remain<=available)return new Date(cursor.getTime()+remain)
  remain-=available;cursor.setUTCHours(24,0,0,0)
 }
 return cursor
}
