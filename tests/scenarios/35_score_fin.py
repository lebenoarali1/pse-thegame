"""Score de fin : calcul (temps, discrétion, équipe), note, classement local des 5 meilleurs."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.ev("localStorage.removeItem('plansocial.scores')")
        await g.ev("__G.win()")
        t = await g.ev("document.getElementById('eSc').textContent")
        assert 'Score' in t and 'Classement local : 1e' in t, t
        sc = await g.ev("JSON.parse(localStorage.getItem('plansocial.scores'))")
        assert len(sc) == 1 and 0 < sc[0]['total'] <= 1000 and sc[0]['grade'] in 'SABCD', sc
        assert not g.errs, g.errs
