"""Éditeur de cartes : zoom (boutons, molette, pincement à deux doigts), déplacement, ajuster, pas de trait peint pendant un pincement, coordonnées affichées."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=420, h=800) as g:
        await g.ev("localStorage.clear()")
        await g.ed_open()
        await g.ev("document.getElementById('edLibBtn').click();document.getElementById('edNewBtn').click()")
        await g.ev("document.getElementById('edNewW').value=100;document.getElementById('edNewH').value=100;document.getElementById('edCreate').click()")
        await g.pg.wait_for_timeout(300)
        z0 = await g.ev("__G.ED.view.z")
        assert z0 < 5, ('carte entière visible : petit zoom', z0)
        # boutons de zoom, ajuster
        await g.ev("document.getElementById('edZp').click();document.getElementById('edZp').click()")
        z1 = await g.ev("__G.ED.view.z")
        assert z1 > z0 * 1.8, (z0, z1)
        await g.ev("document.getElementById('edZm').click()")
        assert await g.ev("__G.ED.view.z") < z1
        await g.ev("document.getElementById('edZf').click()")
        assert abs(await g.ev("__G.ED.view.z") - z0) < z0 * 0.1, 'ajuster : retour à la vue d\'ensemble'
        # molette : zoom centré sur le pointeur (la case sous le pointeur ne bouge pas)
        px, py = await g.ed_pt(50, 50)
        await g.pg.mouse.move(px, py)
        before = await g.ev("(()=>{const e=__G.ED;return [e.view.x,e.view.y]})()")
        for _ in range(8): await g.pg.mouse.wheel(0, -120)
        assert await g.ev("__G.ED.view.z") > z0 * 2, 'molette : zoom avant'
        x2, y2 = await g.ed_pt(50, 50)
        assert abs(x2 - px) < 12 and abs(y2 - py) < 12, ('case sous le pointeur', px, py, x2, y2)
        # coordonnées de la case survolée
        await g.pg.mouse.move(*(await g.ed_pt(52, 51)))
        assert await g.ev("document.getElementById('edPos').textContent") == '52, 51', 'coordonnées'
        # outil Déplacer : un glissement déplace la vue, rien n'est peint
        await g.ed_tool('hand')
        v0 = await g.ev("[__G.ED.view.x,__G.ED.view.y]")
        a = await g.ed_pt(50, 50)
        await g.pg.mouse.move(*a); await g.pg.mouse.down(); await g.pg.mouse.move(a[0] - 60, a[1] - 40, steps=4); await g.pg.mouse.up()
        v1 = await g.ev("[__G.ED.view.x,__G.ED.view.y]")
        assert v1[0] > v0[0] and v1[1] > v0[1], ('déplacement', v0, v1)
        assert not await g.ev("__G.ED.undo.length"), 'déplacer ne modifie pas la carte'
        # pincement à deux doigts (événements tactiles réels via le protocole Chrome)
        await g.ed_tool('pencil'); await g.ed_tile('p')
        cdp = await g.pg.context.new_cdp_session(g.pg)
        cx, cy = await g.ev("(()=>{const r=document.getElementById('edCv').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
        zb = await g.ev("__G.ED.view.z")
        async def touch(t, pts): await cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
        await touch('touchStart', [(cx - 30, cy)])
        await touch('touchStart', [(cx - 30, cy), (cx + 30, cy)])
        for k in range(1, 7):
            await touch('touchMove', [(cx - 30 - k * 10, cy), (cx + 30 + k * 10, cy)])
        await touch('touchEnd', [])
        za = await g.ev("__G.ED.view.z")
        assert za > zb * 1.5, ('pincement : zoom avant', zb, za)
        assert not await g.ev("__G.ED.cur.floors[0].rows.join('').includes('p')"), 'aucun trait peint pendant le pincement'
        # un doigt : peint
        px, py = await g.ed_pt(50, 50)
        await touch('touchStart', [(px, py)]); await touch('touchEnd', [])
        assert 'p' in await g.ev("__G.ED.cur.floors[0].rows.join('')"), 'un doigt peint'
        assert not g.errs, g.errs
