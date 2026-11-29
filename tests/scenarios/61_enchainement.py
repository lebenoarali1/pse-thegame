"""Enchaînement : la fin de la démo propose la Démo bis, la fin de la Démo bis ramène à la démo, la défaite ne propose rien."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=1000, h=700) as g:
        await g.ev("sessionStorage.clear();localStorage.clear()")
        # défaite : pas d'enchaînement
        await g.ev("__G.fail('Test','Perdu')")
        assert await g.ev("document.getElementById('bNext').style.display") == 'none', 'rien après une défaite'
        # victoire de la démo : bouton vers la Démo bis
        await g.ev("document.getElementById('end').classList.remove('show');__G.S.over=null")
        await g.ev("__G.win()")
        assert await g.ev("document.getElementById('bNext').style.display") == '', 'bouton visible'
        assert 'Démo bis' in await g.ev("document.getElementById('bNext').textContent")
        async with g.pg.expect_navigation():
            await g.ev("document.getElementById('bNext').click()")
        await g.pg.wait_for_function("document.body.classList.contains('custom')", timeout=15000)
        await g.pg.wait_for_timeout(400)
        assert await g.ev("document.querySelector('#intro .sub').textContent") == 'La Liste', 'la Démo bis est lancée'
        await g.pg.click('#bStart')
        await g.ev("__G.paused=true")
        # victoire de la Démo bis : retour à la démo
        goals = await g.ev("JSON.parse(localStorage.getItem('plansocial.map.play')).objects.filter(o=>o.type==='item'||(o.type==='pc'&&o.props.a_dl)).map(o=>o.id)")
        await g.ev("(()=>{const m=__G.S.mis;for(const id of %s)m.done[id]=true})()" % json.dumps(goals))
        for cid, (x, y) in {'kevin': (35.5, 4.5), 'nadege': (34.5, 4.5), 'marc': (35.5, 5.5), 'jordan': (34.5, 5.5)}.items():
            await g.tp(cid, 0, x, y)
        await g.run(0.6)
        assert await g.ev("__G.S.over") == 'win'
        assert await g.ev("document.getElementById('bNext').textContent") == 'Retour à la démo'
        async with g.pg.expect_navigation():
            await g.ev("document.getElementById('bNext').click()")
        await g.pg.wait_for_timeout(600)
        assert not await g.ev("document.body.classList.contains('custom')"), 'retour à la démo'
        assert not g.errs, g.errs
