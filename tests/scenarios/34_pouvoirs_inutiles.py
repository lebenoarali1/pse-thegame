"""Pouvoirs inutiles : photo de groupe de Kévin (3 s) et message misérable de Djibril (8 s, employés seulement)."""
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
        await g.ev("__G.getC('marc').cd.e=0;__G.doAction(__G.getC('marc'),'misery')"); await g.run(1.5)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='sulk').every(e=>e.type!=='vigile'&&e.type!=='beaugosse')"), 'seulement les employés'
        await g.run(9)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='sulk').length")==0, 'fin après 8 s'
        assert not g.errs, g.errs
