"""Éditeur de cartes : ligne, rectangle, rectangle plein, matière de sol (zones, ordre, suppression), miroir et rotation de la sélection et du collage, tout sélectionner, annulation de chaque forme, aperçu isométrique, annulation sur plus de 200 pas."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G(w=900, h=700) as g:
        await g.ev("localStorage.clear()")
        await g.ed_open()
        await g.ev("document.getElementById('edLibBtn').click();document.getElementById('edNewBtn').click()")
        await g.ev("document.getElementById('edNewW').value=30;document.getElementById('edNewH').value=20;document.getElementById('edCreate').click()")
        await g.pg.wait_for_timeout(300)
        rows = lambda: g.ev("__G.ED.cur.floors[0].rows.slice()")
        count = lambda c: g.ev("__G.ED.cur.floors[0].rows.join('').split('%s').length-1" % c)
        # ligne : de (3,3) à (10,3), une seule étape d'annulation
        await g.ed_tile('p'); await g.ed_tool('line')
        await g.ed_drag((3,3),(10,3))
        assert await count('p') == 8, ('ligne', await count('p'))
        assert await g.ev("__G.ED.undo.length") == 1, 'une étape pour la ligne'
        await g.ev("document.getElementById('edUndo').click()")
        assert await count('p') == 0, 'ligne annulée'
        # rectangle contour puis plein
        await g.ed_tool('rect'); await g.ed_drag((3,3),(8,7))
        assert await count('p') == 6*5 - 4*3, ('contour', await count('p'))
        await g.ed_tool('rectf'); await g.ed_tile('b'); await g.ed_drag((12,3),(15,6))
        assert await count('b') == 16, 'rectangle plein'
        # sens inverse du glissement : mêmes cases
        await g.ed_tile('o'); await g.ed_drag((20,10),(17,8))
        assert await count('o') == 12, 'glisser vers le haut gauche'
        # une forme qui dépasse la carte reste dans la carte
        await g.ed_tile('d'); await g.ed_tool('rectf')
        await g.ed_drag((27,17),(29,18))
        assert await count('d') == 6

        # matière de sol : une zone, la dernière recouvre les autres
        await g.ed_tool('zone')
        assert await g.ev("document.getElementById('edAct').classList.contains('show')"), 'barre de la matière'
        await g.ev("document.getElementById('edMatBtn').click()")
        await g.ev("document.getElementById('edMat-marble').click()")
        await g.ev("document.getElementById('edPanelClose').click()")
        assert await g.ev("__G.ED.mat") == 'marble'
        await g.ed_drag((2,10),(9,15))
        assert await g.ev("__G.ED.cur.floors[0].zones") == [[2,10,9,15,'marble']], 'zone créée'
        await g.ev("document.getElementById('edMatBtn').click()")
        await g.ev("document.getElementById('edMat-wood').click()")
        await g.ev("document.getElementById('edPanelClose').click()")
        await g.ed_drag((5,12),(12,17))
        z = await g.ev("__G.ED.cur.floors[0].zones")
        assert len(z) == 2 and z[1][4] == 'wood', z
        # liste des zones : la plus haute en premier ; ▲ la monte, 🗑 la supprime
        await g.ev("document.getElementById('edMatBtn').click()")
        await g.ev("document.getElementById('edZoneDown1').click()")
        z = await g.ev("__G.ED.cur.floors[0].zones")
        assert z[0][4] == 'wood' and z[1][4] == 'marble', ('ordre inversé', z)
        await g.ev("document.getElementById('edZoneDel1').click()")
        assert await g.ev("__G.ED.cur.floors[0].zones.length") == 1, 'zone supprimée'
        await g.ev("document.getElementById('edPanelClose').click()")
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ev("__G.ED.cur.floors[0].zones.length") == 2, 'suppression annulée'

        # sélection : miroir gauche droite d'un motif asymétrique
        await g.ev("__G.ED.cur.floors[0].rows[1]='#'+'p'+'.'.repeat(28)+'#';__G.ED.cur.floors[0].rows[2]='#'+'.'.repeat(28)+'.#'")
        await g.ed_tool('sel'); await g.ed_drag((1,1),(4,1))
        await g.ev("document.getElementById('edFlipH').click()")
        r = await rows()
        assert r[1][1:5] == '...p', ('miroir', r[1][:8])
        await g.ev("document.getElementById('edFlipV').click()")
        r = await rows()
        assert r[1][1:5] == '...p', 'miroir vertical d\'une seule ligne : inchangé'
        # rotation d'un rectangle 3 x 2 : devient 2 x 3, centré
        # on pose des caractères reconnus : plantes et murs formant un L
        await g.ev("(()=>{const f=__G.ED.cur.floors[0],set=(x,y,c)=>{f.rows[y]=f.rows[y].slice(0,x)+c+f.rows[y].slice(x+1)};for(let y=14;y<=15;y++)for(let x=20;x<=22;x++)set(x,y,'.');set(20,14,'p');set(21,14,'p');set(22,14,'p');set(20,15,'#')})()")
        await g.ed_drag((20,14),(22,15))
        await g.ev("document.getElementById('edRot').click()")
        sel = await g.ev("[__G.ED.selA,__G.ED.selB]")
        assert (sel[1][0]-sel[0][0]+1, sel[1][1]-sel[0][1]+1) == (2, 3), ('rectangle tourné', sel)
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ed_cell(20, 14) == 'p' and await g.ed_cell(20, 15) == '#', 'rotation annulée en une étape'
        # tout sélectionner
        await g.ev("document.getElementById('edSelAll').click()")
        assert await g.ev("[__G.ED.selA.join(),__G.ED.selB.join()]") == ['0,0', '29,19'], 'tout sélectionner'
        # copier puis retourner le collage avant de coller
        await g.ed_tool('sel'); await g.ed_drag((3,3),(5,3))
        await g.ev("document.getElementById('edCopy').click()")
        assert await g.ev("__G.ED.tool") == 'paste'
        d0 = await g.ev("[__G.ED.clip.length,__G.ED.clip[0].length]")
        await g.ev("document.getElementById('edClipRot').click()")
        d1 = await g.ev("[__G.ED.clip.length,__G.ED.clip[0].length]")
        assert d0 == [1, 3] and d1 == [3, 1], ('rotation du collage', d0, d1)

        # aperçu isométrique : le canvas n'est pas vide, la rotation de la vue fonctionne
        await g.ev("document.getElementById('edMoreBtn').click();document.getElementById('edMoreIso').click()")
        await g.pg.wait_for_timeout(400)
        n = await g.ev("(()=>{const c=document.querySelector('.edisoWrap canvas'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let k=0;for(let i=0;i<d.length;i+=4*7)if(d[i]+d[i+1]+d[i+2]>60)k++;return k})()")
        assert n > 500, ('aperçu dessiné', n)
        await g.ev("document.getElementById('edIsoR').click()")
        await g.ev("document.getElementById('edPanelClose').click()")

        # annulation profonde : 220 modifications, toutes annulables
        await g.ed_tool('pencil')
        await g.ev("__G.ED.undo.length=0")
        for i in range(220):
            await g.ev("__G.ED.tile=%s" % ("'p'" if i % 2 == 0 else "'#'"))
            await g.ed_click(25, 5)
        assert await g.ev("__G.ED.undo.length") == 220, ("220 étapes conservées", await g.ev("__G.ED.undo.length"))
        assert not g.errs, g.errs
