"""Éditeur de cartes : panneau Mission (titre, briefing, durée, messages minutés), objets à récupérer, objectifs déduits, annulation, jeu de la mission."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        wait = lambda ms=500: g.pg.wait_for_timeout(ms)
        async def setv(i, v):
            await g.ev("(()=>{const e=document.getElementById('%s');e.value=%s;e.dispatchEvent(new Event('change'))})()" % (i, json.dumps(v)))
        await g.ed_open()
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=24;document.getElementById('edNewH').value=16;document.getElementById('edNewF').value=1;document.getElementById('edCreate').click()")
        await wait()
        # 1. palette : un objet à récupérer se pose et porte ses propriétés
        await g.ev("document.querySelector('#edPal [data-put=\"item-badge\"]').click()")
        await g.ed_click(10, 8)
        await wait()
        objs = await g.ev("__G.ED.cur.objects.filter(o=>o.type==='item')")
        assert len(objs) == 1 and objs[0]['props']['name'] == 'Badge', objs
        assert await g.ev("__G.ED.cur.mission") is None, 'pas de mission tant que rien n’est écrit'
        # 2. panneau Mission : objectif déduit
        await click('edMoreBtn'); await click('edMoreMission')
        assert 'Badge' in await g.ev("document.getElementById('edMisGoal0').textContent"), 'objectif déduit'
        # 3. saisie
        await setv('edMisTitle', 'Opération Badge')
        await setv('edMisBrief', 'Premier paragraphe.\n\nSecond paragraphe.')
        await setv('edMisOutro', 'Bien joué.')
        await setv('edMisLimit', 10)
        assert await g.ev("document.getElementById('edMisLimit').value") == '60', 'durée plancher 60 s'
        await click('edMisAdd')
        await setv('edMisT0', 45); await setv('edMisX0', 'Dépêchez-vous'); await setv('edMisW0', 'kevin')
        m = await g.ev("__G.ED.cur.mission")
        assert m['title'] == 'Opération Badge' and m['limit'] == 60, m
        assert m['msgs'] == [{'t': 45, 'who': 'kevin', 'text': 'Dépêchez-vous'}], m['msgs']
        # 4. annuler : la dernière modification du message est défaite, la mission reste
        await click('edPanelClose')
        await click('edUndo')
        await wait(200)
        m = await g.ev("__G.ED.cur.mission")
        assert m and m['title'] == 'Opération Badge' and len(m['msgs']) == 1 and m['msgs'][0]['who'] == '', m
        await click('edRedo')
        assert (await g.ev("__G.ED.cur.mission"))['msgs'][0]['who'] == 'kevin', 'rétablir'
        # 5. mission vide : elle disparaît de la carte
        await click('edMoreBtn'); await click('edMoreMission')
        await setv('edMisTitle', ''); await setv('edMisBrief', ''); await setv('edMisOutro', ''); await setv('edMisLimit', 0)
        for i in range(3):
            if await g.ev("!!document.getElementById('edMisDel0')"): await click('edMisDel0')
        assert await g.ev("__G.ED.cur.mission") is None, 'mission vide supprimée'
        await click('edPanelClose')
        # 6. on la réécrit pour la jouer
        await click('edMoreBtn'); await click('edMoreMission')
        await setv('edMisTitle', 'Opération Badge'); await setv('edMisBrief', 'Premier paragraphe.\n\nSecond paragraphe.')
        await click('edPanelClose')
        # 7. jouer la mission : départ, sortie, briefing de la mission, objectif affiché
        await g.ev("document.querySelector('#edPal [data-put=\"spawn\"]').click()")
        await g.ed_click(3, 3)
        await g.ed_tool('pencil'); await g.ed_tile('X'); await g.ed_click(20, 12)
        await wait()
        await click('edPlay')
        await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
        await wait(400)
        intro = await g.ev("document.getElementById('intro').textContent")
        assert 'Opération Badge' in intro and 'Second paragraphe' in intro, intro[:200]
        assert 'Badge' in await g.ev("document.getElementById('misGoals').textContent"), 'objectif au briefing'
        await g.pg.click('#bStart')
        await g.ev("__G.paused=true")
        assert await g.ev("__G.S.mis!==undefined"), 'état de mission'
        await g.ev("__G.S.chars.forEach(c=>{c.f=0;c.x=19.6;c.y=12.5;c.path=[];c.order=null})")
        await g.ev("__G.update(0.1)")
        assert not await g.ev("__G.S.over"), 'sortie refusée tant que le badge manque'
