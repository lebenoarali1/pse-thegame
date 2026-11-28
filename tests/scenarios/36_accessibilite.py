"""Accessibilité : taille du texte, contraste élevé, animations réduites (classes du corps de page, mémorisés)."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.removeItem('plansocial.settings')")
        await g.ev("document.getElementById('mText').click()")
        assert await g.ev("document.body.classList.contains('txt1')"), 'texte grand'
        await g.ev("document.getElementById('mText').click()")
        assert await g.ev("document.body.classList.contains('txt2')"), 'texte très grand'
        await g.ev("document.getElementById('mText').click()")
        assert await g.ev("!document.body.classList.contains('txt1')&&!document.body.classList.contains('txt2')"), 'texte normal'
        await g.ev("document.getElementById('mContrast').click();document.getElementById('mCalm').click()")
        assert await g.ev("document.body.classList.contains('hc')&&document.body.classList.contains('calm')")
        s = await g.ev("JSON.parse(localStorage.getItem('plansocial.settings'))")
        assert s['contrast'] is True and s['calm'] is True, s
        assert 'oui' in await g.ev("document.getElementById('mCalm').textContent")
        assert not g.errs, g.errs
