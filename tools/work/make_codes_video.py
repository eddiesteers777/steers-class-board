"""Fake phone camera for tools/work/phone-codes-e2e.mjs: four pages from tag-e2e's PDF held over a dark desk one after another.
python3 tools/work/make_codes_video.py <shots> <folder for the video>  (needs pdftoppm, ffmpeg, Pillow)"""
import glob,io,json,os,subprocess,sys
SRC,VID=sys.argv[1],sys.argv[2]
from PIL import Image,ImageFilter
T=json.load(open(SRC+'/tagged.json'));P=T['pages']
def at(paper,name,first): return next(i for i,p in enumerate(P) if p['paper']==paper and p['name']==name and p['first']==first and not p.get('blank'))
seq=[(at('Study guide','Ava R.',True),0),(at('Study guide','Ava R.',False),0),(at('Study guide','Ben T.',True),180),(at('Quiz','Cy L.',True),0)]
W,H=1920,1080
os.makedirs(VID,exist_ok=True)
frames=[]
def desk(): return Image.new('RGB',(W,H),(35,35,38))
for k,(i,rot) in enumerate(seq):
    subprocess.run(['pdftoppm','-r','150','-f',str(i+1),'-l',str(i+1),'-png',SRC+'/tagged.pdf',f'{VID}/p{k}'],check=True)
    im=Image.open(sorted(glob.glob(f'{VID}/p{k}-*.png'))[0]).convert('RGB').resize((795,1029)).point(lambda v:int(30+v*.78)).rotate(rot)
    im=im.convert('RGBA').rotate(1.5+k*.5,expand=True,resample=Image.BICUBIC)
    d=desk(); d.paste(im,((W-im.width)//2,(H-im.height)//2),im); frames+= [d.filter(ImageFilter.GaussianBlur(.6))]*150+[desk()]*50
frames+=[desk()]*40
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','10','-c:v','mjpeg','-i','-','-c','copy','-f','mjpeg',VID+'/pages.mjpeg'],stdin=subprocess.PIPE)
c={}
for f in frames:
    if id(f) not in c: b=io.BytesIO(); f.save(b,'JPEG',quality=92); c[id(f)]=b.getvalue()
    p.stdin.write(c[id(f)])
p.stdin.close();p.wait();print(len(frames),[P[i]['name'] for i,_ in seq])
