// TabReader · configuração do Firebase (app web)
/* Cole aqui o objeto "firebaseConfig" do console do Firebase
   (Configurações do projeto → Seus apps → app da Web). Ele NÃO é secreto:
   quem protege os dados são as regras do Firestore (firestore.rules).
   Enquanto for null, o login mostra o aviso e o "modo local de desenvolvimento".
   Passo a passo completo: docs/firebase.md */
export const FIREBASE_CONFIG=null;
/* Exemplo do formato:
export const FIREBASE_CONFIG={
  apiKey:'...',
  authDomain:'seu-projeto.firebaseapp.com',
  projectId:'seu-projeto',
  storageBucket:'seu-projeto.appspot.com',
  messagingSenderId:'...',
  appId:'...'
};
*/
