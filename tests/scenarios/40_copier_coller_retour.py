"""Éditeur : sélection, copie, coupe et collage de cases ; fenêtre « Envoyer un retour » (texte et adresse d'issue)."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        await g.skip_dialog()
        await g.ev("document.getElementById('end').classList.remove('show')")
        await g.ed_open()
        await g.ev("document.getElementById('edLibBtn').click();document.getElementById('edNewBtn').click()")
        await g.ev("document.getElementById('edNewW').value=24;document.getElementById('edNewH').value=14;document.getElementById('edCreate').click()")
        # on peint d'abord un petit motif de plantes en (2,2)-(3,3), puis on le copie et on le colle en (10,6)
        await g.ed_tile('p')
        for (x,y) in [(2,2),(3,2),(2,3),(3,3)]:
            await g.ed_click(x, y)
        await g.ed_tool('sel')
        await g.ed_drag((2,2),(3,3))
        assert await g.ev("document.getElementById('edAct').classList.contains('show')"), 'barre de sélection'
        await g.ev("document.getElementById('edCopy').click()")
        assert 'copiées' in await g.ev("document.getElementById('edMsg').textContent")
        assert await g.ev("__G.ED.tool") == 'paste', 'passage automatique en collage'
        await g.ed_click(10, 6)
        for (x,y) in [(10,6),(11,6),(10,7),(11,7)]:
            assert await g.ed_cell(x, y) == 'p', ('collé', x, y)
        # couper : la zone d'origine redevient du sol
        await g.ed_tool('sel'); await g.ed_drag((2,2),(3,3))
        await g.ev("document.getElementById('edCut').click()")
        assert await g.ed_cell(2, 2) == '.' and await g.ed_cell(3, 3) == '.', 'coupé'
        # annuler remet les plantes
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ed_cell(2, 2) == 'p', 'annulation du couper'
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
