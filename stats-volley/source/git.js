'use strict';
/* Sauvegarde dans un dépôt GitHub (version hébergée uniquement).
   etat.json : l'état courant, partagé entre les appareils. matchs/*.json : un fichier par match, jamais effacé par l'appli.
   La clé d'accès reste dans ce navigateur et n'est envoyée qu'à api.github.com. */
const GIT_KEY='stats-volley-git', PEND_KEY='stats-volley-archives';
const readLS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const writeLS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let git=readLS(GIT_KEY,null), pend=readLS(PEND_KEY,{}), etatSha='', seenSha=null, matches=null, askPublic=false, pickMatch='', flushing=false, pollT;

const enc=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i+=32768)o+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(o)};
const dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function api(path,opt={},cfg=git){
  let r;
  try{r=await fetch('https://api.github.com/repos/'+cfg.repo+path,{cache:'no-store',...opt,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.token}})}
  catch(e){throw {code:'unavailable'}}
  if(r.status===401||r.status===403){const limit=r.headers.get('x-ratelimit-remaining')==='0';throw {code:limit?'unavailable':'denied',status:r.status}}
  if(!r.ok)throw {code:r.status>=500?'unavailable':'http',status:r.status};
  return r.json();
}
async function readFile(path){
  let f;try{f=await api('/contents/'+path)}catch(e){if(e.status===404)return null;throw e}
  const content=f.content||(await api('/git/blobs/'+f.sha)).content;
  return {sha:f.sha,text:dec(content)};
}
const putFile=(path,text,sha,message,keep)=>{const body=JSON.stringify({message,content:enc(text),...(sha?{sha}:{})});
  return api('/contents/'+path,{method:'PUT',body,keepalive:keep&&body.length<60000})};
const stale=e=>e.status===409||e.status===422;
const denied=()=>setTimeout(()=>status('GitHub refuse la clé : vérifiez qu’elle n’a pas expiré et qu’elle a le droit « Contents : Read and write » sur ce dépôt.'),0);

/* ---------- état courant ---------- */
const snapshot=data=>({exists:!!data,data:()=>data,metadata:{fromCache:false,hasPendingWrites:false}});
async function pull(){
  if(!git||!syncRef)return;
  try{
    const f=await readFile('etat.json'), sha=f?f.sha:'';
    if(sha!==seenSha){seenSha=etatSha=sha;receive(snapshot(f?JSON.parse(f.text):null))}
    else syncLater();
    await flush();
  }catch(e){
    if(e.code==='denied'){denied()}
    else status('GitHub injoignable : vos données restent sur cet appareil.');
  }
}
const adapter={async set(value){
  try{
    const r=await putFile('etat.json',JSON.stringify(value),etatSha,'Sauvegarde Stats Volley',document.visibilityState==='hidden');
    etatSha=seenSha=r.content.sha;
  }catch(e){
    if(stale(e)){seenSha=null;await pull();setTimeout(()=>{if(conflict)status('Synchronisation en attente de votre choix')},0);throw {code:'unavailable'}}
    if(e.code==='denied'){denied();throw e}
    throw {code:'unavailable'};
  }
  flush();
}};

/* ---------- un fichier par match ---------- */
const slug=s=>(s||'equipe').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'')||'equipe';
function keepMatch(){
  if(!(S.events.length||S.closed))return;
  if(!S.matchId){S.matchId=S.date+'_'+slug(S.us.name)+'_'+slug(S.them.name)+'_'+Math.random().toString(36).slice(2,6);store0()}
  pend[S.matchId]=stable();writeLS(PEND_KEY,pend);
}
async function flush(){
  if(!git||flushing)return;
  flushing=true;
  try{
    for(const id of Object.keys(pend)){
      const json=pend[id], path='matchs/'+id+'.json', old=await readFile(path);
      if(!old||old.text!==json){await putFile(path,json,old&&old.sha,'Match '+id);matches=null}
      if(pend[id]===json){delete pend[id];writeLS(PEND_KEY,pend)}
    }
  }catch(e){if(e.code==='denied')denied()}
  finally{flushing=false}
}
/* la saisie est regroupée : un envoi 20 secondes après la dernière action, et quand on quitte la page */
syncLater=function(){
  keepMatch();
  if(!syncRef||!ready||conflict)return;
  if(stable()===link.json){status(SYNCED);return}
  status('Enregistré sur le téléphone, envoi vers GitHub dans quelques secondes…');clearTimeout(pushT);pushT=setTimeout(push,20000);
};
const SAVED='✓ Sauvegardé sur GitHub';
const baseStatus=status;
status=text=>baseStatus(text===SYNCED?SAVED:text);

