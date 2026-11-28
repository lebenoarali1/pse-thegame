"""IA des gardes, état par état : patrouille, détection puis poursuite, mode god, bruit entendu, pause cigarette, pause café, assommé puis réveil."""
import sys; sys.path.insert(0,'tests')
from lib import G

SETUP = """(()=>{const e=__G.getE('roger'),c=__G.getC('nadege');e.route=[];e.x=10.5;e.y=2.5;e.face=0;e.f=0;e.state='patrol';e.det=0;
  c.f=0;c.joined=true;c.x=13;c.y=2.5;c.hide=false;c.disguise=null;c.path=[];c.order=null;c.busy=null;__G.S.sel='nadege'})()"""

async def state(g, id): return await g.ev(f"(()=>{{const e=__G.getE('{id}');return [e.state,+e.det.toFixed(2),e.ko]}})()")

async def main():
    async with G() as g:
        # 1. patrouille : un vigile se déplace sur sa ronde
        x0 = await g.ev("__G.getE('dede').x"); await g.run(4)
        assert abs(await g.ev("__G.getE('dede').x") - x0) > .3, 'le vigile patrouille'
        # 2. détection : un personnage dans le cône fait monter la jauge, puis poursuite
        await g.ev(SETUP); seen = False; chase = False
        for _ in range(8):
            await g.run(.25); s = await state(g, 'roger')
            seen = seen or s[1] > .2; chase = chase or s[0] == 'chase'
        assert seen, 'la jauge de détection monte'
        assert chase or await g.ev("__G.S.over"), 'poursuite ou fin de partie une fois repéré'
        # 3. mode god : même situation, aucune détection
        await g.ev("document.getElementById('bGod').click()"); await g.ev(SETUP)
        await g.run(3)
        s = await state(g, 'roger'); assert s[1] == 0 and s[0] != 'chase', ('god', s)
        await g.ev("document.getElementById('bGod').click()")
        await g.ev("(()=>{const c=__G.getC('nadege');c.f=2;c.x=3;c.y=3;__G.getE('roger').state='patrol';__G.getE('roger').det=0;__G.S.over=null})()")
        # 4. bruit : un garde qui entend va voir (état « clean »)
        await g.ev("(()=>{const e=__G.getE('dede');e.state='patrol';e.det=0})()")
        ex, ey = await g.ev("(()=>{const e=__G.getE('dede');return [e.x,e.y]})()")
        await g.ev(f"__G.hear(0,{ex+2},{ey},7)"); await g.run(.6)
        assert (await state(g, 'dede'))[0] == 'clean', 'le garde va nettoyer là où il a entendu'
        # 5. pause cigarette : le garde part fumer puis reprend sa ronde
        assert await g.ev("(()=>{const e=__G.getE('dede');e.state='patrol';e.det=0;__G.smokeBreak(e);return e.state})()") == 'break'
        await g.run(120)
        assert (await state(g, 'dede'))[0] == 'patrol', ('pause', await state(g, 'dede'))
        # 6. pause café (étage 1)
        assert await g.ev("(()=>{const e=__G.getE('manon');__G.goCoffee(e,10);return e.state})()") == 'coffee'
        await g.run(90)
        assert (await state(g, 'manon'))[0] == 'patrol', 'retour en patrouille après le café'
        # 7. assommé : inerte puis réveil
        await g.ev("(()=>{const e=__G.getE('roger');e.state='patrol';e.det=0;e.ko=true;e.koT=0;e.koDur=20})()")
        await g.run(5); assert (await state(g, 'roger'))[2] is True, 'assommé reste inerte'
        await g.run(25); assert (await state(g, 'roger'))[2] is False, 'réveil après la durée'
        assert not g.errs, g.errs
