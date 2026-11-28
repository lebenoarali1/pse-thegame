"""Éditeur : sélection, copie et collage de cases (cases protégées intactes) ; fenêtre « Envoyer un retour » (texte et adresse d'issue)."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        await g.skip_dialog()
        await g.ev("document.getElementById('end').classList.remove('show')")
        await g.ev("document.getElementById('bEditor').click();document.getElementById('edDup').click()")
        await g.ev("document.getElementById('edCv').scrollIntoView()")
        box = await g.ev("(()=>{const r=document.getElementById('edCv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        P = lambda x,y: (box[0]+(x+.5)/24*box[2], box[1]+(y+.5)/14*box[3])
        tool = lambda t: g.ev("document.querySelector('#edPal button[data-tool=\"%s\"]').click()" % t)
        # on peint d'abord un petit motif de plantes en (2,2)-(3,3), puis on le copie et on le colle en (10,6)
        await tool('p')
        for (x,y) in [(2,2),(3,2),(2,3),(3,3)]:
            await g.pg.mouse.click(*P(x,y))
        await tool('sel')
        await g.pg.mouse.move(*P(2,2)); await g.pg.mouse.down(); await g.pg.mouse.move(*P(3,3)); await g.pg.mouse.up()
        await g.ev("document.getElementById('edCopy').click()")
        assert 'copiées' in await g.ev("document.getElementById('edMsg').textContent")
        await tool('paste')
        await g.pg.mouse.click(*P(10,6))
        await g.ev("document.getElementById('edUse').click()")
        for (x,y) in [(10,6),(11,6),(10,7),(11,7)]:
            assert await g.ev("__G.MAP[0][%d][%d]" % (y,x)) == 'p', ('collé', x, y)
        # retour : le texte contient version, contexte et état ; l'adresse d'issue est préremplie
        await g.ev("document.getElementById('mFeed').click()")
        assert await g.ev("document.getElementById('fbBox').classList.contains('show')")
        await g.ev("document.getElementById('fbTxt').value='Le garde reste coincé\\nsous la plante'")
        opened = []
        await g.pg.evaluate("window.open=(u)=>{window.__opened=u}")
        await g.ev("document.getElementById('fbIssue').click()")
        u = await g.ev("window.__opened")
        assert u.startswith('https://github.com/lebenoarali1/pse-thegame/issues/new?title=') and 'Version' in __import__('urllib.parse').parse.unquote(u), u
        assert not g.errs, g.errs
