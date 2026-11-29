"""Missions des cartes : briefing et objectifs à l'écran titre, objets à ramasser (réservé à un héros, perdu si le porteur est pris), fichier à télécharger, messages minutés, sortie refusée tant qu'il manque un objectif, victoire avec record."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
PATCH = """(()=>{const m=JSON.parse(localStorage.getItem('plansocial.map.play'));
m.objects.push({id:'itA',type:'item',f:0,x:28,y:6,props:{name:'Badge du DG',icon:'🪪',req:true,who:'',hint:'au centre'}});
m.objects.push({id:'itB',type:'item',f:0,x:27,y:8,props:{name:'Photo',icon:'📄',req:false,who:'jordan',hint:''}});
const pc=m.objects.find(o=>o.type==='pc'&&o.props.name==='bureau');pc.props.a_dl=true;pc.props.file='Liste des départs';pc.props.req=true;
m.mission={title:'Essai mission',briefing:'Premier paragraphe.\\n\\nSecond paragraphe.',outro:'Bravo, la liste est à vous.',limit:300,msgs:[{t:5,who:'',text:'Message minuté'},{t:8,who:'kevin',text:'Je parle'}]};
localStorage.setItem('plansocial.map.play',JSON.stringify(m));return pc.id})()"""
async def main():
    async with G(w=1000, h=700) as g:
        await g.ev("sessionStorage.clear();localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        wait = lambda ms=500: g.pg.wait_for_timeout(ms)
        # lancer une carte livrée puis y ajouter une mission
        await click('bLevels')
        await g.ev("document.querySelector('#lvList button[data-stage=cartes]').click()")
        async with g.pg.expect_navigation():
            await g.ev("document.querySelector('#lvList button[data-map]').click()")
        await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
        pcid = await g.ev(PATCH)
        async with g.pg.expect_navigation():
            await g.ev("location.reload()")
        await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
        await wait(400)
        # briefing et objectifs sur l'écran titre
        assert await g.ev("document.querySelector('#intro .sub').textContent") == 'Essai mission'
        assert await g.ev("document.querySelectorAll('#intro .box > p').length") == 2, 'deux paragraphes de briefing'
        goals = await g.ev("document.getElementById('misGoals').textContent")
        assert 'Badge du DG' in goals and 'Liste des départs' in goals and 'Bonus' in goals and 'sortie' in goals, goals
        await g.pg.click('#bStart')
        await g.ev("__G.paused=true")
        await g.run(0.2); await wait(400)
        assert 'Liste des départs' in await g.ev("document.getElementById('obj').textContent"), 'objectif courant affiché'
        assert await g.ev("__G.S.mis===undefined||Object.keys(__G.S.mis.done).length===0")
        # le héros est trop loin : rien ramassé ; sur l'objet : ramassé
        await g.tp('kevin', 0, 28.5, 6.5); await g.run(0.2)
        assert await g.ev("__G.S.mis.held.itA") == 'kevin', 'badge ramassé par Kévin'
        # objet réservé à Max : Kévin ne le prend pas, Max oui
        await g.tp('kevin', 0, 27.5, 8.5); await g.run(0.2)
        assert await g.ev("__G.S.mis.held.itB") is None, 'objet réservé à Max'
        assert 'Seul Max' in await g.ev("document.getElementById('toast').textContent")
        await g.tp('jordan', 0, 27.5, 8.5); await g.run(0.2)
        assert await g.ev("__G.S.mis.held.itB") == 'jordan', 'photo ramassée par Max'
        # messages minutés
        await g.run(9)
        t = await g.ev("document.getElementById('toast').textContent")
        assert 'Message minuté' in t, t
        assert await g.ev("__G.getC('kevin').say") == 'Je parle' or await g.ev("__G.S.mis.msgs.m1") == 1
        # objectif manquant : la sortie est refusée
        for cid, (x, y) in {'kevin': (34.5, 17.5), 'nadege': (34.5, 18.5), 'marc': (33.5, 17.5), 'jordan': (33.5, 18.5)}.items():
            await g.tp(cid, 0, x, y)
        await g.run(0.5)
        assert await g.ev("__G.S.over") is None, 'sortie refusée sans le fichier'
        assert 'Pas encore' in await g.ev("document.getElementById('toast').textContent")
        # le porteur est pris : le badge retourne à sa place
        await g.ev("__G.getC('kevin').out=true"); await g.run(0.2)
        assert await g.ev("__G.S.mis.held.itA") is None and not await g.ev("!!__G.S.mis.done.itA"), 'badge perdu'
        await g.ev("__G.getC('kevin').out=false")
        await g.tp('kevin', 0, 28.5, 6.5); await g.run(0.2)
        assert await g.ev("__G.S.mis.held.itA") == 'kevin', 'badge repris'
        # téléchargement par Nadia
        await g.tp('nadege', 0, 24.5, 15.5)
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'term',x:25,y:15})")
        for _ in range(40):
            if await g.ev("!!__G.pcm"): break
            await g.run(0.5)
        assert await g.ev("!!__G.pcm"), 'menu ordinateur'
        assert 'Liste des départs' in await g.ev("document.getElementById('pcm').textContent")
        await g.ev("__G.pcChoose('dl')")
        for _ in range(60):
            if await g.ev("!!__G.S.mis.done['%s']" % pcid): break
            await g.run(0.5)
        assert await g.ev("!!__G.S.mis.done['%s']" % pcid), 'fichier téléchargé'
        # sortie : tout est fait
        for cid, (x, y) in {'kevin': (34.5, 17.5), 'nadege': (34.5, 18.5), 'marc': (33.5, 17.5), 'jordan': (33.5, 18.5)}.items():
            await g.tp(cid, 0, x, y)
        await g.run(0.5)
        assert await g.ev("__G.S.over") == 'win', 'victoire'
        assert await g.ev("document.getElementById('eT').textContent") == 'Mission accomplie'
        p = await g.ev("document.getElementById('eP').textContent")
        assert 'la liste est à vous' in p and 'bonus sur 1' in p, p
        sc = await g.ev("document.getElementById('eSc').textContent")
        assert '+ bonus 150' in sc and 'Premier score' in sc, sc
        rec = await g.ev("JSON.parse(localStorage.getItem('plansocial.records'))")
        assert len(rec) == 1 and list(rec.values())[0]['total'] > 0, rec
        assert not g.errs, g.errs