/* ---------- panneau ---------- */
const box=document.createElement('section');box.className='panel';box.id='git';
$('.wrap').appendChild(box);
const label=id=>{const [d,a,b]=id.split('_');return d.split('-').reverse().join('/')+' · '+a.replace(/-/g,' ')+' – '+(b||'').replace(/-/g,' ')};
function panel(msg){
  if(!git){
    box.innerHTML='<h2>Sauvegarde sur GitHub</h2><p class="hint">Vos statistiques, équipes et résultats seront enregistrés dans un dépôt GitHub et récupérés sur vos autres appareils. Utilisez de préférence un dépôt <b>privé</b>.</p>'+
      '<label>Dépôt (compte/nom)<input id="git-repo" value="TTsousGIT/volley-donnees" autocapitalize="off" autocorrect="off" spellcheck="false"></label>'+
      '<label>Clé d’accès GitHub<input id="git-token" type="password" autocomplete="off"></label>'+
      '<p class="hint">Créez la clé sur github.com → Settings → Developer settings → Fine-grained tokens : accès à ce seul dépôt, droit « Contents : Read and write ». Elle reste sur cet appareil.</p>'+
      (msg?'<p class="warn">'+esc(msg)+'</p>':'')+
      '<div class="row"><button type="button" class="primary" data-git="connect">'+(askPublic?'Oui, enregistrer dans un dépôt public':'Connecter')+'</button></div>';
    return;
  }
  box.innerHTML='<h2>Sauvegarde sur GitHub</h2><p class="hint">Dépôt : '+esc(git.repo)+'</p>'+
    '<div class="row"><button type="button" data-git="now">Sauvegarder maintenant</button><button type="button" data-git="list">Voir les matchs sauvegardés</button><button type="button" data-git="off">Oublier la clé</button></div>'+
    (msg?'<p class="warn">'+esc(msg)+'</p>':'')+
    (matches?(matches.length?'<ul class="log">'+matches.map(id=>'<li><span>'+esc(label(id))+'</span><button type="button" data-git="open" data-id="'+esc(id)+'">'+(pickMatch===id?'Confirmer : remplacer la saisie affichée':'Reprendre')+'</button></li>').join('')+'</ul>':'<p class="hint">Aucun match sauvegardé pour l’instant.</p>'):'');
}
async function connect(){
  const cfg={repo:$('#git-repo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\/+$|\.git$/g,''),token:$('#git-token').value.trim()};
  const again=msg=>{panel(msg);$('#git-repo').value=cfg.repo;$('#git-token').value=cfg.token};
  if(!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)||!cfg.token){again('Indiquez le dépôt sous la forme compte/nom, puis la clé.');return}
  let info;
  try{info=await api('',{},cfg)}
  catch(e){again(e.code==='unavailable'?'GitHub injoignable, réessayez.':'Dépôt introuvable, ou la clé n’y a pas accès.');return}
  if(!info.private&&!askPublic){askPublic=true;again('Ce dépôt est public : tout le monde pourra lire les statistiques et les noms des joueurs.');return}
  askPublic=false;git=cfg;writeLS(GIT_KEY,git);
  link={stamp:'',json:''};saveLink();panel();start();
}
function start(){
  if(!git){status('Données sur ce téléphone uniquement. Connectez GitHub en bas de page pour les sauvegarder.');return}
  syncRef=adapter;ready=false;seenSha=null;conflict=null;
  status('Connexion à GitHub…');keepMatch();pull();
  clearInterval(pollT);pollT=setInterval(()=>{if(document.visibilityState==='visible')pull()},60000);
}
async function list(){
  try{
    await flush();
    let files=[];try{files=await api('/contents/matchs')}catch(e){if(e.status!==404)throw e}
    matches=files.filter(f=>f.name.endsWith('.json')).map(f=>f.name.slice(0,-5)).sort().reverse();pickMatch='';panel();
  }catch(e){panel('Impossible de lire la liste : vérifiez la connexion et la clé.')}
}
async function open_(id){
  if(pickMatch!==id){pickMatch=id;panel();return}
  try{
    keepMatch();await flush();
    if(S.matchId&&pend[S.matchId]){panel('Le match affiché n’est pas encore sauvegardé : réessayez avec une connexion.');return}
    const f=await readFile('matchs/'+id+'.json'), o=JSON.parse(f.text);
    if(!Array.isArray(o.events))throw 0;
    /* les équipes enregistrées et les résultats restent ceux d'aujourd'hui */
    S=Object.assign(blank(),o,{view:'stats',showCourt:S.showCourt,teams:S.teams,custom:S.custom,results:S.results,matchId:id});
    S.seq=Math.max(S.seq,o.seq);sel=oppSel=null;who='';filter=0;ask=null;conflict=null;
    pickMatch='';matches=null;save();render();panel();window.scrollTo(0,0);toast('Match repris');
  }catch(e){panel('Impossible de reprendre ce match.')}
}
box.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-git]');if(!b)return;const a=b.dataset.git;
  if(a==='connect')connect();
  else if(a==='now'){keepMatch();push().then(flush).then(()=>{if(!Object.keys(pend).length&&stable()===link.json)toast('Sauvegardé')})}
  else if(a==='list')list();
  else if(a==='open')open_(b.dataset.id);
  else if(a==='off'){git=null;syncRef=null;matches=null;clearInterval(pollT);clearTimeout(pushT);try{localStorage.removeItem(GIT_KEY)}catch(e){}panel();start()}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pull();else flush()});
window.addEventListener('online',pull);
panel();start();
