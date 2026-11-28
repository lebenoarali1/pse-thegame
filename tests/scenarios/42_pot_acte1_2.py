"""Pot de départ de Sam (étage 14) : carte 60 x 40, 25 invités, acte 1 (parler puis trinquer, les 4 plus saouls rentrent), acte 2 (beer pong, 3 manches)."""
import sys, json; sys.path.insert(0,'tests')
from lib import G

async def pong_match(g, hero, force_p, force_o):
    """Joue une manche entière avec des lancers forcés, puis ferme la fenêtre."""
    await g.ev(f"__G.PONG.force={{p:{str(force_p).lower()},o:{str(force_o).lower()}}}")
    for _ in range(40):
        if await g.ev("__G.PONG.state().ended"): break
        await g.ev("__G.PONG.throwNow();__G.PONG.step(0.6);__G.PONG.step(1.2);__G.PONG.step(0.6)")
    assert await g.ev("__G.PONG.state().ended"), 'manche terminée'
    await g.ev("document.getElementById('pgGo').click()")

async def main():
    async with G(party=True) as g:
        # carte et distribution
        d = json.loads(await g.ev("JSON.stringify({W:__G.MAP[0][0].length,H:__G.MAP[0].length,n:__G.S.enemies.length,mgr:__G.S.enemies.filter(e=>e.guest.mgr).length,joined:__G.S.chars.every(c=>c.joined),act:__G.S.party.act})"))
        assert d == {'W':60,'H':40,'n':25,'mgr':8,'joined':True,'act':1}, d
        await g.skip_dialog()
        # les actions de la soirée remplacent les pouvoirs de la démo
        names = await g.ev("[...document.querySelectorAll('#acts .ab b')].map(b=>b.textContent.trim())")
        assert any('Parler' in n for n in names) and any('Trinquer' in n for n in names), names
        # un manager refuse de trinquer avant qu'on lui ait parlé
        await g.tp('marc', 0, 8.5, 6.5)
        await g.ev("__G.doAction(__G.getC('marc'),'cheers',{eid:'patrick'})")
        assert await g.ev("__G.getE('patrick').guest.drunk") == 0, 'refus avant la discussion'
        # Nico ne boit jamais
        await g.tp('marc', 0, 32.5, 35.5)
        await g.ev("__G.doAction(__G.getC('marc'),'talk',{eid:'nico'})")
        await g.ev("__G.doAction(__G.getC('marc'),'cheers',{eid:'nico'})")
        assert await g.ev("__G.getE('nico').guest.drunk") == 0, 'Nico reste sobre'
        # acte 1 : tous les managers qui boivent
        mg = json.loads(await g.ev("JSON.stringify(__G.S.enemies.filter(e=>e.guest.mgr&&e.id!=='nico').map(e=>e.id))"))
        for eid in mg:
            await g.ev(f"(()=>{{const e=__G.getE('{eid}'),c=__G.getC('jordan');c.x=e.x+1;c.y=e.y;c.path=[];c.order=null;c.busy=null;c.drunk=0}})()")
            await g.ev(f"__G.doAction(__G.getC('jordan'),'talk',{{eid:'{eid}'}})")
            for _ in range(5):
                await g.ev(f"__G.doAction(__G.getC('jordan'),'cheers',{{eid:'{eid}'}});__G.getC('jordan').drunk=0")
        await g.run(1)
        assert await g.ev("__G.S.party.act") == 2, 'acte 2 atteint'
        left = await g.ev("__G.S.enemies.filter(e=>e.guest.leaving).length")
        assert left == 4, left
        await g.skip_dialog()
        await g.run(40)
        gone = await g.ev("__G.S.enemies.filter(e=>e.guest.gone).length")
        assert gone == 4, ('4 managers sont partis', gone)
        assert not await g.ev("!!__G.getE('nico').guest.gone"), 'Nico reste'
        # acte 2 : le beer pong, un héros à la table
        await g.tp('kevin', 0, 9.5, 27.5)
        await g.ev("__G.doAction(__G.getC('kevin'),'pong')")
        await g.run(3)
        assert await g.ev("__G.PONG.open"), 'fenêtre du beer pong'
        await pong_match(g, 'kevin', True, False)
        assert await g.ev("__G.S.party.won") == 1, 'manche 1 gagnée'
        await g.ev("__G.doAction(__G.getC('kevin'),'pong')")
        await g.run(3)
        await pong_match(g, 'kevin', True, False)
        await g.ev("__G.doAction(__G.getC('kevin'),'pong')")
        await g.run(3)
        await pong_match(g, 'kevin', True, False)
        assert await g.ev("__G.S.party.won") == 3, 'tournoi gagné'
        await g.run(1)
        assert await g.ev("__G.S.party.act") == 3, 'acte 3 atteint'
        # les cravates tombent : plus aucun manager reconnaissable
        assert await g.ev("__G.S.enemies.filter(e=>!e.guest.gone).every(e=>e.type==='employe')"), 'tenues uniformes'
        assert not g.errs, g.errs
