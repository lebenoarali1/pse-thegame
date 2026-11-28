"""Accès à l'étage 14 protégé par le code 0504 : pavé numérique, code faux refusé, code juste lance le niveau (grille 60 x 40), retour à la démo."""
import sys; sys.path.insert(0,'tests')
from lib import G

async def main():
    async with G() as g:
        await g.ev("sessionStorage.clear()")
        assert await g.ev("__G.MAP[0].length") == 14, 'la démo garde sa grille 24 x 14'
        await g.ev("document.getElementById('bLevels').click()")
        btn = "document.querySelector('#lvList button[data-stage=e14]')"
        assert await g.ev(f"!{btn}.disabled"), "l'étage 14 est jouable"
        assert '🔑' in await g.ev(f"{btn}.textContent"), 'clé : accès protégé'
        await g.ev(f"{btn}.click()")
        assert await g.ev("document.getElementById('codeBox').classList.contains('show')"), 'pavé de code'
        async def type_(code):
            for d in code:
                await g.ev(f"document.querySelector('#cdPad button[data-k=\"{d}\"]').click()")
        await type_('1234')
        assert 'incorrect' in await g.ev("document.getElementById('cdP').textContent"), 'code faux refusé'
        assert await g.ev("sessionStorage.getItem('plansocial.party')") is None
        # code juste : la page se recharge avec la grille de l'étage 14
        async with g.pg.expect_navigation():
            await type_('0504')
        await g.pg.wait_for_timeout(500)
        assert await g.ev("sessionStorage.getItem('plansocial.party')") == '1'
        assert await g.ev("__G.MAP[0].length") == 40 and await g.ev("__G.MAP[0][0].length") == 60
        assert await g.ev("document.body.classList.contains('party')")
        # le titre annonce l'étage 14
        assert 'Étage 14' in await g.ev("document.querySelector('#intro p').textContent")
        # retour à la démo depuis le choix du niveau
        await g.ev("document.getElementById('bLevels').click()")
        await g.ev("document.querySelector('#lvList button[data-stage=demo]').click()")
        async with g.pg.expect_navigation():
            await g.ev("document.getElementById('lvGo').click()")
        await g.pg.wait_for_timeout(500)
        assert await g.ev("__G.MAP[0].length") == 14, 'retour à la démo'
        # dans la même session, le code n'est plus redemandé
        await g.ev("document.getElementById('bLevels').click()")
        await g.ev("document.querySelector('#lvList button[data-stage=e14]').click()")
        await g.pg.wait_for_timeout(600)
        assert await g.ev("__G.MAP[0].length") == 40, 'code retenu pour la session'
        assert not g.errs, g.errs
