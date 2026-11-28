"""Pot de départ de Sam : acte 3 (mise à pied d'un manager, Léa donne des feuilles, pétard roulé), acte 4 (rassemblement sur la terrasse, dialogue, porte de l'étage 15, fin)."""
import sys, json; sys.path.insert(0,'tests')
from lib import G

async def near(g, cid, eid):
    await g.ev(f"(()=>{{const e=__G.getE('{eid}'),c=__G.getC('{cid}');c.f=0;c.x=e.x+1;c.y=e.y;c.path=[];c.order=null;c.busy=null}})()")

async def full():
    async with G(party=True) as g:
        await g.skip_dialog()
        await g.ev("__G.partyJump(3)")
        await g.skip_dialog()
        await g.run(45)  # les quatre managers partent jusqu'à l'escalier
        assert await g.ev("__G.S.party.act") == 3
        # on ne sait plus qui est manager : même tenue
        mgr = json.loads(await g.ev("JSON.stringify(__G.S.enemies.filter(e=>e.guest.mgr&&e.guest.role!=='nico'&&!e.guest.gone).map(e=>e.id))"))
        assert len(mgr) == 3, mgr
        # un collègue ordinaire n'a pas de feuilles
        await near(g, 'kevin', 'karim')
        await g.ev("__G.doAction(__G.getC('kevin'),'ask',{eid:'karim'})")
        assert not await g.ev("__G.S.party.papers")
        # demander à un manager : mise à pied
        await near(g, 'kevin', mgr[0])
        await g.ev(f"__G.doAction(__G.getC('kevin'),'ask',{{eid:'{mgr[0]}'}})")
        assert await g.ev("__G.getC('kevin').busy && __G.getC('kevin').busy.k") == 'susp', 'Kévin mis à pied'
        assert not await g.ev("__G.S.party.papers")
        # il ne peut plus rien faire pendant 90 s
        await g.ev("__G.gotoPos(__G.getC('kevin'),10.5,10.5)")
        assert await g.ev("__G.getC('kevin').path.length") == 0, 'ordre refusé pendant la mise à pied'
        await g.run(92)
        assert await g.ev("!__G.getC('kevin').busy"), 'mise à pied terminée'
        # Léa a des feuilles : le pétard est roulé en 4 s
        await near(g, 'nadege', 'lea')
        await g.ev("__G.doAction(__G.getC('nadege'),'ask',{eid:'lea'})")
        assert await g.ev("__G.S.party.papers"), 'feuilles trouvées'
        assert await g.ev("__G.getC('nadege').busy.k") == 'roll'
        assert await g.ev("__G.S.party.act") == 3
        await g.run(5)
        assert await g.ev("__G.S.party.act") == 4, 'acte 4 : tout le monde monte'
        # les invités se mettent en route vers la terrasse
        assert await g.ev("__G.S.enemies.filter(e=>e.guest.go==='gather').length") >= 15
        # les héros ne sont pas encore là : pas de dialogue
        await g.skip_dialog()
        await g.run(45)
        assert not await g.ev("__G.S.party.gathered"), 'il manque les héros'
        for i, c in enumerate(['kevin','nadege','marc','jordan']):
            await g.tp(c, 0, 47.5 + i * 0.5, 22.5)
        await g.run(2)
        assert await g.ev("__G.S.party.gathered"), 'rassemblement'
        assert await g.ev("!!__G.dlg"), 'dialogue de la terrasse'
        assert await g.ev("__G.MAP[0][5][55]") == 'e', 'porte encore verrouillée pendant le dialogue'
        await g.skip_dialog()
        assert await g.ev("__G.S.party.open") and await g.ev("__G.MAP[0][5][55]") == 'E', 'porte ouverte'
        # un héros seul ne passe pas : il faut attendre les autres
        await g.tp('kevin', 0, 55.5, 5.5)
        await g.run(1)
        assert await g.ev("__G.S.over") is None, 'pas de fin tant que les autres sont loin'
        # tous à la porte
        for i, c in enumerate(['nadege','marc','jordan']):
            await g.tp(c, 0, 54.5 + i, 7.5)
        await g.run(1)
        assert await g.ev("__G.S.over") == 'win'
        assert await g.ev("document.getElementById('end').classList.contains('show')")
        assert not g.errs, g.errs

