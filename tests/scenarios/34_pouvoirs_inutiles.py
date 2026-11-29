"""Pouvoirs inutiles : photo de groupe de Kévin (3 s) et message misérable de Djibril (fou rire des employés, discussion)."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("__G.getC('kevin').cd.e=0;__G.doAction(__G.getC('kevin'),'photo')"); await g.run(.6)
        n = await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='pose').length")
        assert n > 0, 'des PNJ posent'
        moving = await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='pose'&&e.moving).length")
        assert moving == 0, 'les PNJ qui posent sont figés'
        await g.run(4)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='pose').length")==0, 'la pose se termine après 3 s'
        await g.join_all(1); await g.tp('marc',1,10.5,5.5); await g.blind_guards()
        await g.ev("__G.getC('marc').cd.e=0;__G.doAction(__G.getC('marc'),'misery')"); await g.run(1.5)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='laugh').every(e=>e.type!=='vigile'&&e.type!=='beaugosse')"), 'seulement les employés'
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='laugh').length")>0, 'des employés rient'
        assert not await g.ev("__G.S.enemies.some(e=>e.dance&&e.dance.kind==='laugh'&&/affreux|y passer/.test(e.say||''))"), 'personne ne se lamente'
        await g.run(26)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='laugh').length")==0, 'le fou rire se termine'
        assert not g.errs, g.errs
