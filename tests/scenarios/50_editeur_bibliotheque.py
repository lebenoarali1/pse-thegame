"""Éditeur de cartes : bibliothèque (nouvelle carte 100 x 100 à 5 étages, dupliquer, supprimer avec confirmation), taille, étages, export et import JSON, reprise des anciens niveaux, persistance."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        # un ancien niveau local (ancien éditeur) devient une carte de la bibliothèque, une seule fois
        await g.ev("(()=>{const d=JSON.parse(JSON.stringify(__G.allLevels()[0]));d.id='ancien';d.name='Ancien niveau';localStorage.setItem('plansocial.levels',JSON.stringify([d]))})()")
        await g.ed_open()
        await g.ev("document.getElementById('edLibBtn').click()")
        names = await g.ev("[...document.querySelectorAll('#edPanel .edmap')].map(r=>r.textContent)")
        assert any('Ancien niveau' in n for n in names), names
        assert len(names) == 4, ('1 carte reprise + 3 modèles', names)
        await g.ev("document.getElementById('edPanelClose').click()")
        await g.ev("document.getElementById('edLibBtn').click()")
        assert len(await g.ev("[...document.querySelectorAll('#edPanel .edmap')]")) == 4, 'pas de seconde reprise'

        # nouvelle carte maximale : 100 x 100, 5 étages, pourtour muré
        await g.ev("document.getElementById('edNewBtn').click()")
        await g.ev("(()=>{const n=document.getElementById('edNewName');n.value='Grande carte';document.getElementById('edNewW').value=100;document.getElementById('edNewH').value=100;document.getElementById('edNewF').value=5;document.getElementById('edCreate').click()})()")
        m = await g.ev("(()=>{const c=__G.ED.cur;return [c.name,c.w,c.h,c.floors.length,c.floors[4].rows.length,c.floors[4].rows[99].length,c.floors[4].rows[0]==='#'.repeat(100),c.floors.map(f=>f.name).join()]})()")
        assert m == ['Grande carte', 100, 100, 5, 100, 100, True, 'RDC,R+1,R+2,R+3,R+4'], m
        assert await g.ev("document.querySelectorAll('#edFloors .edf').length") == 6, 'cinq étages et le bouton Étages'
        # valeurs hors limites : ramenées à 8..100 et 1..5
        await g.ev("document.getElementById('edLibBtn').click();document.getElementById('edNewBtn').click()")
        await g.ev("(()=>{document.getElementById('edNewW').value=500;document.getElementById('edNewH').value=2;document.getElementById('edNewF').value=9;document.getElementById('edCreate').click()})()")
        assert await g.ev("[__G.ED.cur.w,__G.ED.cur.h,__G.ED.cur.floors.length]") == [100, 8, 5], 'limites de taille et d\'étages'
        # retour sur la grande carte, peinture à l'étage 5 puis changement d'étage
        await g.ev("document.getElementById('edLibBtn').click()")
        await g.ev("[...document.querySelectorAll('#edPanel .edmap button')].find(b=>b.textContent.startsWith('Grande carte')).click()")
        assert await g.ev("__G.ED.cur.name") == 'Grande carte'
        await g.ev("document.getElementById('edFloor4').click()")
        assert await g.ev("__G.ED.floor") == 4
        await g.ev("__G.ED.view.z=24;__G.ED.view.x=48;__G.ED.view.y=48")
        await g.ed_tile('p'); await g.ed_click(50, 50)
        assert await g.ed_cell(50, 50) == 'p' and await g.ed_cell(50, 50, 0) == '.', 'peinture limitée à l\'étage affiché'

        # taille : 100 x 100 vers 60 x 40, contenu collé en haut à gauche, pourtour refait
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreSize').click()")
        await g.ev("(()=>{document.getElementById('edSizeW').value=60;document.getElementById('edSizeW').dispatchEvent(new Event('input'));document.getElementById('edSizeH').value=40;document.getElementById('edSizeH').dispatchEvent(new Event('input'))})()")
        await g.ev("document.getElementById('edSizeApply').click()")
        d = await g.ev("(()=>{const c=__G.ED.cur;return [c.w,c.h,c.floors[0].rows.length,c.floors[0].rows[0].length,c.floors[0].rows[39]==='#'.repeat(60)]})()")
        assert d == [60, 40, 40, 60, True], d
        assert '60 × 40 · 5 étages' in await g.ev("document.getElementById('edInfo').textContent")
        # la taille est annulable
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ev("[__G.ED.cur.w,__G.ED.cur.h]") == [100, 100], 'annulation du redimensionnement'
        await g.ev("document.getElementById('edRedo').click()")
        assert await g.ev("[__G.ED.cur.w,__G.ED.cur.h]") == [60, 40]

        # étages : renommer, dupliquer, monter, supprimer ; le dernier étage reste
        await g.ev("document.getElementById('edFloorsBtn').click()")
        await g.ev("(()=>{const n=document.getElementById('edFlName1');n.value='Bureaux';n.dispatchEvent(new Event('change'))})()")
        assert await g.ev("__G.ED.cur.floors[1].name") == 'Bureaux'
        await g.ev("document.getElementById('edFlAdd').click()")
        assert await g.ev("__G.ED.cur.floors.length") == 5, 'maximum de 5 étages'
        await g.ev("document.getElementById('edFlDel4').click()")
        await g.ev("document.getElementById('edFlDown0').click()")
        assert await g.ev("__G.ED.cur.floors.map(f=>f.name).slice(0,2).join()") == 'Bureaux,RDC', 'étage descendu'
        for _ in range(4): await g.ev("document.getElementById('edFlDel0').click()")
        assert await g.ev("__G.ED.cur.floors.length") == 1, 'au moins un étage'
        await g.ev("document.getElementById('edPanelClose').click()")

        # export JSON puis import : une carte de plus, identifiant neuf, contenu identique
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreIo').click()")
        js = await g.ev("document.getElementById('edJson').value")
        o = json.loads(js)
        assert o['v'] == 2 and o['w'] == 60 and o['h'] == 40 and len(o['floors']) == 1, 'export'
        o['name'] = 'Importée'
        await g.ev("document.getElementById('edImpText').value=%s" % json.dumps(json.dumps(o)))
        await g.ev("document.getElementById('edImpGo').click()")
        assert await g.ev("__G.ED.cur.name") == 'Importée' and await g.ev("__G.ED.cur.w") == 60, 'import'
        # JSON invalide : message d'erreur, carte inchangée
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreIo').click()")
        await g.ev("document.getElementById('edImpText').value='pas du json'")
        await g.ev("document.getElementById('edImpGo').click()")
        assert await g.ev("document.getElementById('edMsg').textContent") != '' and await g.ev("__G.ED.cur.name") == 'Importée', 'import invalide refusé'
        await g.ev("document.getElementById('edPanelClose').click()")

        # dupliquer puis supprimer (confirmation en deux temps)
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreDup').click()")
        assert (await g.ev("__G.ED.cur.name")).startswith('Copie de Importée')
        n0 = await g.ev("JSON.parse(localStorage.getItem('plansocial.maps.idx')).length")
        await g.pg.wait_for_timeout(700)
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreDel').click()")
        assert await g.ev("JSON.parse(localStorage.getItem('plansocial.maps.idx')).length") == n0, 'un seul clic ne supprime pas'
        await g.ev("document.getElementById('edMoreDel').click()")
        assert await g.ev("JSON.parse(localStorage.getItem('plansocial.maps.idx')).length") == n0 - 1, 'supprimée après confirmation'

        # persistance : après rechargement, l'éditeur rouvre la dernière carte
        last = await g.ev("__G.ED.cur.name")
        await g.pg.reload()
        await g.pg.wait_for_timeout(500)
        await g.ed_open()
        assert await g.ev("__G.ED.cur.name") == last and not await g.ev("!!__G.ED.cur.builtin"), 'dernière carte rouverte'
        assert not g.errs, g.errs
