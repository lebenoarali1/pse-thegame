"""Cartes de bureaux livrées : menu Administration protégé par le code 1234 (choix du niveau et éditeur en sous-menus), dix cartes jouables (sans et avec PNJ), victoire à la sortie, cartes visibles dans l'éditeur une fois le code saisi."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=1000, h=700) as g:
        await g.ev("sessionStorage.clear();localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        wait = lambda ms=500: g.pg.wait_for_timeout(ms)
        async def type_(code):
            for d in code: await g.ev("document.querySelector('#cdPad button[data-k=\"%s\"]').click()" % d)
        # sans le code, l'éditeur ne montre pas les cartes livrées
        await g.ed_open()
        await click('edLibBtn')
        assert 'Plateau parquet' not in await g.ev("document.getElementById('edPanel').textContent"), 'cartes cachées sans le code'
        await click('edPanelClose'); await click('edClose')
        # menu Administration protégé : les deux sous-menus n'apparaissent qu'après le code
        assert await g.ev("document.getElementById('bLevels').offsetParent===null && document.getElementById('bEditor').offsetParent===null"), 'sous-menus cachés'
        assert '🔑' in await g.ev("document.getElementById('bAdmin').textContent"), 'clé : accès protégé'
        await click('bAdmin')
        assert await g.ev("document.getElementById('codeBox').classList.contains('show')"), 'pavé de code'
        await type_('0000')
        assert 'incorrect' in await g.ev("document.getElementById('cdP').textContent"), 'code faux refusé'
        assert not await g.ev("document.getElementById('admBox').classList.contains('show')"), 'menu fermé après un code faux'
        await type_('1234')
        assert await g.ev("document.getElementById('admBox').classList.contains('show')"), 'menu Administration ouvert'
        assert await g.ev("document.getElementById('bLevels').offsetParent!==null && document.getElementById('bEditor').offsetParent!==null"), 'choix du niveau et éditeur en sous-menus'
        await click('bLevels')
        btn = "document.querySelector('#lvList button[data-stage=cartes]')"
        assert '🔑' not in await g.ev(btn + ".textContent"), 'pas de second code'
        await g.ev(btn + ".click()")
        assert not await g.ev("document.getElementById('codeBox').classList.contains('show')"), 'pas de second code'
        n = await g.ev("document.querySelectorAll('#lvList button[data-map]').length")
        assert n == 10, ('dix cartes', n)
        names = await g.ev("[...document.querySelectorAll('#lvList button[data-map]')].map(b=>b.textContent)")
        assert 'sans PNJ' in names[0] and 'avec PNJ' in names[1], names[:2]
        assert any('2 étages' in x for x in names), names
        await click('lvBack')
        assert await g.ev("document.getElementById('lvT').textContent") == 'Choix du niveau', 'retour à la liste'
        await click('lvBack')
        assert await g.ev("document.getElementById('admBox').classList.contains('show')"), 'retour au menu Administration'
        # les cartes sont dans l'éditeur une fois le code saisi
        await click('bEditor')
        await g.pg.wait_for_timeout(250)
        await click('edLibBtn')
        assert 'Plateau parquet' in await g.ev("document.getElementById('edPanel').textContent"), 'cartes visibles après le code'
        await click('edPanelClose'); await click('edClose')

        async def play(i):
            """Lance la i-ème carte du menu (le code est retenu pour la session)"""
            if await g.ev("document.body.classList.contains('custom')"):
                async with g.pg.expect_navigation():
                    await click('bQuit')
                await g.pg.wait_for_function("!document.body.classList.contains('custom')", timeout=15000)
                await wait(300)
            await click('bLevels')
            await g.ev("document.querySelector('#lvList button[data-stage=cartes]').click()")
            await wait(200)
            label = await g.ev("document.querySelectorAll('#lvList button[data-map]')[%d].textContent" % i)
            async with g.pg.expect_navigation():
                await g.ev("document.querySelectorAll('#lvList button[data-map]')[%d].click()" % i)
            await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
            await wait(300)
            await g.pg.click('#bStart')
            await g.ev("__G.paused=true")
            return label
        fails = []
        for i in range(10):
            label = await play(i)
            assert await g.ev("__G.S.chars.length") == 4, label
            avec = 'avec PNJ' in label
            ne = await g.ev("__G.S.enemies.length")
            assert (ne > 0) == avec, (label, ne)
            if avec: assert await g.ev("__G.S.enemies.filter(e=>e.type==='vigile').length") >= 1, label
            await g.run(8)
            over = await g.ev("__G.S.over")
            if over: fails.append((label, over, await g.ev("__G.S.enemies.filter(e=>e.state!=='patrol'&&e.state!=='idle').map(e=>e.name+':'+e.state+'@'+e.f+','+Math.round(e.x)+','+Math.round(e.y))")))
            if over: continue
            # victoire : tous les héros près d'une sortie
            ex = await g.ev("(()=>{for(let f=0;f<__G.MAP.length;f++)for(let y=0;y<__G.MAP[f].length;y++){const x=__G.MAP[f][y].indexOf('X');if(x>=0)return [f,x,y]}})()")
            assert ex, label
            await g.ev("(()=>{const [f,x,y]=%s;__G.S.chars.forEach(c=>{c.f=f;c.x=x+.5;c.y=y+.5;c.path=[];c.order=null});__G.S.enemies.forEach(e=>{if(e.type!=='camera')e.ko=true})})()" % json.dumps(ex))
            await g.run(1)
            assert await g.ev("__G.S.over") == 'win', ('victoire', label)
        assert not fails, fails
        assert not g.errs, g.errs[:3]
        # le siège sur deux étages : deux étages dans le moteur, héros au premier étage
        await play(8)
        assert await g.ev("__G.MAP.length") == 2
        assert await g.ev("__G.S.chars.every(c=>c.f===1)"), 'les héros partent de l’étage'
        await g.shot('57_siege')
    print('OK 57')
import asyncio; asyncio.run(main())
