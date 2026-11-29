"""Ordre de groupe (les autres suivent le personnage actif), sous-titres des sons, éditeur remplir, annuler et rétablir."""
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
        # éditeur : remplir, annuler puis rétablir (nouvelle carte 24 x 14 vide)
        await g.skip_dialog()
        await g.ev("document.getElementById('end').classList.remove('show')")
        await g.ed_open()
        await g.ev("document.getElementById('edLibBtn').click();document.getElementById('edNewBtn').click()")
        await g.ev("document.getElementById('edNewW').value=24;document.getElementById('edNewH').value=14;document.getElementById('edCreate').click()")
        await g.ed_tile('p'); await g.ed_tool('fill')
        await g.ed_click(10, 6)
        n = await g.ev("__G.ED.cur.floors[0].rows.join('').split('p').length-1")
        assert n == 22*12, ('remplissage', n)
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ev("__G.ED.cur.floors[0].rows.join('').split('p').length-1") == 0, 'annuler : retour à l\'état avant le remplissage'
        await g.ev("document.getElementById('edRedo').click()")
        assert await g.ev("__G.ED.cur.floors[0].rows.join('').split('p').length-1") == n, 'rétablir'
        assert not g.errs, g.errs
