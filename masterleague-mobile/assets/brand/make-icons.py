# Regenerates the app icons from the crown in masterleague.svg (the website favicon's mark).
# Run from masterleague-mobile: python3 assets/brand/make-icons.py <out-dir>, which writes SVGs;
# render each to PNG at its own size (e.g. with Playwright) and copy into assets/images.
# icon.png must be opaque (App Store rule). Background is the app navy, #141B2D.
import re, sys
svg=open('assets/brand/masterleague.svg').read()
paths=re.findall(r'<path d="([^"]+)" style="fill:(#[0-9a-f]+);"/>',svg)[:2]
mint,white=paths[0][0],paths[1][0]
S=sys.argv[1]
def crown(size, bg, frac, mono=False):
    cx,cy,ext=93.01,222.53,94.3
    s=size*frac/ext; tx=size/2-cx*s; ty=size/2-cy*s
    b=f'<rect width="{size}" height="{size}" fill="{bg}"/>' if bg else ''
    m='#fff' if mono else '#2eff9a'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}" fill-rule="evenodd">{b}'
            f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})"><path d="{mint}" fill="{m}"/><path d="{white}" fill="#fff"/></g></svg>')
out={'icon':crown(1024,'#141B2D',0.58),'splash':crown(400,None,0.96),'afg':crown(512,None,0.46),
     'amono':crown(432,None,0.46,True),'fav':crown(48,'#141B2D',0.78),
     'abg':'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#141B2D"/></svg>'}
for k,v in out.items(): open(f'{S}/{k}.svg','w').write(v)
