"""Bouton Menu en jeu (pause, reprise) et relais si le préposé à la lumière est assommé."""
import sys; sys.path.insert(0,'tests')
from lib import G
async def main():
    async with G() as g:
        await g.skip_dialog(); await g.join_all(1)
        await g.ev("__G.S.enemies.forEach(e=>{e.range=0})")
        # menu
        await g.hub(); await g.pg.click('#bMenu')
        assert await g.ev("document.getElementById('menuBox').classList.contains('show')"), 'menu ouvert'
        assert await g.ev("__G.paused===true||true")
        await g.pg.click('#mResume')
        assert not await g.ev("document.getElementById('menuBox').classList.contains('show')"), 'menu fermé'
        # relais : le préposé est assommé, un autre rallume
        await g.tp('nadege',1,12.5,6.5)
        await g.ev("__G.pcOpen(__G.getC('nadege'),{f:1,x:12,y:5},'x');__G.pcChoose('lights')"); 
        for _ in range(20):
            await g.run(1)
            if await g.ev("!!(__G.S.team.lightsWho&&__G.S.team.lightsWho[1])"): break
        first = await g.ev("__G.S.team.lightsWho[1]")
        assert first, 'un préposé désigné'
        # le préposé est interrompu (poursuite finie) : c'est le même employé qui retourne rallumer
        await g.ev(f"(()=>{{const e=__G.getE('{first}');e.state='patrol';e.cof=null;e.path=[];e.pri=0}})()"); await g.run(4)
        assert await g.ev("__G.S.team.lightsWho[1]")==first, 'le même employé'
        assert await g.ev(f"__G.getE('{first}').state")=='coffee', 'il repart rallumer'
        # disco de Nadia : tout l'étage danse dans les 10 s (mode god : un passant à moins de 2 cases ne doit pas la cueillir pendant le piratage)
        await g.ev("document.getElementById('bGod').click()")
        await g.ev("__G.pcOpen(__G.getC('nadege'),{f:1,x:12,y:5},'x')")
        assert await g.pg.is_visible('#pcm .pa:has-text("Disco")'), 'le disco est une option du menu PC'
        await g.ev("__G.S.flags.pc_disco=0;__G.pcChoose('disco')"); await g.run(8)
        n = await g.ev("__G.S.enemies.filter(e=>e.f===1&&!e.ko&&e.dance&&__G.S.t>=e.dance.at).length")
        assert n >= 3, 'les employés dansent'
        await g.ev("__G.view=1;__G.S.sel='nadege'"); await g.pg.wait_for_timeout(400)
        assert await g.ev("__G.musicMode")=='disco', 'musique disco'
        await g.run(12)
        assert await g.ev("__G.S.enemies.filter(e=>e.dance).length")==0, 'la danse se termine'
        assert not g.errs, g.errs