async def nico():
    async with G(party=True) as g:
        await g.skip_dialog()
        await g.ev("__G.partyJump(3)")
        await g.skip_dialog()
        await near(g, 'marc', 'nico')
        await g.ev("__G.doAction(__G.getC('marc'),'ask',{eid:'nico'})")
        assert await g.ev("__G.S.party.papers"), 'Nico donne les feuilles'
        assert await g.ev("__G.getC('marc').busy.k") == 'roll', 'aucune mise à pied avec Nico'
        assert await g.ev("__G.S.party.nico"), 'événement bonus'
        assert any('bonus' in l for l in await g.ev("__G.S.party.log"))
        assert await g.ev("__G.getE('nico').guest.go") == 'smoke'
        await g.run(60)
        # Nico a rejoint le coin fumeur de la terrasse, l'acte 4 a démarré
        d = await g.ev("(()=>{const e=__G.getE('nico');return Math.hypot(e.x-55.5,e.y-34.5)})()")
        assert d < 3, d
        assert await g.ev("__G.S.party.act") == 4
        assert not g.errs, g.errs

async def crush():
    async with G(party=True) as g:
        await g.skip_dialog()
        await g.ev("__G.partyJump(2)")
        await g.skip_dialog()
        n0 = await g.ev("__G.S.enemies.filter(e=>!e.guest.mgr&&!e.guest.gone&&!e.guest.leaving).length")
        await g.tp('jordan', 0, 9.5, 27.5)
        await g.ev("__G.doAction(__G.getC('jordan'),'pong')")
        await g.run(3)
        await g.ev("__G.PONG.force={p:false,o:true}")
        for _ in range(40):
            if await g.ev("__G.PONG.state().ended"): break
            await g.ev("__G.PONG.throwNow();__G.PONG.step(0.6);__G.PONG.step(1.2);__G.PONG.step(0.6)")
        assert await g.ev("__G.PONG.state().theirs") == 6, 'défaite écrasante'
        await g.ev("document.getElementById('pgGo').click()")
        n1 = await g.ev("__G.S.enemies.filter(e=>!e.guest.mgr&&!e.guest.gone&&!e.guest.leaving).length")
        assert n1 == n0 - 1, ('un invité part après la raclée', n0, n1)
        assert len(await g.ev("__G.S.party.lost")) == 1
        # la manche n'est pas gagnée : on peut rejouer
        assert await g.ev("__G.S.party.won") == 0
        # l'ivresse dégrade l'adresse : la zone verte rétrécit
        assert await g.ev("__G.getC('jordan').drunk") > 20, 'perdre fait boire'
        assert not g.errs, g.errs

async def sleep_vomit():
    async with G(party=True) as g:
        await g.skip_dialog()
        # Kévin s'endort à 100, Max vomit sur place
        await g.ev("__G.getC('kevin').drunk=100;__G.getC('jordan').drunk=100")
        await g.run(1)
        assert await g.ev("__G.getC('kevin').busy.k") == 'sleep'
        assert await g.ev("__G.getC('jordan').busy.k") == 'vomit'
        assert await g.ev("__G.getC('kevin').drunk") < 100
        await g.run(30)
        assert await g.ev("!__G.getC('kevin').busy"), 'Kévin se réveille'
        # les toilettes remettent l'ivresse à zéro
        await g.tp('nadege', 0, 20.5, 26.5)
        await g.ev("__G.getC('nadege').drunk=80;__G.doAction(__G.getC('nadege'),'wc')")
        await g.run(8)
        assert await g.ev("__G.getC('nadege').drunk") <= 20
        assert not g.errs, g.errs

async def main():
    await full()
    await nico()
    await crush()
    await sleep_vomit()
