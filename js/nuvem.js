// TabReader · Firebase: login (Authentication) e dados na conta (Cloud Firestore)
/* O SDK do Firebase é carregado do CDN do Google só quando há configuração
   (js/firebase-config.js). Estrutura no Firestore:
     usuarios/{uid}               → {settings, ex, routine, atualizadoEm}
     usuarios/{uid}/tabs/{tabId}  → uma tab (nome, texto, progresso...)
   Regras: firestore.rules (cada pessoa só lê e escreve o que é seu). */
import {FIREBASE_CONFIG} from './firebase-config.js';

const V='10.12.2',CDN=`https://www.gstatic.com/firebasejs/${V}/`;
export const configured=!!FIREBASE_CONFIG;
let A=null,F=null,auth=null,db=null,ready=null;

export function init(){
  if(!configured)return Promise.resolve(false);
  if(!ready)ready=(async()=>{
    const [appM,authM,fsM]=await Promise.all([import(CDN+'firebase-app.js'),import(CDN+'firebase-auth.js'),import(CDN+'firebase-firestore.js')]);
    A=authM;F=fsM;
    const app=appM.initializeApp(FIREBASE_CONFIG);
    auth=authM.getAuth(app);auth.useDeviceLanguage();          // e-mails do Firebase em português
    try{db=fsM.initializeFirestore(app,{localCache:fsM.persistentLocalCache({tabManager:fsM.persistentMultipleTabManager()})});}
    catch(e){db=fsM.getFirestore(app);}                       // sem cache offline (navegador antigo ou modo privado)
    return true;
  })();
  return ready;
}

/* ---------- autenticação ---------- */
export async function onUser(cb){if(!(await init()))return ()=>{};return A.onAuthStateChanged(auth,cb);}
export async function signIn(email,pw){await init();return A.signInWithEmailAndPassword(auth,email,pw);}
export async function signUp(email,pw,name){
  await init();const r=await A.createUserWithEmailAndPassword(auth,email,pw);
  if(name)await A.updateProfile(r.user,{displayName:name});
  return r;
}
export async function google(){
  await init();const p=new A.GoogleAuthProvider();
  try{return await A.signInWithPopup(auth,p);}
  catch(e){if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')return A.signInWithRedirect(auth,p);throw e;}
}
export async function resetPassword(email){await init();return A.sendPasswordResetEmail(auth,email);}
export async function signOut(){if(auth)return A.signOut(auth);}

/* Mensagens de erro em português. */
export function errorText(e){
  const c=(e&&e.code)||'';
  return ({
    'auth/invalid-email':'E-mail inválido.',
    'auth/missing-email':'Informe o e-mail.',
    'auth/missing-password':'Informe a senha.',
    'auth/invalid-credential':'E-mail ou senha incorretos.',
    'auth/wrong-password':'E-mail ou senha incorretos.',
    'auth/user-not-found':'E-mail ou senha incorretos.',
    'auth/email-already-in-use':'Já existe uma conta com este e-mail. Tente entrar.',
    'auth/weak-password':'A senha precisa ter pelo menos 6 caracteres.',
    'auth/too-many-requests':'Muitas tentativas. Espere um pouco e tente de novo.',
    'auth/network-request-failed':'Sem conexão. Verifique a internet.',
    'auth/popup-closed-by-user':'A janela do Google foi fechada antes de concluir.',
    'auth/cancelled-popup-request':'A janela do Google foi fechada antes de concluir.',
    'auth/unauthorized-domain':'Este endereço não está autorizado no Firebase (Authentication → Configurações → Domínios autorizados).',
    'auth/operation-not-allowed':'Este método de login não está ativado no Firebase.'
  })[c]||'Não foi possível concluir. Tente de novo.';
}

/* ---------- dados (adaptador usado por js/dados/store.js) ---------- */
export const cloudAdapter={
  async load(uid){
    await init();
    const u=await F.getDoc(F.doc(db,'usuarios',uid));
    const s=await F.getDocs(F.collection(db,'usuarios',uid,'tabs'));
    return {meta:u.exists()?u.data():null,items:s.docs.map(d=>d.data())};
  },
  saveItem:(uid,item)=>F.setDoc(F.doc(db,'usuarios',uid,'tabs',item.id),item),
  deleteItem:(uid,id)=>F.deleteDoc(F.doc(db,'usuarios',uid,'tabs',id)),
  saveMeta:(uid,meta)=>F.setDoc(F.doc(db,'usuarios',uid),{...meta,atualizadoEm:Date.now()},{merge:true})
};
