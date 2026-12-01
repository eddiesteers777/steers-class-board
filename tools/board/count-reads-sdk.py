"""Make a copy of the Firestore web SDK that counts what each page reads and writes (for tools/board/vaultraid-reads.mjs).
Dec 1, 2026: the free database's daily read limit (50,000) ran out after a morning of Vault Raid games.
Run: python3 tools/board/count-reads-sdk.py <firebase npm folder>/ <out folder>/   (copies every .js, patches firebase-firestore.js)
Counts reads the way the bill does, roughly: a listener's first answer from the server, then each changed document
(not cache answers, not this page's own unsaved writes); getDoc/getDocs from the server. Rules reads are not seen here."""
import sys, re, shutil, glob, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(src, "*.js")): shutil.copy(f, out)
p = os.path.join(out, "firebase-firestore.js"); s = open(p).read()
i = s.rindex("export{"); j = s.index("};", i); ex = s[i:j + 2]
for n in ["onSnapshot", "getDoc", "getDocs", "setDoc", "updateDoc", "deleteDoc", "writeBatch"]:
    ex = re.sub(r"([{,])" + n + r"([,}])", r"\1__w_" + n + " as " + n + r"\2", ex, count=1)
WRAP = r'''
const __R=(globalThis.__R=globalThis.__R||{listen:{},get:{},write:{}});
const __k=(p)=>String(p||"?").replace(/^teacher\/[^/]+\//,"T/").replace(/^rooms\/[^/]+/,"rooms/X").replace(/\/(s|p)\/[^/]+$/,"/$1/*");
const __add=(m,p,n)=>{const k=__k(p);m[k]=(m[k]||0)+n;};
const __pathOf=(r)=>{try{return r.path||(r._query&&r._query.path&&r._query.path.canonicalString())||"?";}catch(e){return "?";}};
function __w_onSnapshot(ref,...a){
  const path=__pathOf(ref); let last=null, first=true;
  const wrapNext=(fn)=>function(snap){try{
    const md=snap.metadata||{};
    if(!md.fromCache&&!md.hasPendingWrites){
      if(typeof snap.docChanges==="function"){const n=snap.docChanges().length;__add(__R.listen,path,first?Math.max(1,n):n);}
      else{const j=JSON.stringify(snap.exists()?snap.data():null);if(first||j!==last)__add(__R.listen,path,1);last=j;}
      first=false;
    } else if(md.hasPendingWrites&&typeof snap.exists==="function"){ last=JSON.stringify(snap.exists()?snap.data():null); }
  }catch(e){} return fn.apply(this,arguments);};
  for(let i=0;i<a.length;i++){ if(typeof a[i]==="function"){a[i]=wrapNext(a[i]);break;} if(a[i]&&typeof a[i].next==="function"){const o=a[i];a[i]=Object.assign({},o,{next:wrapNext(o.next.bind(o))});break;} }
  return onSnapshot(ref,...a);
}
async function __w_getDoc(r){const s=await getDoc(r);if(!(s.metadata&&s.metadata.fromCache))__add(__R.get,__pathOf(r),1);return s;}
async function __w_getDocs(q){const s=await getDocs(q);if(!(s.metadata&&s.metadata.fromCache))__add(__R.get,__pathOf(q),Math.max(1,s.size));return s;}
function __w_setDoc(r,...a){__add(__R.write,__pathOf(r),1);return setDoc(r,...a);}
function __w_updateDoc(r,...a){__add(__R.write,__pathOf(r),1);return updateDoc(r,...a);}
function __w_deleteDoc(r,...a){__add(__R.write,__pathOf(r),1);return deleteDoc(r,...a);}
function __w_writeBatch(db){const b=writeBatch(db);const s=b.set.bind(b),u=b.update.bind(b),d=b.delete.bind(b);
  b.set=(r,...a)=>{__add(__R.write,__pathOf(r),1);return s(r,...a);};b.update=(r,...a)=>{__add(__R.write,__pathOf(r),1);return u(r,...a);};b.delete=(r,...a)=>{__add(__R.write,__pathOf(r),1);return d(r,...a);};return b;}
'''
open(p, "w").write(s[:i] + WRAP + ex + s[j + 2:])
print("counting SDK written to", out)
