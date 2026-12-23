"""Models the museum's upholstered furniture with Sculta (https://github.com/wrong-nebula/sculta, `npm i sculta-3d`).
Usage: python3 tools/furniture.py <path-to-sculta-bin> [preview.png]   -> assets/models/furniture/furniture.json
Sculta is Z-up; the front of every seat is -Y here, which is +Z in the museum. Units are metres.
Only this script's output ships with the site; Sculta itself is a build tool."""
import math,subprocess,sys,os,tempfile
P=[]
def pts(l):return '['+','.join('(%.4f,%.4f)'%p for p in l)+']'
def ring_u(R,front,o_out,o_in,ch,n):
  """closed U outline: outer side round the back, then the inner side; ch = channel depth, n = channels"""
  L1=-front;arc=math.pi*R;tot=2*L1+arc;N=n*6
  def at(s):
    if s<L1:return (R,front+s,1,0)
    if s<L1+arc:
      a=(s-L1)/R;return (R*math.cos(a),R*math.sin(a),math.cos(a),math.sin(a))
    return (-R,-(s-L1-arc),-1,0)
  def w(i):return ch*(1-abs(math.sin(math.pi*n*i/N))**.7)
  out=[];inn=[]
  for i in range(N+1):
    x,y,nx,ny=at(tot*i/N);d=w(i);e=min(1,.55+min(i,N-i)*.22)
    out.append((x+nx*(o_out-d)*e,y+ny*(o_out-d)*e));inn.append((x-nx*(o_in-d)*e,y-ny*(o_in-d)*e))
  return out+inn[::-1]
# channel-tufted club chair
rings=[]
for z,k in [(.13,.80),(.15,.95),(.18,1),(.62,1),(.675,.93),(.71,.72),(.725,.42)]:
  rings.append('(%.3f,%s)'%(z,pts(ring_u(.345,-.36,.075*k,.07*k,.012*k,17))))
P.append('club_shell = loft(['+','.join(rings)+']) | smooth(62)')
P.append('''club_seat = box(.53,.62,.17,at=(0,-.055,.40)) | bevel(all,.05,segs=4) | smooth(60)
club_skirt = box(.60,.66,.18,at=(0,-.03,.22)) | bevel(vertical,.05,segs=3) | smooth(50)
club_base = cyl(.33,.13,segs=40,at=(0,.0,.065)) | bevel(bottom_rim,.012) | smooth(40)''')
# dining chair
P.append('''chair_seat = box(.48,.47,.09,at=(0,0,.46)) | bevel(vertical,.07,segs=4) | bevel(top_rim,.03,segs=3) | bevel(bottom_rim,.015,segs=2) | smooth(60)''')
rows=[]
for j in range(9):
  t=j/8;z=.52+.42*t;hw=.225-.02*t-(.05*max(0,(t-.82)/.18)**2);row=[]
  for i in range(13):
    u=-1+2*i/12;row.append('(%.4f,%.4f,%.4f)'%(u*hw,.235+.05*t-.055*u*u,z-(.02*u**4 if j==8 else 0)))
  rows.append('['+','.join(row)+']')
P.append('chair_back = sheet(['+','.join(rows)+'],t=.05) | smooth(70)')
P.append('chair_legs = add([cone(.011,.019,.425,segs=14,at=p) for p in [(-.195,-.185,.2125),(.195,-.185,.2125),(-.195,.185,.2125),(.195,.185,.2125)]]) | smooth(50)')
# cinema seat, 0.92 wide between arms
P.append('''cine_seat = box(.88,.60,.19,at=(0,-.02,.43)) | bevel(all,.06,segs=4) | smooth(60)
cine_back = box(.88,.17,.62,at=(0,.30,.84)) | bevel(all,.065,segs=4) | rot(-8,0,0) | move(0,-.07,.05) | smooth(60)
cine_head = box(.60,.12,.20,at=(0,.33,1.15)) | bevel(all,.05,segs=4) | rot(-8,0,0) | move(0,-.07,.05) | smooth(60)
cine_arm = box(.085,.54,.07,at=(0,0,.68)) | bevel(all,.026,segs=3) | smooth(60)
cine_post = box(.06,.44,.62,at=(0,.02,.34)) | bevel(vertical,.02,segs=2) | smooth(50)''')
# bench: five cushions, 3 m long
P.append('''bench_top = add([box(.585,.68,.15,at=(-1.2+i*.6,0,.375)) | bevel(all,.045,segs=4) for i in range(5)]) | smooth(60)
bench_base = box(2.86,.56,.05,at=(0,0,.285)) | bevel(all,.008) | smooth(40)
bench_legs = add([box(.05,.54,.26,at=(x,0,.13)) | bevel(vertical,.01) for x in [-1.25,1.25]]) | smooth(40)''')
src='\n'.join(P)+'\n'
f=os.path.join(tempfile.mkdtemp(),'f.sculta');open(f,'w').write(src)
dst=os.path.join(os.path.dirname(__file__),'..','assets','models','furniture','furniture.json');out=os.path.join(os.path.dirname(f),'f.glb')
cmd=[sys.argv[1],'eval','--scene','--strict','--out',out]+(['--render',sys.argv[2],'--size','1400','--view','iso'] if len(sys.argv)>2 else [])+[f]
r=subprocess.run(cmd,capture_output=True,text=True);print(r.stdout[-4000:],r.stderr[-3000:]);
if r.returncode:sys.exit('FAILED')
# .glb -> one self-contained glTF .json, like the other models
import struct,json,base64
d=open(out,'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);b=d[28+n:]
j['buffers'][0]['uri']='data:application/octet-stream;base64,'+base64.b64encode(b[:j['buffers'][0]['byteLength']]).decode()
os.makedirs(os.path.dirname(dst),exist_ok=True);json.dump(j,open(dst,'w'),separators=(',',':'));print(os.path.getsize(dst)//1024,'KB')
