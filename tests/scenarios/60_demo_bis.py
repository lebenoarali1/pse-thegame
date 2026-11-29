"""Démo bis « La Liste » : lancement depuis le choix du niveau, briefing et objectifs, trois étages, objet réservé à Max, plan social, téléchargement par Nadia, bonus, victoire au quai."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=1000, h=700) as g:
        await g.ev("sessionStorage.clear();localStorage.clear()")
        wait = lambda ms=500: g.pg.wait_for_timeout(ms)
        await g.ev("document.getElementById('bLevels').click()")
        async with g.pg.expect_navigation():
            await g.ev("document.querySelector('#lvList button[data-stage=bis]').click()")
        await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
        await wait(400)
        # briefing
        assert await g.ev("document.querySelector('#intro .sub').textContent") == 'La Liste'
        assert await g.ev("document.querySelectorAll('#intro .box > p').length") == 4, 'quatre paragraphes'
        goals = await g.ev("document.getElementById('misGoals').textContent")
        for k in ['Badge de Corinne', 'liste_des_departs.xlsx', 'Plan social', 'Clé USB du stagiaire', 'primes_direction.xlsx', 'Note de frais', 'sortie']:
            assert k in goals, (k, goals)
        await g.pg.click('#bStart')
        await g.ev("__G.paused=true")
        await g.run(0.3)
        # état de départ : quatre héros à l'accueil, trois étages, des PNJ à chaque étage
        pos = await g.ev("__G.S.chars.map(c=>[c.id,c.f,Math.floor(c.x),Math.floor(c.y)])")
        assert all(p[1] == 0 for p in pos) and len({(p[2], p[3]) for p in pos}) == 4, pos
        per = await g.ev("[0,1,2].map(f=>__G.S.enemies.filter(e=>e.f===f).length)")
        assert all(n >= 4 for n in per), per
        m = await g.ev("JSON.parse(localStorage.getItem('plansocial.map.play'))")
        ids = {o['props']['name']: o['id'] for o in m['objects'] if o['type'] == 'item'}
        pcs = {o['props']['name']: o for o in m['objects'] if o['type'] == 'pc'}
        assert set(ids) == {'Clé USB du stagiaire', 'Badge de Corinne', 'Plan social', 'Note de frais du DG'}, ids
        await g.tp('kevin', 1, 22.5, 3.5); await g.run(0.2)
        assert await g.ev("__G.S.mis.held['%s']" % ids['Badge de Corinne']) is None, 'le badge est réservé à Max'
        await g.tp('kevin', 0, 3.5, 21.5)
        # marche réelle : Max traverse l'accueil, le portillon, l'escalier et la porte de la DRH jusqu'au badge
        await g.ev("__G.gotoPos(__G.getC('jordan'),7.5,13.5)")
        await g.run(14)
        assert await g.ev("__G.getC('jordan').f") == 0 and await g.ev("Math.floor(__G.getC('jordan').y)") <= 13, 'Max passe le portillon'
        await g.ev("__G.gotoPos(__G.getC('jordan'),20.5,12.5,{k:'stairs',sx:20,sy:11})")
        await g.run(14)
        assert await g.ev("__G.getC('jordan').f") == 1, 'Max monte au premier'
        await g.ev("__G.gotoPos(__G.getC('jordan'),22.5,3.5)")
        for _ in range(40):
            if await g.ev("!!__G.S.mis.held['%s']" % ids['Badge de Corinne']): break
            await g.run(1)
        assert await g.ev("__G.S.mis.held['%s']" % ids['Badge de Corinne']) == 'jordan', 'Max marche jusqu’au badge'
        assert not await g.ev("__G.getC('jordan').out"), 'jamais vu'
        # Kévin par les gaines : plan social dans le bureau du DG
        await g.tp('kevin', 2, 23.5, 4.5); await g.run(0.3)
        assert await g.ev("__G.S.mis.held['%s']" % ids['Plan social']) == 'kevin', 'Kévin prend le plan social'
        # route de Nadia : « Réunion urgente » depuis le secrétariat vide le bureau du DG et ouvre sa porte
        await g.blind_guards()
        sec = pcs['secrétariat']
        await g.tp('nadege', 2, sec['x'] - 0.5, sec['y'] + 1.5)
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'term',x:%d,y:%d})" % (sec['x'], sec['y']))
        for _ in range(40):
            if await g.ev("!!__G.pcm"): break
            await g.run(0.5)
        assert await g.ev("!!__G.pcm"), 'menu du secrétariat'
        txt = await g.ev("document.getElementById('pcm').textContent")
        assert 'Réunion urgente' in txt and 'primes_direction' in txt and 'lumière' in txt.lower(), txt
        await g.ev("__G.pcChoose('reu')")
        await g.run(25)
        dg = await g.ev("(()=>{const e=__G.S.enemies.find(q=>q.name==='Le DG');return [e.f,e.x,e.y]})()")
        assert dg[1] > 26 or dg[2] > 9, ('le DG a quitté son bureau', dg)
        assert await g.ev("!!__G.S.dOpen['2,19,9']"), 'la porte du DG est restée ouverte'
        # Nadia pirate le serveur RH
        pc = pcs['serveur RH']
        await g.tp('nadege', 1, pc['x'] - 0.5, pc['y'] + 0.5)
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'term',x:%d,y:%d})" % (pc['x'], pc['y']))
        for _ in range(40):
            if await g.ev("!!__G.pcm"): break
            await g.run(0.5)
        assert await g.ev("!!__G.pcm"), 'menu du serveur'
        assert 'liste_des_departs' in await g.ev("document.getElementById('pcm').textContent")
        await g.ev("__G.pcChoose('dl')")
        for _ in range(60):
            if await g.ev("!!__G.S.mis.done['%s']" % pc['id']): break
            await g.run(0.5)
        assert await g.ev("!!__G.S.mis.done['%s']" % pc['id']), 'liste téléchargée'
        # deux bonus à la main : la clé USB de la cafétéria et la note de frais de la terrasse
        await g.tp('kevin', 0, 12.5, 7.5); await g.run(0.3)
        assert await g.ev("__G.S.mis.held['%s']" % ids['Clé USB du stagiaire']) == 'kevin', 'clé USB prise'
        await g.tp('kevin', 2, 36.5, 22.5); await g.run(0.3)
        assert await g.ev("__G.S.mis.held['%s']" % ids['Note de frais du DG']) == 'kevin', 'note de frais prise'
        # les trois objectifs obligatoires sont faits : tout le monde au quai de livraison (RDC)
        for cid, (x, y) in {'kevin': (35.5, 4.5), 'nadege': (34.5, 4.5), 'marc': (35.5, 5.5), 'jordan': (34.5, 5.5)}.items():
            await g.tp(cid, 0, x, y)
        await g.run(0.6)
        assert await g.ev("__G.S.over") == 'win', 'victoire au quai'
        assert await g.ev("document.getElementById('eT').textContent") == 'Mission accomplie'
        assert 'jamais partie' in await g.ev("document.getElementById('eP').textContent"), 'texte de fin'
        p = await g.ev("document.getElementById('eP').textContent")
        assert 'bonus sur 3' in p, p
        sc = await g.ev("document.getElementById('eSc').textContent")
        assert '+ bonus' in sc, sc
        assert not g.errs, g.errs
