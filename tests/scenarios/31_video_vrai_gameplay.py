"""Course finale de la vidéo : vrai moteur de jeu, puis état de jeu remis à neuf à la fin."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.pg.reload(); await g.pg.wait_for_timeout(400)
        await g.ev("""(()=>{const V=__G.VID;document.getElementById('vid').classList.add('show');V.run=true;V.t=26.45;V.held={};
          for(const k of [3,10.8,12.77,15.27,17.77,20.27,24.5,26.1,35])V.held[k]=1;V.last=performance.now();requestAnimationFrame(__G.vidLoop)})()""")
        await g.pg.wait_for_timeout(2500)
        assert await g.ev("__G.VID.trail===true"), 'bande-annonce active'
        assert await g.ev("document.body.classList.contains('trail')")
        await g.pg.wait_for_timeout(18000)
        assert await g.ev("__G.VID.trail!==true"), 'bande-annonce terminée'
        assert await g.ev("__G.S.chars.filter(c=>c.joined).length")==2, 'état remis à neuf : 2 personnages'
        assert not await g.ev("document.body.classList.contains('trail')")
        assert not g.errs, g.errs
