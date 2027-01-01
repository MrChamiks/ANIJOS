# Fabrique les matières du décor (bois, feutre, roche, pierres des briques). Lancer avec : python outils/textures.py
import sys, os
sys.path.insert(0, r'E:\TOOLS\python-libs')
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rng = np.random.default_rng(7)

def bruit(h, w, cy, cx, r=None, boucle=True):
    """Bruit lissé avec cy × cx cellules, raccordable sur les bords."""
    r = r or rng
    g = r.random((max(1, cy), max(1, cx))).astype(np.float32)
    if boucle: g = np.pad(g, 3, mode='wrap')
    ch, cw = h / cy, w / cx
    im = Image.fromarray(g).resize((int(round(g.shape[1]*cw)), int(round(g.shape[0]*ch))), Image.BICUBIC)
    a = np.asarray(im); oy, ox = (int(round(3*ch)), int(round(3*cw))) if boucle else (0, 0)
    return a[oy:oy+h, ox:ox+w]
def fbm(h, w, cy, cx, n=5, r=None):
    s = 0; t = 0; a = 1
    for i in range(n):
        if cy*2**i > h or cx*2**i > w: break
        s = s + a*bruit(h, w, cy*2**i, cx*2**i, r); t += a; a *= .5
    return s/t
def degrade(v, pts):
    v = np.clip(v, 0, 1); xs = [p[0] for p in pts]
    return np.stack([np.interp(v, xs, [p[1][c] for p in pts]) for c in range(3)], -1)
