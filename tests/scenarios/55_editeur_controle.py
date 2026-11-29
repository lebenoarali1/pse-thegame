"""Éditeur de cartes : contrôle (pastille, remarques qui mènent à l'endroit, chemin du départ à la sortie) et historique des versions (enregistrer, restaurer, supprimer, sauvegarde à l'ouverture)."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        badge = lambda: g.ev("document.getElementById('edCheck').textContent")
        wait = lambda ms=700: g.pg.wait_for_timeout(ms)
        await g.ed_open()
        # la démo livrée n'a aucune erreur
        assert await g.ev("document.getElementById('edCheck').className") != 'bad', ('démo', await badge())
        # versions : un modèle livré n'a pas d'historique
        await click('edMoreBtn'); await click('edMoreHist')
        assert 'Modèle livré' in await g.ev("document.querySelector('#edPanel .edpb').textContent")
        await click('edPanelClose')

        # nouvelle carte vierge : sans départ ni sortie
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=30;document.getElementById('edNewH').value=20;document.getElementById('edNewF').value=2;document.getElementById('edCreate').click()")
        await wait()
        assert '❌ 2' in await badge(), ('deux erreurs', await badge())
        await click('edCheck')
        n = await g.ev("document.querySelectorAll('#edPanel .edissue').length")
        assert n == 2, n
        await click('edPanelClose')
        # un départ et une sortie : jouable
        await g.ev("document.querySelector('#edPal [data-put=\"spawn\"]').click()")
        await g.ed_click(3, 3)
        await g.ed_tool('pencil'); await g.ed_tile('X'); await g.ed_click(25, 15)
        await wait()
        assert 'Jouable' in await badge(), ('jouable', await badge())
        await click('edCheck')
        assert 'Départs : 1 · Sorties : 1 · chemin de' in await g.ev("document.querySelector('#edPanel .edpb').textContent")
        await click('edPathToggle')
        assert await g.ev("__G.ED.showPath") and await g.ev("__G.ED.path.length") >= 22, 'chemin affiché'
        # un mur complet entre les deux : sortie inaccessible, la remarque mène à la sortie
        await g.ed_tool('line'); await g.ed_tile('#')
        await g.ed_drag((14, 0), (14, 19))
        await wait()
        assert '❌ 1' in await badge(), ('sortie murée', await badge())
        await click('edCheck')
        await click('edIssue0')
        assert await g.ev("JSON.stringify(__G.ED.mark)") == '[0,25,15]', 'repère sur la sortie'
        assert not await g.ev("document.getElementById('edPanel').classList.contains('show')"), 'panneau fermé'
        await g.ed_tool('hand'); await g.ed_click(25, 15)
        assert await g.ev("__G.ED.mark") is None, 'le repère disparaît au toucher'
        # escalier sans lien : avertissement qui mène à l'escalier
        await click('edUndo'); await g.ed_tool('pencil'); await g.ed_tile('U'); await g.ed_click(8, 8)
        await wait()
        assert '⚠ 1' in await badge(), ('escalier seul', await badge())
        await click('edCheck')
        assert 'relié à rien' in await g.ev("document.querySelector('#edPanel .edissue').textContent")
        await click('edIssue0')
        assert await g.ev("JSON.stringify(__G.ED.mark)") == '[0,8,8]'
        await g.ed_tool('hand'); await g.ed_click(8, 8)

        # historique : une version à l'ouverture, puis des versions nommées
        await click('edMoreBtn'); await click('edMoreHist')
        assert 'À l’ouverture' in await g.ev("document.querySelector('#edPanel .edpb').textContent"), 'version d\'ouverture'
        await g.ev("(()=>{const i=document.getElementById('edVerLabel');i.value='Avec escalier'})()")
        await click('edVerSave')
        assert 'Avec escalier' in await g.ev("document.querySelector('#edPanel .edpb').textContent")
        vs = await g.ev("JSON.parse(localStorage.getItem('plansocial.hist.'+__G.ED.cur.id)).length")
        assert vs == 2, ('deux versions', vs)
        await click('edVerSave')  # identique : pas de doublon
        assert await g.ev("JSON.parse(localStorage.getItem('plansocial.hist.'+__G.ED.cur.id)).length") == 2
        await click('edPanelClose')
        # modifier, puis restaurer la version nommée
        await g.ed_tool('pencil'); await g.ed_tile('d'); await g.ed_click(10, 10)
        assert await g.ed_cell(10, 10) == 'd'
        await click('edMoreBtn'); await click('edMoreHist')
        txt = await g.ev("[...document.querySelectorAll('#edPanel .edver')].map(r=>r.textContent)")
        k = [i for i, t in enumerate(txt) if 'Avec escalier' in t][0]
        await click('edVerRestore%d' % k)
        assert await g.ed_cell(10, 10) == '.', 'carte restaurée'
        assert await g.ed_cell(8, 8) == 'U'
        assert await g.ev("document.getElementById('edUndo').disabled") is False, 'restauration annulable'
        assert 'Avant la restauration' in json.dumps(await g.ev("JSON.parse(localStorage.getItem('plansocial.hist.'+__G.ED.cur.id)).map(v=>v.label)")), 'état gardé avant restauration'
        await click('edUndo')
        assert await g.ed_cell(10, 10) == 'd', 'annulation de la restauration'
        # supprimer une version
        await click('edMoreBtn'); await click('edMoreHist')
        before = await g.ev("document.querySelectorAll('#edPanel .edver').length")
        await click('edVerDel0')
        assert await g.ev("document.querySelectorAll('#edPanel .edver').length") == before - 1
        print('OK 55')
