"""Rotation de la vue par quarts de tour : un clic à l'écran retombe sur le bon point de la carte dans les 4 orientations, sans erreur."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        for r in range(4):
            res = await g.ev("""(()=>{const c=__G.S.chars[0],p=__G.iso(c.x,c.y);
              const z=1,vw=__G.VW,vh=__G.VH;
              const px=(p[0]-__G.cam.x)*__G.zoom+vw/2,py=(p[1]-__G.cam.y)*__G.zoom+vh/2;
              const w=__G.toWorld(px,py);return [Math.abs(w.x-c.x),Math.abs(w.y-c.y)]})()""")
            assert res[0] < .05 and res[1] < .05, (r, res)
            await g.ev("__G.rotateView(1)")
            await g.pg.wait_for_timeout(300)
        assert not g.errs, g.errs
