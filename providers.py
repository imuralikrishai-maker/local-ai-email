import time,base64,json,datetime,html.parser,re
from urllib.parse import urlsplit
import requests,msal
from google_auth_oauthlib.flow import InstalledAppFlow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request

class SetupError(Exception): pass
def read(url,key,**params):
    r=requests.get(url,headers={'Authorization':'Bearer '+key,'Prefer':'outlook.body-content-type="text"'},params=params,timeout=25,allow_redirects=False)
    r.raise_for_status()
    return r.json()

class Plain(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts=[]
    def handle_data(self,d):self.parts.append(d)
def bodypart(p,kind):
    if p.get('filename'):return ''
    if p.get('mimeType')==kind:
        return base64.urlsafe_b64decode(p['body'].get('data','')).decode(errors='replace')
    return ' '.join(filter(None,(bodypart(x,kind) for x in p.get('parts',[]))))
def gmail(home,old,progress):
    scope='https://www.googleapis.com/auth/gmail.readonly'
    if old:
        c=Credentials.from_authorized_user_info(old,[scope])
        if not c.valid:c.refresh(Request())
    else:
        client=home/'credentials.json'
        if not client.exists():raise SetupError('Add credentials.json using Accounts first.')
        client.chmod(0o600)
        info=json.loads(client.read_text())['installed']
        info.update(auth_uri='https://accounts.google.com/o/oauth2/auth',token_uri='https://oauth2.googleapis.com/token')
        flow=InstalledAppFlow.from_client_config({'installed':info},[scope],autogenerate_code_verifier=True)
        progress('Choose a Google account in your browser.')
        c=flow.run_local_server(host='127.0.0.1',port=0,timeout_seconds=180,prompt='select_account consent',authorization_prompt_message=None,success_message='Return to Daymail.')
    def get(path,**params):return read('https://gmail.googleapis.com/gmail/v1/users/me/'+path,c.token,**params)
    address=get('profile')['emailAddress']
    ids=get('messages',labelIds='INBOX',maxResults=50).get('messages',[])
    fresh=[]
    for n,item in enumerate(ids):
        progress(f'{address} · {n+1} / {len(ids)}')
        m=get('messages/'+item['id'],format='full')
        p=m['payload']
        h={x['name'].lower():x['value'] for x in p.get('headers',[])}
        body=bodypart(p,'text/plain')
        if not body:
            parser=Plain()
            parser.feed(bodypart(p,'text/html'))
            body=' '.join(parser.parts)
        fresh.append((m['id'],h.get('from','Unknown'),h.get('subject','(No subject)'),(body.strip() or m.get('snippet',''))[:12000],time.time()-int(m['internalDate'])/1000,m['labelIds']+(['List'] if 'list-unsubscribe' in h else []),m['threadId']))
    return address,json.loads(c.to_json()),fresh

def outlook(home,old,progress):
    cfg=home/'microsoft-client-id.txt'
    cid=old['client'] if old else cfg.read_text().strip() if cfg.exists() else ''
    if not re.fullmatch(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}',cid):
        raise SetupError('Save your Microsoft application ID in Accounts first.')
    cache=msal.SerializableTokenCache()
    if old:cache.deserialize(old['cache'])
    app=msal.PublicClientApplication(cid,authority='https://login.microsoftonline.com/common',token_cache=cache,timeout=25)
    scopes=['Mail.Read','User.Read']
    if old:
        accounts=app.get_accounts()
        result=app.acquire_token_silent(scopes,account=accounts[0]) if len(accounts)==1 else None
    else:
        progress('Choose a Microsoft account in your browser.')
        result=app.acquire_token_interactive(scopes,prompt='select_account',timeout=180)
    if not result or 'access_token' not in result:raise SetupError('Microsoft sign-in required. Add Outlook again or check administrator consent.')
    def get(path,**params):return read('https://graph.microsoft.com/v1.0/me'+path,result['access_token'],**params)
    profile=get('',**{'$select':'mail,userPrincipalName'})
    address=profile.get('mail') or profile['userPrincipalName']
    progress('Reading '+address)
    data=get('/mailFolders/inbox/messages',**{'$top':50,'$orderby':'receivedDateTime desc','$select':'id,subject,from,receivedDateTime,isRead,importance,flag,body,webLink'})
    fresh=[]
    for m in data['value']:
        sender=(m.get('from') or {}).get('emailAddress',{})
        labels=[] if m['isRead'] else ['UNREAD']
        if m.get('importance')=='high' or m.get('flag',{}).get('flagStatus')=='flagged':labels.append('STARRED')
        body=m['body']['content']
        if m['body']['contentType'].lower()=='html':
            parser=Plain()
            parser.feed(body)
            body=' '.join(parser.parts)
        url=m.get('webLink') or ''
        parts=urlsplit(url)
        if parts.scheme!='https' or parts.hostname not in ('outlook.live.com','outlook.office.com','outlook.office365.com','outlook.cloud.microsoft'):url=''
        fresh.append((m['id'],sender.get('name','')+' <'+sender.get('address','Unknown')+'>',m.get('subject') or '(No subject)',body[:12000],time.time()-datetime.datetime.fromisoformat(m['receivedDateTime']).timestamp(),labels,url))
    return address,dict(client=cid,cache=cache.serialize()),fresh
