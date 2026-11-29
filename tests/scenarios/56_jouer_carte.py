"""Éditeur de cartes : « Jouer cette carte » (démo livrée, carte neuve avec PNJ, refus si erreurs ou carte trop grande, victoire à la sortie, retour à la démo)."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        wait = lambda ms=700: g.pg.wait_for_timeout(ms)
        async def reload_into_game():
            await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
            await wait(400)
            await g.pg.click('#bStart')
            await g.ev("__G.paused=true")

        # 1. carte avec erreurs : le bouton ouvre le contrôle et ne lance rien
        await g.ed_open()
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=24;document.getElementById('edNewH').value=16;document.getElementById('edNewF').value=1;document.getElementById('edCreate').click()")
        await wait()
        await click('edPlay')
        assert await g.ev("document.querySelectorAll('#edPanel .edissue').length") == 2, 'contrôle ouvert avec 2 erreurs'
        assert await g.ev("sessionStorage.getItem('plansocial.custom')") is None, 'rien lancé'
        await click('edPanelClose')

        # 2. carte trop grande : explication, rien lancé
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=100;document.getElementById('edNewH').value=100;document.getElementById('edNewF').value=1;document.getElementById('edCreate').click()")
        await wait()
        await g.ev("document.querySelector('#edPal [data-put=\"spawn\"]').click()")
        await g.ed_click(3, 3)
        await g.ed_tool('pencil'); await g.ed_tile('X'); await g.ed_click(5, 5)
        await wait()
        await click('edPlay')
        assert 'trop grande' in await g.ev("document.getElementById('edPanel').textContent"), 'taille refusée'
        assert await g.ev("sessionStorage.getItem('plansocial.custom')") is None
        await click('edPanelClose')

        # 3. carte neuve 24 x 16 : départ, sortie, un vigile qui patrouille
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=24;document.getElementById('edNewH').value=16;document.getElementById('edNewF').value=1;document.getElementById('edCreate').click()")
        await wait()
        await g.ev("document.querySelector('#edPal [data-put=\"spawn\"]').click()")
        await g.ed_click(3, 3)
        await g.ed_tool('pencil'); await g.ed_tile('X'); await g.ed_click(20, 12)
        await g.ed_tool('npc')
        await g.ev("document.querySelector('#edPal [data-npc=\"vigile\"]').click()")
        await g.ed_click(12, 8)
        await wait()
        assert len(await g.ev("__G.ED.cur.npcs")) == 1, 'PNJ posé'
        await click('edPlay')
        await reload_into_game()
        assert await g.ev("__G.S.chars.length") == 4
        assert await g.ev("__G.S.enemies.filter(e=>e.type==='vigile').length") == 1, 'le vigile joue'
        pos = await g.ev("__G.S.chars.map(c=>[c.id,c.f,Math.floor(c.x),Math.floor(c.y)])")
        assert pos[0] == ['kevin', 0, 3, 3], pos
        assert len({(p[2], p[3]) for p in pos}) == 4, ('cases distinctes', pos)
        txt = await g.ev("document.getElementById('obj').textContent")
        assert 'sortie' in txt.lower(), txt
        assert not await g.ev("document.getElementById('intro').classList.contains('show')")
        # quelques secondes de jeu sans accident
        await g.run(6)
        assert not await g.ev("__G.S.over"), 'pas fini sans atteindre la sortie'
        # victoire : tous à côté de la sortie
        await g.ev("__G.S.chars.forEach(c=>{c.f=0;c.x=19.6;c.y=12.5;c.path=[];c.order=null})")
        await g.ev("__G.S.enemies.forEach(e=>{e.ko=true})")
        await g.run(1)
        assert await g.ev("__G.S.over") == 'win', await g.ev("__G.S.over")
        t = await g.ev("document.getElementById('eT').textContent")
        assert 'Sortie atteinte' in t, t
        assert await g.ev("document.getElementById('end').classList.contains('show')")
        assert not await g.ev("!!document.getElementById('bRetry').offsetParent"), 'pas de reprise de sauvegarde'

        # 4. retour à la démo
        await g.ev("document.getElementById('end').classList.remove('show')")
        await g.ev("document.getElementById('bQuit').click()")
        await g.pg.wait_for_function("!document.body.classList.contains('custom')", timeout=15000)
        await wait(400)
        assert await g.ev("sessionStorage.getItem('plansocial.custom')") is None
        assert await g.ev("document.getElementById('bQuit').offsetParent===null"), 'bouton Quitter caché hors carte'
        await g.pg.click('#bStart')
        await g.ev("__G.paused=true")
        assert await g.ev("__G.S.enemies.length") >= 10, 'démo rechargée'

        # 5. la démo livrée se joue comme carte : trois étages, PNJ de la démo, départs des héros
        await g.ev("localStorage.clear()")
        await g.ed_open()
        assert await g.ev("__G.ED.cur.builtin"), 'démo livrée'
        await click('edPlay')
        await reload_into_game()
        assert await g.ev("__G.S.chars.length") == 4
        assert await g.ev("__G.S.enemies.length") >= 10
        await g.run(10)
        assert not await g.ev("__G.S.over")
        await g.ev("__G.S.chars.forEach(c=>{c.f=1})")
        await g.run(3)
        errs = [e for e in g.errs if 'Failed to load' not in e]
        assert not errs, errs
        await g.shot('56_demo_jouee')
    print('OK 56')
import asyncio; asyncio.run(main())
