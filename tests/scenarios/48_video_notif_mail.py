"""Vidéo d'introduction : une notification annonce la réception de l'email (son et bandeau), la vidéo n'a plus que deux parties."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.pg.reload(); await g.pg.wait_for_timeout(400)
        await g.ev("(()=>{const V=__G.VID;document.getElementById('vid').classList.add('show');V.run=true;V.t=2.2;V.held={};V.fired={};V.floor=0;V.hold=0;V.last=performance.now();requestAnimationFrame(__G.vidLoop)})()")
        ok = False
        for _ in range(30):
            await g.pg.wait_for_timeout(200)
            if await g.ev("__G.VID.hold>0"): ok = True; break
        assert ok, 'arrêt sur image sur la notification'
        t = await g.ev("__G.VID.t")
        assert 2.6 <= t <= 3.4, ('arrêt pendant la notification', t)
        assert await g.ev("!!__G.VID.fired.ping"), 'le ping de notification est joué'
        # le bandeau est dessiné : des pixels clairs dans la zone de la notification
        n = await g.ev("(()=>{const c=document.getElementById('vc'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,Math.floor(c.height*.5)).data;let k=0;for(let i=0;i<d.length;i+=4)if(d[i]>235&&d[i+1]>235&&d[i+2]>235)k++;return k})()")
        assert n > 200, ('bandeau visible', n)
        # deux parties seulement : le bouton Passer l'indique
        assert '/2' in await g.pg.inner_text('#vSkip'), await g.pg.inner_text('#vSkip')
        assert not g.errs, g.errs
