"""Mode god (personne n est repéré) et bouton Passer des deux parties de la vidéo."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.pg.reload(); await g.pg.wait_for_timeout(400)
        await g.ev("document.getElementById('bGod').click()")
        assert await g.ev("__G.ST?__G.ST.god:true")!=False
        await g.ev("document.getElementById('bGod').click()")
        await g.ev("(()=>{const V=__G.VID;document.getElementById('vid').classList.add('show');V.run=true;V.t=1;V.held={};V.fired={};V.floor=0;V.hold=0;V.last=performance.now();requestAnimationFrame(__G.vidLoop)})()")
        await g.pg.wait_for_timeout(300)
        await g.ev("__G.skipPart()"); await g.pg.wait_for_timeout(200)
        assert await g.ev("__G.VID.t>=16"), 'partie 2'
        await g.ev("__G.skipPart()"); await g.pg.wait_for_timeout(300)
        assert await g.ev("__G.VID.t>=26.5"), "titre"
        assert not g.errs, g.errs
