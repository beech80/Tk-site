"""Bundle three.js ES-module add-ons into one classic script that attaches them to window.THREE.
Usage: python3 tools/vendor_addons.py <three-package-dir> <out.js> examples/jsm/loaders/GLTFLoader.js ..."""
import re,sys,os
pkg,out,roots=sys.argv[1],sys.argv[2],sys.argv[3:]
order,seen,three_names,exports=[],set(),set(),{}
IMP=re.compile(r"import\s*(?:\{([^}]*)\}\s*from\s*)?(?:\*\s+as\s+(\w+)\s+from\s*)?['\"]([^'\"]+)['\"]\s*;?",re.S)
def load(path):
  path=os.path.normpath(path)
  if path in seen:return
  seen.add(path);src=open(os.path.join(pkg,path)).read()
  for m in IMP.finditer(src):
    names,ns,frm=m.group(1),m.group(2),m.group(3)
    if frm=='three':
      if names:three_names.update(n.strip().split(' as ')[0] for n in names.split(',') if n.strip())
      if ns:raise SystemExit('namespace import of three in '+path)
    else:load(os.path.join(os.path.dirname(path),frm))
  src=IMP.sub('',src)
  ex=[]
  for m in re.finditer(r"export\s*\{([^}]*)\}\s*;?",src):ex+= [n.strip().split(' as ')[0] for n in m.group(1).split(',') if n.strip()]
  src=re.sub(r"export\s*\{[^}]*\}\s*;?","",src)
  for m in re.finditer(r"export\s+(?:class|function|const|let|var)\s+(\w+)",src):ex.append(m.group(1))
  src=re.sub(r"export\s+(class|function|const|let|var)\s",r"\1 ",src)
  exports[path]=ex;order.append((path,src))
for r in roots:load(r)
body='\n'.join('/* ---- %s ---- */\n%s'%(p,s) for p,s in order)
pub=[n for r in roots for n in exports[os.path.normpath(r)]]
js='/* three.js r160 add-ons (MIT, three.js authors), bundled for a classic script */\n(function(THREE){\nconst {'+', '.join(sorted(three_names))+'}=THREE;\n'+body+'\n'+''.join('THREE.%s=%s;\n'%(n,n) for n in pub)+'})(window.THREE);\n'
open(out,'w').write(js);print(len(order),'modules,',len(js)//1024,'KB, exports',pub)
