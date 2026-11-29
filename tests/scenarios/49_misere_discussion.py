"""Message misérable : les employés éclatent de rire et en discutent (plusieurs voix, répliques enchaînées, prénoms cités) ; le DG s'agace sans rire."""
import sys; sys.path.insert(0,'tests')
from lib import G
SAY = "(()=>{const o={};__G.S.enemies.forEach(e=>{if(e.sayT>0&&e.say)o[e.id]=e.say});return o})()"
async def main():
    async with G() as g:
        await g.skip_dialog(); await g.join_all(1); await g.blind_guards()
        await g.tp('marc', 1, 10.5, 5.5)
        await g.ev("__G.S.enemies.forEach(e=>{e.state==='chase'&&(e.state='patrol')})")
        await g.ev("__G.getC('marc').cd.e=0;__G.doAction(__G.getC('marc'),'misery')"); 
        assert await g.pg.is_visible('#toast .t:has-text("Objet")'), 'l objet du mail est affiché'
        seen = {}
        for _ in range(26):
            await g.run(1)
            for k, v in (await g.ev(SAY)).items(): seen.setdefault(k, set()).add(v)
        lines = set().union(*seen.values())
        assert len(lines) >= 6, ('assez de répliques', lines)
        assert len([k for k in seen if len(seen[k]) >= 1]) >= 3, ('au moins trois voix', list(seen))
        assert not any('{' in l for l in lines), 'prénoms remplacés'
        assert any('chat' in l for l in lines) and any('18h' in l for l in lines), 'le message et le plan social sont évoqués'
        assert not any(('affreux' in l or 'y passer' in l) for l in lines), 'personne ne se lamente'
        # étage 2 : discussion entre Brigitte et Mme Lambert, le DG s'agace sans rire
        await g.ev("__G.S.enemies.forEach(e=>{e.dance=null;e.sayT=0})")
        await g.tp('marc', 2, 14.5, 10.5)
        await g.ev("__G.S.enemies.filter(e=>e.f===2).forEach(e=>{e.state='patrol';e.ko=false;e.koT=0})")
        await g.ev("__G.getC('marc').cd.e=0;__G.doAction(__G.getC('marc'),'misery')")
        dgseen = set(); laugh = set()
        for _ in range(20):
            await g.run(1)
            s = await g.ev(SAY)
            if 'dg' in s: dgseen.add(s['dg'])
            laugh |= set(await g.ev("__G.S.enemies.filter(e=>e.dance&&e.dance.kind==='laugh'&&__G.S.t>=e.dance.at).map(e=>e.id)"))
        assert dgseen, 'le DG réagit'
        assert 'dg' not in laugh, 'le DG ne rit pas'
        assert 'drh' in laugh or 'brigitte' in laugh, 'les employées de l étage 2 rient'
        assert not g.errs, g.errs