def hexa(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
def garder(a, nom, q=82):
    c = os.path.join(R, nom); os.makedirs(os.path.dirname(c), exist_ok=True)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(c, quality=q, method=6); print(nom, os.path.getsize(c)//1024, 'Ko')

def bois():
    H, W = 1200, 1920
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    sortie = np.zeros((H, W, 3), np.float32); n = 1; ph = H//n
    for k in range(n):
        r = np.random.default_rng(40+k)
        h = ph; yy = y[:h]; xx = x[:h]
        derive = (bruit(h, W, 1, 3, r)-.5)*h*.9 + (bruit(h, W, 2, 7, r)-.5)*26
        centre = h*(.2+.6*r.random())
        d = np.sqrt((yy-centre+derive)**2*1.0 + ((xx-W*r.random())*.055)**2)
        veines = .5+.5*np.sin(d*.155+bruit(h, W, 3, 5, r)*5)
        fibres = bruit(h, W, h//2, 14, r)*.6+bruit(h, W, h, 40, r)*.4
        pores = (bruit(h, W, h, 110, r) > .83)*1.0
        v = .24*veines**1.6+.44*fibres+.32*fbm(h, W, 2, 4, 3, r) + (r.random()-.5)*.10
        c = degrade(v, [(.1, hexa('#4a2a17')), (.38, hexa('#74452a')), (.6, hexa('#955d38')), (.9, hexa('#b67a4d'))])
        c *= (1-.16*pores)[..., None]
        bord = np.minimum(yy, h-1-yy)
        c *= (1-.55*np.exp(-bord/1.6))[..., None]; c += (14*np.exp(-((yy-3.5)/1.6)**2))[..., None]
        sortie[k*ph:k*ph+h] = c
    garder(sortie, 'app/commun/images/bois.webp', 78)

def feutre():
    N = 256
    a = rng.normal(0, 1, (N, N)).astype(np.float32)
    f = np.fft.fft2(a); fy = np.fft.fftfreq(N)[:, None]; fx = np.fft.fftfreq(N)[None]
    g = np.real(np.fft.ifft2(f*np.exp(-(fx**2+fy**2)*26))) ; g2 = np.real(np.fft.ifft2(f*np.exp(-(fx**2+fy**2)*900)))
    g = g/g.std()*.8+g2/g2.std()*.55
    v = 128+g*17
    garder(np.stack([v]*3, -1), 'app/commun/images/feutre.webp', 80)

def worley(N, n, r, boucle=True):
    pts = r.random((n, 2))*N; y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    d1 = np.full((N, N), 1e9, np.float32); d2 = d1.copy(); qui = np.zeros((N, N), int)
    for i, (py, px) in enumerate(pts):
        dy = np.abs(y-py); dy = np.minimum(dy, N-dy); dx = np.abs(x-px); dx = np.minimum(dx, N-dx)
        d = np.sqrt(dy**2*1.35+dx**2*.8); m = d < d1
        d2 = np.where(m, d1, np.minimum(d2, d)); qui = np.where(m, i, qui); d1 = np.where(m, d, d1)
    return d1, d2, qui

def relief(hauteur, force=1.0):
    gy = np.roll(hauteur, -1, 0)-np.roll(hauteur, 1, 0); gx = np.roll(hauteur, -1, 1)-np.roll(hauteur, 1, 1)
    return np.clip(1-(gx*.7+gy*1.0)*force*-1, .2, 1.9)

def briques():
    DB = 'app/jeux/casse-briques/'
    # Fond de roches brunes, raccordable
    N = 640; r = np.random.default_rng(5)
    tord = (fbm(N, N, 5, 5, 5, r)-.5)
    d1, d2, qui = worley(N, 120, r)
    creux = np.clip((d2-d1)/16+tord*.9, 0, 1)
    grain = fbm(N, N, 16, 16, 5, r); gros = fbm(N, N, 4, 4, 4, r)
    h = np.sqrt(creux)*14+grain*13+gros*6
    lum = relief(h, .34)
    teinte = r.random(130)[qui]
    c = degrade(.25+.35*grain+.22*teinte+.25*gros-.1, [(.1, hexa('#4b2513')), (.4, hexa('#8d4d26')), (.65, hexa('#b36c38')), (.95, hexa('#d69a5f'))])
    c *= (.34+.66*np.clip(creux*1.8, 0, 1))[..., None]*lum[..., None]
    garder(c*.93, DB+'roche.webp', 76)
    # Planche des briques : une ligne par pierre, quatre variantes
    L, H = 128, 64; V = 4
    def marbre(k, a, b, veine, nerfs=1.0, ech=3):
        r = np.random.default_rng(100+k); t = fbm(H, L*V, ech, ech*8, 5, r); y, x = np.mgrid[0:H, 0:L*V].astype(np.float32)
        v = 1-np.abs(np.sin((x*.045+y*.07)+t*11)); v = v**5*nerfs; u = fbm(H, L*V, 5, 40, 4, r)
        c = degrade(u*1.5-.25, [(0, hexa(a)), (1, hexa(b))]); return c*(1-v[..., None])+np.array(hexa(veine))*v[..., None]
    def mousse(k, a, b, points, seuil):
        r = np.random.default_rng(100+k); t = fbm(H, L*V, 10, 80, 3, r); u = fbm(H, L*V, 4, 32, 4, r); c = degrade(u*1.5-.25, [(0, hexa(a)), (1, hexa(b))])
        m = np.clip((t-seuil)*14, 0, 1)[..., None]; return c*(1-m)+np.array(hexa(points))*m
    lignes = [marbre(0, '#cfd0d6', '#fbfbfd', '#8f93a3', .55), marbre(1, '#9c1230', '#d93a55', '#f4a9b2', .5), marbre(2, '#a9a5b8', '#d6d1dc', '#7c7890', .5),
              marbre(3, '#6f7fd0', '#a9b6f2', '#e6ebff', .55), marbre(4, '#0b2a12', '#1d5428', '#63a06b', .5), marbre(5, '#b574c4', '#d6a2e2', '#f1d6f6', .35),
              marbre(6, '#c9a964', '#ecd9a0', '#a07d3c', .4), marbre(7, '#16268c', '#3450d6', '#8fa8ff', .5), mousse(8, '#9aa51c', '#dbe04a', '#2f3a0c', .55), mousse(9, '#4d5a4c', '#7f8c7b', '#2c352c', .56)]
    y, x = np.mgrid[0:H, 0:L*V].astype(np.float32); b = ((x+y*1.0) % 32 < 16)[..., None]
    r = np.random.default_rng(3); g = (fbm(H, L*V, 12, 90, 3, r)-.5)[..., None]*50
    lignes.append(np.where(b, np.array(hexa('#f2b21b')), np.array(hexa('#2a2420')))+g)
    acier = degrade(fbm(H, L*V, 30, 10, 3, r), [(.2, hexa('#6f7780')), (.8, hexa('#c9d0d6'))]); lignes.append(acier)
    lignes.append(marbre(12, '#d9981d', '#ffe07a', '#fff6cf', .6))
    sortie = []
    for c in lignes:
        xx = x % L; bord = np.minimum(np.minimum(xx, L-1-xx), np.minimum(y, H-1-y))
        haut = np.minimum(y, xx); bas = np.minimum(H-1-y, L-1-xx); e = 7
        cl = np.clip((e-haut)/e, 0, 1)*(haut < bas); fo = np.clip((e-bas)/e, 0, 1)*(bas <= haut)
        c = c*(1+.10*(1-y/H)-.06)[..., None]
        c = c+(255-c)*(.62*cl)[..., None]; c = c*(1-.58*fo)[..., None]; c = c*(1-.55*(bord < 1))[..., None]
        sortie.append(c)
    garder(np.concatenate(sortie), DB+'briques.webp', 86)
    # Bandeau de marbre blanc
    r = np.random.default_rng(77); t = fbm(128, 1024, 2, 12, 6, r); y, x = np.mgrid[0:128, 0:1024].astype(np.float32)
    v = (1-np.abs(np.sin(x*.012+y*.03+t*9)))**7; u = fbm(128, 1024, 3, 20, 5, r)
    garder(degrade(u, [(.2, hexa('#d3d0cb')), (.7, hexa('#f7f5f1'))])*(1-.28*v)[..., None], DB+'marbre.webp', 80)

if __name__ == '__main__':
    quoi = sys.argv[1:] or ['bois', 'feutre', 'briques']
    for q in quoi:
        if q in globals(): globals()[q]()
