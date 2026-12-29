const endpoint = 'https://www.googleapis.com/drive/v3/files';
const folderType = 'application/vnd.google-apps.folder';
export class DriveFull extends Error {}

export class Drive {
  private access = '';
  private expires = 0;
  private folders = new Map<string, Promise<string>>();
  constructor(private config: {id: string; secret: string; refresh: string; root: string}) {}

  private async token() {
    if (Date.now() < this.expires) return this.access;
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      body: new URLSearchParams({client_id:this.config.id, client_secret:this.config.secret,
        refresh_token:this.config.refresh, grant_type:'refresh_token'}),
    });
    if (!res.ok) throw Error('Google authorization failed. Reconnect Drive.');
    const data = await res.json() as {access_token:string; expires_in:number};
    if (!data.access_token) throw Error('Missing Google access token');
    this.access = data.access_token;
    this.expires = Date.now() + (data.expires_in - 60) * 1000;
    return this.access;
  }

  private async request(url:string, init:RequestInit = {}, allowMissing=false) {
    const headers = new Headers(init.headers);
    headers.set('Authorization', 'Bearer ' + await this.token());
    const res = await fetch(url, {...init, headers, signal:AbortSignal.timeout(90000)});
    if (res.status===401) this.expires=0;
    if (res.status===403) {
      const body = await res.json().catch(()=>null) as {error?:{errors?:{reason:string}[]}}|null;
      if (body?.error?.errors?.some(e=>e.reason==='storageQuotaExceeded')) {
        throw new DriveFull('Google Drive storage full');
      }
    }
    if (!res.ok && !(allowMissing && res.status===404)) throw Error('Drive request failed ('+res.status+')');
    return res;
  }

  private async folder(parent:string, name:string) {
    if (!/^[\w -]+$/.test(name) || !/^[\w-]+$/.test(parent)) throw Error('Invalid folder');
    const query = new URLSearchParams({q:"'"+parent+"' in parents and trashed=false and mimeType='"+folderType+"' and name='"+name+"'",
      fields:'files(id)',pageSize:'1'});
    const res = await this.request(endpoint+'?'+query);
    const {files} = await res.json() as {files:{id:string}[]};
    if (files.length) return files[0].id;
    const created = await this.request(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name, parents:[parent],mimeType:folderType})});
    return (await created.json() as {id:string}).id;
  }

  async put(path:string[], name:string, mimeType:string, bytes:Uint8Array) {
    let parent=this.config.root;
    for(const part of path) {
      const key=parent+'/'+part;
      if(!this.folders.has(key)) this.folders.set(key,this.folder(parent,part).catch(err=>{
        this.folders.delete(key);
        throw err;
      }));
      parent=await this.folders.get(key)!;
    }
    // A folder's sharing settings can change while its ID is cached.
    // Check the destination before transmitting any paid content or backup.
    const check = await this.request(endpoint+'/'+encodeURIComponent(parent)+
      '?fields=mimeType,shared,ownedByMe,trashed');
    const target = await check.json() as {
      mimeType:string; shared:boolean; ownedByMe:boolean; trashed:boolean;
    };
    if (target.mimeType!==folderType || target.shared!==false ||
        target.ownedByMe!==true || target.trashed!==false) {
      throw Error('PaperOne requires a private, active Drive folder owned by the connected account.');
    }
    const metadata=JSON.stringify({name,mimeType,parents:[parent]});
    const upload='https://www.googleapis.com/upload/drive/v3/files?fields=id,size&uploadType=';
    let res:Response;
    if (bytes.length>5*1024*1024) {
      const start=await this.request(upload+'resumable',{
        method:'POST',headers:{'Content-Type':'application/json','X-Upload-Content-Type':mimeType,
          'X-Upload-Content-Length':String(bytes.length)},body:metadata,
      });
      const location=new URL(start.headers.get('location') || '');
      if (location.origin!=='https://www.googleapis.com') throw Error('Unexpected Drive upload host');
      res=await this.request(location.href,{method:'PUT',headers:{'Content-Type':mimeType},
        body:new Uint8Array(bytes)});
    } else {
      const boundary=crypto.randomUUID();
      const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',
        metadata,'\r\n--'+boundary+'\r\nContent-Type: '+mimeType+'\r\n\r\n',new Uint8Array(bytes),
        '\r\n--'+boundary+'--\r\n']);
      res=await this.request(upload+'multipart',{
        method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
    }
    const file=await res.json() as {id:string;size:string};
    if(!file.id || Number(file.size)!==bytes.length) throw Error('Incomplete Drive upload');
    return file.id;
  }

  async read(id:string) {
    const res=await this.request(endpoint+'/'+encodeURIComponent(id)+'?alt=media',{},true);
    return res.ok ? res.body : null;
  }

  async trash(id:string) {
    await this.request(endpoint+'/'+encodeURIComponent(id),{method:'PATCH',
      headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})},true);
  }
}

const {GOOGLE_CLIENT_ID:id, GOOGLE_CLIENT_SECRET:secret, GOOGLE_REFRESH_TOKEN:refresh,
  GOOGLE_DRIVE_FOLDER_ID:root}=process.env;
if ((id || secret || refresh || root) && !(id && secret && refresh && root))
  throw Error('Incomplete Google Drive configuration');
export const drive = id && secret && refresh && root ? new Drive({id,secret,refresh,root}) : null;
const {GOOGLE_SECOND_REFRESH_TOKEN:secondRefresh, GOOGLE_SECOND_FOLDER_ID:secondRoot}=process.env;
if ((secondRefresh || secondRoot) && (!drive || !secondRefresh || !secondRoot || secondRoot===root || secondRefresh===refresh))
  throw Error('Configure a separate second Drive account and folder.');
export const secondDrive = id && secret && secondRefresh && secondRoot
  ? new Drive({id,secret,refresh:secondRefresh,root:secondRoot}) : null;
