"""Éditeur de niveau : liste des niveaux, peinture des cases (cases protégées intactes), copie locale, utilisation dans le jeu, commit GitHub simulé."""
import sys, json; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.clear()")
        await g.ev("document.getElementById('bEditor').click()")
        assert await g.ev("document.getElementById('edBox').classList.contains('show')"), 'éditeur ouvert'
        assert await g.ev("document.getElementById('edLevel').options.length")>=1, 'au moins le niveau démo'
        # le niveau livré est protégé
        await g.ev("document.getElementById('edSave').click()")
        assert 'protégé' in await g.ev("document.getElementById('edMsg').textContent")
        await g.ev("document.getElementById('edDup').click()")
        assert await g.ev("document.getElementById('edLevel').options.length")==2, 'copie ajoutée'
        # peindre un mur sur une case de sol (centre de la case 8,3) et tenter une case protégée (escalier)
        await g.ev("document.getElementById('edCv').scrollIntoView()")
        fx, fy = await g.ev("(()=>{const m=__G.allLevels()[0].floors[0];for(let y=2;y<12;y++)for(let x=2;x<22;x++)if(m[y][x]=='.')return [x,y]})()")
        box = await g.ev("(()=>{const r=document.getElementById('edCv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
        async def click_cell(x,y):
            await g.pg.mouse.click(box[0]+(x+.5)/24*box[2], box[1]+(y+.5)/14*box[3])
        await g.pg.click('#edPal button[data-tool="#"]')
        await click_cell(fx,fy)
        await g.ev("document.getElementById('edUse').click()")
        assert await g.ev("__G.MAP[0][%d][%d]"%(fy,fx))=='#', 'mur peint appliqué au jeu'
        # case protégée (escalier RDC en 19,1) inchangée
        await g.ev("document.getElementById('bEditor').click()")
        await g.pg.click('#edPal button[data-tool="."]')
        await click_cell(19,1)
        await g.ev("document.getElementById('edUse').click()")
        assert await g.ev("__G.MAP[0][1][19]")=='U', 'escalier protégé'
        # commit GitHub simulé
        calls=[]
        async def route(r):
            calls.append((r.request.method, r.request.url))
            if r.request.method=='GET': await r.fulfill(status=404, body='{}')
            else: await r.fulfill(status=201, body='{}')
        await g.pg.route('https://api.github.com/**', route)
        await g.ev("document.getElementById('bEditor').click()")
        await g.ev("document.getElementById('edTok').value='tok'")
        await g.ev("document.getElementById('edGit').click()")
        await g.pg.wait_for_timeout(800)
        assert any(m=='PUT' and 'src/levels/niveau-' in u for m,u in calls), calls
        assert 'Commit fait' in await g.ev("document.getElementById('edMsg').textContent")
        assert not [e for e in g.errs if "404" not in e], g.errs
