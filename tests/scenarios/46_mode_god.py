"""Mode god : toutes les portes ouvertes ; un bouton au dessus des pouvoirs lève ou rétablit les conditions (costume, ordinateur)."""
from lib import G
TOAST = "[...document.querySelectorAll('#toast .t')].map(t=>t.textContent)"
async def main():
    async with G() as g:
        await g.skip_dialog(); await g.join_all(1); await g.blind_guards()
        await g.tp('nadege', 1, 2.5, 8.5); await g.tp('marc', 1, 20.5, 4.5)
        await g.run(1)
        assert not await g.pg.is_visible('#godCond'), 'bouton masqué hors mode god'
        doors = await g.ev("Object.values(__G.S.dOpen)")
        assert doors and not all(doors), ('des portes doivent être fermées', doors)
        # mode god : tout est ouvert, bouton visible, libellé "libres"
        await g.ev("document.getElementById('bGod').click()")
        assert await g.pg.is_visible('#godCond'), 'bouton visible en mode god'
        assert 'libres' in await g.pg.inner_text('#godCond')
        await g.run(0.2)
        doors = await g.ev("Object.values(__G.S.dOpen)")
        assert all(doors), ('toutes les portes ouvertes', doors)
        # le bouton est bien au dessus de la barre des pouvoirs
        ys = await g.ev("[document.getElementById('godCond').getBoundingClientRect().bottom,document.getElementById('acts').getBoundingClientRect().top]")
        assert ys[0] <= ys[1] + 10, ys
        # Djibril baratine sans costume, à 8 cases : conditions levées
        async def talk():
            await g.ev("document.querySelectorAll('#toast .t').forEach(e=>e.remove())")
            await g.ev("(()=>{const c=__G.getC('marc');c.cd.e=0;c.order=null;c.path=[];c.talking=null;const e=__G.getE('hugo');e.x=12.5;e.y=4.5;e.path=[];e.talk=0;__G.doAction(c,'talk',{x:12,y:4,eid:'hugo'})})()")
            return await g.ev("(()=>{const c=__G.getC('marc');return !!(c.order&&c.order.k==='chat2')||!!c.talking})()")
        assert await talk(), 'baratin sans costume à 8 cases en mode god libre'
        await g.pg.click('#godCond')
        assert 'normaux' in await g.pg.inner_text('#godCond')
        assert not await talk(), 'conditions rétablies : portée et costume exigés'
        # Nadia pirate un PC à distance, puis doit marcher quand les conditions reviennent
        async def pirate():
            await g.ev("(()=>{const c=__G.getC('nadege');c.f=1;c.x=2.5;c.y=8.5;c.path=[];c.order=null;c.busy=null;__G.doAction(c,'hack',{kind:'term',x:12,y:5})})()")
            return await g.ev("[!!__G.pcm,__G.getC('nadege').path.length]")
        await g.ev("if(__G.pcm)__G.pcChoose('cam')")
        ouvert, chemin = await pirate()
        assert not ouvert and chemin > 0, ('Nadia doit marcher jusqu au PC', ouvert, chemin)
        await g.pg.click('#godCond'); await g.ev("__G.S.chars.find(c=>c.id==='nadege').order=null")
        ouvert, chemin = await pirate()
        assert ouvert and chemin == 0, ('piratage à distance en mode god libre', ouvert, chemin)
        await g.ev("document.getElementById('pcx').click()")
        # sortie du mode god : le bouton disparaît, les portes se referment (rien n'est verrouillé en mémoire)
        await g.ev("document.getElementById('bGod').click()")
        assert not await g.pg.is_visible('#godCond')
        await g.tp('marc', 1, 20.5, 12.5); await g.tp('nadege', 1, 2.5, 8.5); await g.run(3)
        doors = await g.ev("Object.values(__G.S.dOpen)")
        assert not all(doors), ('les portes doivent se refermer hors mode god', doors)
        assert not g.errs, g.errs
