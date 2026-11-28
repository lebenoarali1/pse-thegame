"""Choix du niveau : démo + 20 niveaux (4 sous-sols) verrouillés, écran de paramètres (difficulté, fond de carte), rattachement d'un fond de carte à un niveau dans l'éditeur."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        await g.ev("document.getElementById('bLevels').click()")
        n = await g.ev("document.querySelectorAll('#lvList button').length")
        locked = await g.ev("document.querySelectorAll('#lvList button:disabled').length")
        assert n == 21 and locked == 19, (n, locked)  # la démo et l'étage 14 (code) sont jouables
        names = await g.ev("[...document.querySelectorAll('#lvList button')].map(b=>b.textContent)")
        assert sum('Sous-sol' in x for x in names) == 4, names
        # un niveau verrouillé ne s'ouvre pas ; la démo mène aux paramètres
        await g.ev("document.querySelector('#lvList button:disabled').click()")
        assert await g.ev("document.getElementById('lvSet').style.display")=='none'
        await g.ev("document.querySelector('#lvList button[data-stage=demo]').click()")
        assert await g.ev("document.getElementById('lvSet').style.display")=='', 'écran de paramètres'
        d0 = await g.ev("document.getElementById('lvDiff').textContent")
        await g.ev("document.getElementById('lvDiff').click()")
        assert d0 != await g.ev("document.getElementById('lvDiff').textContent"), 'difficulté changée'
        assert await g.ev("document.getElementById('lvMap').options.length")>=1, 'fond de carte'
        # éditeur : une copie rattachée à l'étage 3 apparaît comme fond de carte de ce niveau
        await g.ev("document.getElementById('bEditor').click();document.getElementById('edDup').click()")
        await g.ev("(()=>{const s=document.getElementById('edStage');s.value='e3';s.dispatchEvent(new Event('change'))})()")
        await g.ev("document.getElementById('edSave').click()")
        assert await g.ev("__G.allLevels().filter(l=>l.stage==='e3').length")==1, 'copie rattachée au niveau e3'
        assert not g.errs, g.errs
