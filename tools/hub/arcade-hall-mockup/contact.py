import sys; from PIL import Image
out,cols,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); fs=sys.argv[5:]
W=Image.new("RGB",(cols*w,((len(fs)+cols-1)//cols)*h))
for i,f in enumerate(fs): W.paste(Image.open(f).convert("RGB").resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
W.save(out)
