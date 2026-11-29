"""Éditeur de cartes : ouverture sur le modèle livré, copie automatique à la première modification, peinture, annulation, commit GitHub simulé."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        await g.ed_open()
        assert await g.ev("document.getElementById('edBox').classList.contains('show')"), 'éditeur ouvert'
        assert '24 × 14 · 3 étages' in await g.ev("document.getElementById('edInfo').textContent"), 'taille du modèle démo'
        assert await g.ev("document.getElementById('edBanner').classList.contains('show')"), 'bandeau modèle livré'
        assert await g.ev("document.querySelectorAll('#edFloors .edf').length") == 4, 'trois étages et le bouton Étages'
        # première modification : la bibliothèque crée une copie, le modèle reste intact
        await g.ev("__G.ED.view.z=30;__G.ED.view.x=4;__G.ED.view.y=2")
        fx, fy = await g.ev("(()=>{const m=__G.ED.cur.floors[0].rows;for(let y=3;y<12;y++)for(let x=8;x<22;x++)if(m[y][x]=='.')return [x,y]})()")
        await g.ed_tile('#')
        await g.ed_click(fx, fy)
        assert await g.ed_cell(fx, fy) == '#', 'mur peint'
        assert not await g.ev("!!__G.ED.cur.builtin"), 'copie créée à la première modification'
        assert (await g.ev("__G.ED.cur.name")).startswith('Copie de'), 'nom de la copie'
        assert not await g.ev("document.getElementById('edBanner').classList.contains('show')"), 'plus de bandeau'
        # annuler puis rétablir
        await g.ev("document.getElementById('edUndo').click()")
        assert await g.ed_cell(fx, fy) == '.', 'annuler'
        await g.ev("document.getElementById('edRedo').click()")
        assert await g.ed_cell(fx, fy) == '#', 'rétablir'
        # pipette : prend le type de la case touchée
        await g.ed_tool('pick'); await g.ed_click(fx, fy)
        assert await g.ev("__G.ED.tile") == '#' and await g.ev("__G.ED.tool") == 'pencil', 'pipette'
        # l'enregistrement local conserve la carte
        await g.pg.wait_for_timeout(800)
        n = await g.ev("JSON.parse(localStorage.getItem('plansocial.maps.idx')).length")
        assert n == 1, ('bibliothèque', n)
        # commit GitHub simulé
        calls=[]
        async def route(r):
            calls.append((r.request.method, r.request.url))
            if r.request.method=='GET': await r.fulfill(status=404, body='{}')
            else: await r.fulfill(status=201, body='{}')
        await g.pg.route('https://api.github.com/**', route)
        await g.ev("document.getElementById('edMoreBtn').click()")
        await g.ev("document.getElementById('edMoreIo').click()")
        await g.ev("document.getElementById('edTok').value='tok'")
        await g.ev("document.getElementById('edGit').click()")
        await g.pg.wait_for_timeout(800)
        assert any(m=='PUT' and 'src/maps/' in u for m,u in calls), calls
        assert 'Commit fait' in await g.ev("document.getElementById('edMsg').textContent")
        assert not [e for e in g.errs if "404" not in e], g.errs
