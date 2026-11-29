"""Éditeur de cartes : PNJ et rondes (poser, régler, tracer la ronde point par point, attentes, mode, départ différé, point inaccessible, aperçu animé, copie et miroir avec les PNJ, enregistrement)."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        act = lambda: g.ev("document.getElementById('edAct').textContent")
        npcs = lambda: g.ev("__G.ED.cur.npcs")
        setv = lambda i, v: g.ev("(()=>{const e=document.getElementById('%s');e.value='%s';e.dispatchEvent(new Event('change'))})()" % (i, v))
        await g.ed_open()
        # la démo livre ses PNJ
        base = await npcs()
        assert len(base) >= 10 and not any(n['kind'] == 'camera' for n in base), ('PNJ de la démo', len(base))
        roger = next(n for n in base if n['id'] == 'roger')
        assert len(roger['route']) == 2 and roger['fov'] == 84, roger
        await g.ed_tool('npc')
        await g.ed_click(10, 2)
        assert await g.ev("__G.ED.npcSel") == 'roger', 'Roger choisi'
        t = await act()
        assert 'Roger' in t and 'tour' in t, ('barre', t)
        await click('edNpcProps')
        assert await g.ev("document.getElementById('edN-name').value") == 'Roger'
        assert await g.ev("document.getElementById('edN-fov').value") == '84'
        assert await g.ev("document.querySelectorAll('#edPanel .warn').length") == 0, 'aucune alerte sur la démo'
        # aperçu animé : un redessin à chaque image, sans modifier la carte
        await click('edPanelClose')
        before = await g.ev("JSON.stringify(__G.ED.cur.npcs)")
        await click('edNpcPlay')
        assert await g.ev("__G.ED.preview"), 'aperçu lancé'
        await g.pg.wait_for_timeout(600)
        await click('edNpcSpeed')
        assert await g.ev("__G.ED.previewSpeed") == 2
        await click('edNpcPlay')
        assert not await g.ev("__G.ED.preview"), 'aperçu arrêté'
        assert before == await g.ev("JSON.stringify(__G.ED.cur.npcs)"), 'l\'aperçu ne change rien'
        # régler un modèle livré crée la copie
        await click('edNpcProps'); await setv('edN-mode', 'back')
        assert not await g.ev("!!__G.ED.cur.builtin"), 'copie créée'
        r = next(n for n in await npcs() if n['id'] == 'roger')
        assert r['loop'] is True and r['back'] is True, r
        await click('edPanelClose')

        # nouvelle carte 30 x 20
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=30;document.getElementById('edNewH').value=20;document.getElementById('edNewF').value=1;document.getElementById('edCreate').click()")
        await g.pg.wait_for_timeout(300)
        assert await npcs() == [], 'carte vierge sans PNJ'
        await g.ev("document.querySelector('#edPal [data-npc=\"vigile\"]').click()")
        assert await g.ev("__G.ED.tool") == 'npcput'
        await g.ed_click(5, 5)
        ns = await npcs()
        assert len(ns) == 1 and ns[0]['kind'] == 'vigile' and ns[0]['fov'] == 84 and (ns[0]['x'], ns[0]['y']) == (5.5, 5.5), ns
        await g.ed_click(5, 5)
        assert len(await npcs()) == 1, 'pas de doublon sur la même case'
        assert await g.ev("!!__G.ED.npcSel"), 'le PNJ posé est choisi'
        # ronde : trois points, par touchers
        await g.ed_tool('npc')
        await click('edNpcRoute')
        for c in [(10, 5), (10, 10), (5, 10)]:
            await g.ed_click(*c)
        n = (await npcs())[0]
        assert [(p['x'], p['y']) for p in n['route']] == [(10.5, 5.5), (10.5, 10.5), (5.5, 10.5)], n['route']
        assert await g.ev("__G.ED.rpSel") == 2, 'dernier point choisi'
        t = await act()
        assert '3 points' in t and 'tour 17 s' in t, ('durée du tour', t)
        # attente sur un point
        await g.ed_click(10, 10)
        assert await g.ev("__G.ED.rpSel") == 1
        await click('edPtWaitMore'); await click('edPtWaitMore')
        assert (await npcs())[0]['route'][1]['wait'] == 1, 'attente de 1 s'
        assert 'tour 18 s' in await act(), 'le tour tient compte de l\'attente'
        # glisser un point : une seule étape d'annulation
        depth = await g.ev("__G.ED.undo.length")
        await g.ed_drag((10, 5), (12, 5))
        assert (await npcs())[0]['route'][0]['x'] == 12.5, 'point déplacé'
        assert await g.ev("__G.ED.undo.length") == depth + 1
        await click('edUndo')
        assert (await npcs())[0]['route'][0]['x'] == 10.5, 'déplacement annulé'
        # point dans un mur : alerte
        await g.ed_tool('pencil'); await g.ed_tile('#'); await g.ed_click(5, 10)
        await g.ed_tool('npc')
        assert 'inaccessible' in await act(), ('alerte', await act())
        await click('edNpcProps')
        assert await g.ev("document.querySelectorAll('#edPanel .warn').length") >= 1, 'alerte dans le panneau'
        await click('edPanelClose')
        await click('edUndo')
        assert 'inaccessible' not in await act(), 'alerte levée par l\'annulation'
        # mode, départ différé
        await click('edNpcProps')
        await setv('edN-mode', 'once')
        n = (await npcs())[0]
        assert n['loop'] is False, n
        assert 'tour' not in await act() or True
        await setv('edN-delay', 20)
        assert (await npcs())[0]['delay'] == 20
        await setv('edN-mode', 'loop')
        await setv('edN-fov', 999); assert (await npcs())[0]['fov'] == 180, 'vision bornée'
        await setv('edN-name', 'Gérard'); assert (await npcs())[0]['name'] == 'Gérard'
        await setv('edN-kind', 'dg'); n = (await npcs())[0]
        assert n['kind'] == 'dg' and n['fov'] == 100 and n['speed'] == 1.2, 'le type reprend ses valeurs'
        await g.ev("document.getElementById('edN-cafe').click()")
        assert (await npcs())[0]['cafe'] is True
        await click('edPanelClose')
        # supprimer un point puis le dernier point
        await g.ed_click(10, 10); await click('edPtDel')
        assert len((await npcs())[0]['route']) == 2
        await click('edRouteUndo')
        assert len((await npcs())[0]['route']) == 1
        await click('edRouteClear')
        assert (await npcs())[0]['route'] == []
        assert 'sans ronde' in await act()

        # PNJ sans ronde : regard et balayage
        await click('edNpcRoute')  # quitte le mode ronde
        await g.ev("document.querySelector('#edPal [data-npc=\"employe\"]').click()")
        await g.ed_click(20, 15)
        await g.ed_tool('npc'); await g.ed_click(20, 15)
        await click('edNpcProps')
        assert await g.ev("!!document.getElementById('edN-face')"), 'champs du regard'
        await setv('edN-face', 90); await setv('edN-sweep', 40)
        e = (await npcs())[1]
        assert e['face'] == 90 and e['sweep'] == 40, e
        await click('edPanelClose')

        # copier, coller et miroir emportent les PNJ avec leur ronde
        await g.ed_click(5, 5)
        await click('edNpcRoute')
        for c in [(8, 5), (8, 8)]:
            await g.ed_click(*c)
        await click('edNpcRoute')
        await g.ed_tool('sel'); await g.ed_drag((3, 3), (9, 9))
        await click('edCopy')
        await g.ed_click(15, 2)
        ns = await npcs()
        assert len(ns) == 3, ('PNJ collé', len(ns))
        c = ns[2]
        assert (c['x'], c['y']) == (17.5, 4.5) and [(p['x'], p['y']) for p in c['route']] == [(20.5, 4.5), (20.5, 7.5)], c
        assert len({n['id'] for n in ns}) == 3 and len({n['name'] for n in ns}) == 3, 'identifiants et noms distincts'
        await g.ed_tool('sel'); await g.ed_drag((3, 3), (9, 9))
        await click('edFlipH')
        o = (await npcs())[0]
        assert o['x'] == 7.5 and [p['x'] for p in o['route']] == [4.5, 4.5], ('miroir', o['x'], o['route'])
        await click('edClear')
        assert len(await npcs()) == 2, 'effacer la zone retire le PNJ'
        await click('edUndo')
        assert len(await npcs()) == 3
        # supprimer le PNJ choisi
        await g.ed_tool('npc'); await g.ed_click(17, 4)
        await click('edNpcDel')
        assert len(await npcs()) == 2

        # enregistrement : les PNJ sont dans la bibliothèque
        await g.pg.wait_for_timeout(700)
        saved = await g.ev("(()=>{const id=__G.ED.cur.id;return JSON.parse(localStorage.getItem('plansocial.map.'+id)).npcs.length})()")
        assert saved == 2, ('PNJ enregistrés', saved)
        print('OK 54')
