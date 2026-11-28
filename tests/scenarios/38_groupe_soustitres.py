"""Ordre de groupe (les autres suivent le personnage actif), sous-titres des sons, éditeur annuler et remplir."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        # sous-titres : actif seulement si l'option est cochée
        await g.ev("__G.hear(0,10,6,6)")
        assert not await g.ev("document.getElementById('cap').classList.contains('on')"), 'pas de sous-titre par défaut'
        await g.ev("document.getElementById('mCaps').click();__G.hear(0,10,6,6)")
        assert 'Bruit' in await g.ev("document.getElementById('cap').textContent"), 'sous-titre du bruit'
        # ordre de groupe : un second perso recruté suit le personnage actif
        await g.ev("(()=>{const s=__G.S;const a=s.chars[0],b=s.chars[1];b.joined=true;b.f=a.f;b.x=a.x+6;b.y=a.y;b.path=[];b.order=null;b.busy=null;s.sel=a.id;})()")
        d0 = await g.ev("(()=>{const s=__G.S,a=s.chars[0],b=s.chars[1];return Math.hypot(a.x-b.x,a.y-b.y)})()")
        await g.ev("document.getElementById('bFollow').click()")
        await g.run(3)
        d1 = await g.ev("(()=>{const s=__G.S,a=s.chars[0],b=s.chars[1];return Math.hypot(a.x-b.x,a.y-b.y)})()")
        assert d1 < d0 - 2, (d0, d1)
        # éditeur : remplir puis annuler
        await g.skip_dialog()
        await g.ev("document.getElementById('end').classList.remove('show')")
        await g.ev("document.getElementById('bEditor').click();document.getElementById('edDup').click()")
        await g.ev("document.getElementById('edCv').scrollIntoView()")
        fx, fy = await g.ev("(()=>{const m=__G.allLevels()[0].floors[0];for(let y=2;y<12;y++)for(let x=2;x<22;x++)if(m[y][x]=='.')return [x,y]})()")
        box = await g.ev("(()=>{const r=document.getElementById('edCv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        await g.ev("document.querySelector('#edPal button[data-tool=\"p\"]').click()")
        await g.ev("document.getElementById('edFill').click()")
        await g.pg.mouse.click(box[0]+(fx+.5)/24*box[2], box[1]+(fy+.5)/14*box[3])
        await g.ev("document.getElementById('edUse').click()")
        n = await g.ev("__G.MAP[0].flat().filter(c=>c=='p').length")
        assert n > 20, ('remplissage', n)
        await g.ev("document.getElementById('bEditor').click()")
        await g.ev("document.getElementById('edFill').click()")
        await g.pg.mouse.click(box[0]+(fx+.5)/24*box[2], box[1]+(fy+.5)/14*box[3])
        await g.ev("document.getElementById('edUndo').click();document.getElementById('edUse').click()")
        assert await g.ev("__G.MAP[0].flat().filter(c=>c=='p').length") == n, 'annuler : retour à l\'état avant la dernière modification'
        assert not g.errs, g.errs
