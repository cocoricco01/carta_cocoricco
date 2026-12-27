export const WEBSITE:string;
export const OFFICIAL:string;
export function initial(seed:any,demo?:boolean):any;
export function action(s:any,b:any,admin?:boolean,now?:number):any;
export function chat(s:any,customer:string,text:string,now?:number,extracted?:any):any;
export function receipt(s:any,customer:string,media:string,hash:string,ocr:any):any;
export function command(s:any,sender:string,text:string,role:string,now?:number):any;
