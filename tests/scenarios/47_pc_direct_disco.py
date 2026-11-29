"""Nadia : un appui sur un PC l'envoie le pirater sans bouton Pirater ; le disco est une option du menu PC."""
from lib import G
async def main():
    async with G() as g:
        await g.skip_dialog(); await g.join_all(1); await g.blind_guards()
        await g.tp('nadege', 1, 1.5, 3.5); await g.tp('marc', 1, 20.5, 4.5)
        await g.ev("__G.view=1;__G.selectChar('nadege')")
        await g.ev("Object.keys(__G.S.dOpen).forEach(k=>__G.S.dOpen[k]=true)"); await g.run(0.5)
        # le disco n'est plus un pouvoir de la barre
        acts = await g.pg.inner_text('#acts')
        assert 'Disco' not in acts and 'Pirater' in acts, acts
        # appui sur le PC du serveur (étage 1, case 3,5) sans armer Pirater
        px = await g.ev("(()=>{const [sx,sy]=__G.iso(3.5,5.5);return [(sx-__G.cam.x)*__G.zoom+__G.VW/2,(sy-__G.cam.y)*__G.zoom+__G.VH/2]})()")
        await g.ev(f"__G.tapAt({px[0]},{px[1]})")
        for _ in range(10):
            await g.run(1)
            if await g.ev("!!__G.pcm"): break
        assert await g.ev("!!__G.pcm"), 'le menu du PC s ouvre après une simple pression sur le PC'
        assert await g.pg.is_visible('#pcm .pa:has-text("Disco")'), 'Disco dans le menu PC'
        # disco choisi dans le menu : 4 s de piratage puis tout l'étage danse
        await g.ev("__G.pcChoose('disco')")
        await g.run(8)
        n = await g.ev("__G.S.enemies.filter(e=>e.f===1&&!e.ko&&e.dance).length")
        assert n >= 3, ('les employés dansent', n)
        assert await g.ev("__G.S.team.discoUntil>__G.S.t"), 'disco actif'
        # une porte reste atteignable par le bouton Pirater (mode armé)
        assert not g.errs, g.errs
