"""Éditeur de cartes : objets (escaliers et gaines reliés, interrupteur, caméra, lieux, départ, ordinateur, porte, mobilier orienté), panneau de réglage, liaison sur la carte, déplacement, suppression, miroir et copie avec les objets."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        objs = lambda t=None: g.ev("__G.ED.cur.objects.filter(o=>%s)" % ("o.type==='%s'" % t if t else 'true'))
        click = lambda i: g.ev("document.getElementById('%s').click()" % i)
        await g.ed_open()
        # la démo livre ses objets ; escaliers reliés
        n = await g.ev("__G.ED.cur.objects.length")
        assert n >= 15, ('objets de la démo', n)
        await click('edFloor1'); await g.ed_tool('obj')
        await g.ed_click(20, 7)
        assert await g.ev("document.getElementById('edProps')!==null"), 'bouton Régler'
        await click('edProps')
        assert 'Relié à' in await g.ev("document.querySelector('#edPanel .edhint:nth-of-type(2)').textContent"), 'état du lien'
        # délier : copie du modèle, les deux extrémités sont libres
        await click('edLinkCut')
        assert not await g.ev("!!__G.ED.cur.builtin"), 'modification : copie créée'
        free = await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs'&&!o.props.to).length")
        assert free == 2, ('deux escaliers libres', free)
        # liaison automatique
        await click('edLinkAuto')
        assert await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs'&&!o.props.to).length") == 0, 'relié automatiquement'
        # liaison sur la carte : délier puis choisir l'autre extrémité à l'étage 0
        await click('edLinkCut'); await click('edLinkPick')
        assert await g.ev("!!__G.ED.pickFrom") and await g.ev("document.getElementById('edBanner').classList.contains('show')"), 'recherche en cours'
        await click('edFloor0')
        await g.ed_click(10, 10)  # rien à relier ici
        assert await g.ev("!!__G.ED.pickFrom"), 'case sans passage : on continue'
        await g.ed_click(19, 1)
        assert await g.ev("!__G.ED.pickFrom"), 'lien fait'
        assert await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs'&&o.props.to).length") == 4, 'les quatre escaliers sont reliés deux à deux'
        await click('edPanelClose')
        # effacer la case d'un escalier retire l'objet et défait le lien
        await click('edFloor0'); await g.ed_tool('pencil'); await g.ed_tile('.'); await g.ed_click(19, 1)
        await g.pg.wait_for_timeout(100)
        assert await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs').length") == 3, 'objet retiré avec la case'
        assert await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs'&&o.props.to).length") == 2, 'plus de lien orphelin : seule l\'autre paire reste reliée'
        await click('edUndo')
        assert await g.ev("__G.ED.cur.objects.filter(o=>o.type==='stairs').length") == 4, 'annulation : objet revenu'

        # nouvelle carte : poser des objets
        await click('edLibBtn'); await click('edNewBtn')
        await g.ev("document.getElementById('edNewW').value=30;document.getElementById('edNewH').value=20;document.getElementById('edNewF').value=2;document.getElementById('edCreate').click()")
        await g.pg.wait_for_timeout(300)
        await g.ev("document.querySelector('#edPal [data-put=\"camera\"]').click()")
        await g.ed_click(5, 5)
        cams = await objs('camera')
        assert len(cams) == 1 and cams[0]['props']['sweep'] == 30 and cams[0]['f'] == 0, cams
        await click('edProps')
        await g.ev("(()=>{const i=document.getElementById('edP-angle');i.value=90;i.dispatchEvent(new Event('change'))})()")
        await g.ev("(()=>{const i=document.getElementById('edP-range');i.value=99;i.dispatchEvent(new Event('change'))})()")
        c = (await objs('camera'))[0]['props']
        assert c['angle'] == 90 and c['range'] == 15, ('réglages bornés', c)
        await click('edPanelClose')
        # poser deux fois au même endroit sélectionne l'existant
        await g.ed_click(5, 5)
        assert len(await objs('camera')) == 1, 'pas de doublon'
        # lieux, interrupteur, départ
        for k, cell in [('poi-cafe',(8,3)),('poi-smoke',(9,3)),('switch',(10,3)),('spawn',(11,3))]:
            await g.ev("document.querySelector('#edPal [data-put=\"%s\"]').click()" % k)
            await g.ed_click(*cell)
        assert len(await objs('poi')) == 2 and len(await objs('switch')) == 1 and len(await objs('spawn')) == 1
        assert sorted(o['props']['kind'] for o in await objs('poi')) == ['cafe', 'smoke']
        # déplacer le départ avec l'outil Objet (un seul pas d'annulation)
        await g.ed_tool('obj')
        depth = await g.ev("__G.ED.undo.length")
        await g.ed_drag((11,3),(14,6))
        sp = (await objs('spawn'))[0]
        assert (sp['x'], sp['y']) == (14, 6), ('déplacé', sp)
        assert await g.ev("__G.ED.undo.length") == depth + 1, 'un seul pas pour le déplacement'
        await click('edUndo')
        assert (await objs('spawn'))[0]['x'] == 11, 'déplacement annulé'
        # zone éclairée de l'interrupteur : prendre la sélection
        await g.ed_tool('sel'); await g.ed_drag((2,2),(12,8))
        await g.ed_tool('obj'); await g.ed_click(10, 3)
        await click('edProps'); await click('edSwSel')
        sw = (await objs('switch'))[0]['props']
        assert [sw['x0'], sw['y0'], sw['x1'], sw['y1']] == [2, 2, 12, 8], sw
        await click('edSwAll'); await click('edPanelClose')
        # ordinateur : l'objet apparaît avec la case, nom et action
        await g.ed_tool('pencil'); await g.ed_tile('T'); await g.ed_click(20, 12)
        assert len(await objs('pc')) == 1, 'objet ordinateur créé avec la case'
        await g.ed_tool('obj'); await g.ed_click(20, 12); await click('edProps')
        await g.ev("(()=>{const i=document.getElementById('edP-name');i.value='Poste du DG';i.dispatchEvent(new Event('change'))})()")
        await g.ev("(()=>{const i=document.getElementById('edP-a_disco');i.checked=true;i.dispatchEvent(new Event('change'))})()")
        pc = (await objs('pc'))[0]['props']
        assert pc['name'] == 'Poste du DG' and pc['a_disco'] is True and pc['a_door'] is True, pc
        await click('edPanelClose')
        # porte : changement du niveau d'accès
        await g.ed_tool('pencil'); await g.ed_tile('1'); await g.ed_click(15, 12)
        await g.ed_tool('obj'); await g.ed_click(15, 12); await click('edProps')
        await g.ev("(()=>{const s=document.getElementById('edDoorKind');s.value='2';s.dispatchEvent(new Event('change'))})()")
        assert await g.ed_cell(15, 12) == '2', 'porte rouge'
        await click('edPanelClose')
        # mobilier orienté
        await g.ed_tool('pencil'); await g.ed_tile('d'); await g.ed_click(17, 12)
        await g.ed_tool('obj'); await g.ed_click(17, 12); await click('edProps'); await click('edDir1')
        d = [o for o in await objs('furniture')]
        assert len(d) == 1 and d[0]['r'] == 1, d
        await click('edPanelClose')

        # miroir : la caméra suit la case ; copier-coller emporte les objets
        await g.ed_tool('sel'); await g.ed_drag((1,1),(9,9))
        await click('edFlipH')
        cam = (await objs('camera'))[0]
        assert cam['x'] == 1 + 9 - 5, ('caméra retournée', cam['x'])
        await click('edFlipH')
        assert (await objs('camera'))[0]['x'] == 5, 'miroir deux fois : retour'
        await click('edCopy')
        await g.ed_click(16, 14)
        assert len(await objs('camera')) == 2, 'copie avec l\'objet'
        assert len({o['id'] for o in await objs()}) == len(await objs()), 'identifiants uniques'
        # effacer la zone retire les objets libres
        await g.ed_tool('sel'); await g.ed_drag((1,1),(9,9)); await click('edClear')
        assert len(await objs('camera')) == 1 and len(await objs('poi')) == 2, 'objets libres effacés avec la zone (restent ceux collés)'
        assert (await objs('camera'))[0]['x'] == 20, 'la caméra restante est la copie'
        # suppression directe et Suppr
        await g.ed_tool('obj'); await g.ed_click(20, 18)
        await click('edObjDel')
        assert len(await objs('camera')) == 0, 'caméra supprimée'
        assert not g.errs, g.errs
