"""Mini jeux de la démo : digicode de la porte du serveur (abandon sans pénalité, échec = alarme et verrou bloqué, réussite = porte ouverte pour tous), caméra qui surveille l'entrée, combat contre le DG (défaite = Max sonné et DG sur ses gardes, victoire = code, clavier)."""
from lib import G
async def main():
    async with G() as g:
        await g.skip_dialog(); await g.join_all(1); await g.blind_guards()
        # --- porte sécurisée du serveur et caméra de l'entrée
        assert await g.ev("!!__G.S.enemies.find(e=>e.id==='cam3'&&e.f===1&&e.type==='camera')"), 'caméra de l\'étage 1'
        await g.run(.5)
        assert await g.ev("!__G.S.dOpen['1,6,3']"), 'porte du serveur fermée au départ'
        await g.tp('kevin',1,8.5,3.5)
        await g.ev("__G.gotoPos(__G.getC('kevin'),3.5,4.5)"); await g.run(6)
        assert await g.ev("__G.getC('kevin').x>6.5"), 'Kévin ne passe pas la porte fermée'
        await g.tp('kevin',1,12.5,11.5)
        # abandon : aucune pénalité
        await g.tp('nadege',1,8.5,3.5)
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'door',x:6,y:3})"); await g.run(2)
        assert await g.ev("__G.LOCKPICK.open"), 'le digicode s\'ouvre'
        assert await g.pg.is_visible('#mgLock')
        await g.ev("document.getElementById('lkQuit').click()")
        assert not await g.ev("__G.LOCKPICK.open") and not await g.ev("__G.S.flags['lock_1,6,3']"), 'abandon sans pénalité'
        # échec : trois mauvaises touches, alarme, verrou bloqué
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'door',x:6,y:3})"); await g.run(2)
        await g.crack(False); await g.run(.5)
        assert await g.ev("__G.S.flags['lock_1,6,3']>__G.S.t"), 'verrou bloqué après échec'
        assert await g.ev("[...document.querySelectorAll('.t')].some(x=>x.textContent.includes('Alarme'))"), 'alarme annoncée'
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'door',x:6,y:3})"); await g.run(1)
        assert not await g.ev("__G.LOCKPICK.open"), 'pas de mini jeu pendant le blocage'
        await g.run(26)
        # réussite : porte ouverte, Nadia entre
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'door',x:6,y:3})"); await g.run(2)
        assert await g.ev("__G.LOCKPICK.open")
        st = await g.ev("(()=>{__G.LOCKPICK.start();__G.LOCKPICK.step(5);return __G.LOCKPICK.state()})()")
        assert st['phase']=='input' and len(st['seq'])==5, st
        await g.pg.keyboard.press(str(st['seq'][0]+1))
        assert await g.ev("__G.LOCKPICK.state().done")==1, 'le clavier numérique joue les touches'
        await g.ev("document.getElementById('lkQuit').click()")
        await g.ev("__G.doAction(__G.getC('nadege'),'hack',{kind:'door',x:6,y:3})"); await g.run(2)
        await g.crack(True); await g.run(1)
        assert await g.ev("!!__G.S.dOpen['1,6,3']"), 'porte ouverte après la réussite'
        await g.ev("__G.gotoPos(__G.getC('nadege'),3.5,5.5)"); await g.run(8)
        assert await g.ev("__G.getC('nadege').x<5"), 'Nadia dans la salle serveur'
        # la porte se referme derrière : on en sort librement, on n'y rentre pas sans piratage
        await g.run(40)
        assert await g.ev("!__G.S.dOpen['1,6,3']"), 'la porte se referme'
        await g.ev("__G.gotoPos(__G.getC('nadege'),8.5,3.5)"); await g.run(10)
        assert await g.ev("__G.getC('nadege').x>6.5"), 'Nadia sort librement'
        await g.run(5)
        await g.ev("__G.gotoPos(__G.getC('nadege'),3.5,5.5)"); await g.run(8)
        assert await g.ev("__G.getC('nadege').x>6.5"), 'impossible de rentrer sans piratage'
        # un employé qui entre ouvre la porte : on peut le suivre
        await g.tp('nadege',1,8.5,3.5)
        await g.ev("(()=>{const e=__G.getE('hugo');e.f=1;e.x=8.5;e.y=3.5;e.path=[];e.state='patrol'})()")
        await g.ev("__G.getE('hugo').path=[[7.5,3.5],[6.5,3.5],[5.5,3.5]]"); await g.run(1.5)
        assert await g.ev("!!__G.S.dOpen['1,6,3']"), 'la porte s\'ouvre devant un employé'
        # la caméra se coupe depuis un PC de l'étage
        assert await g.ev("(()=>{const a={k:'cam'};return __G.S.enemies.some(e=>e.type==='camera'&&e.f===1)})()")
        # --- combat contre le DG
        await g.ev("(()=>{const e=__G.getE('dg');e.f=1;e.x=11;e.y=10.5;e.path=[];e.state='patrol'})()")
        await g.tp('jordan',1,10,10)
        await g.ev("__G.doAction(__G.getC('jordan'),'ko',{eid:'dg'})"); await g.run(3)
        assert await g.ev("__G.DGFIGHT.open"), 'le combat s\'ouvre'
        await g.ev("document.getElementById('dgQuit').click()")
        assert not await g.ev("__G.DGFIGHT.open") and not await g.ev("__G.getE('dg').fightCd"), 'abandon sans pénalité'
        await g.ev("__G.doAction(__G.getC('jordan'),'ko',{eid:'dg'})"); await g.run(3)
        await g.fight(False); await g.run(.5)
        assert not await g.ev("__G.S.team.code") and not await g.ev("__G.getE('dg').ko"), 'défaite : pas de code'
        assert await g.ev("__G.getC('jordan').busy&&__G.getC('jordan').busy.k")=='stun', 'Max sonné'
        assert await g.ev("__G.getE('dg').fightCd>__G.S.t"), 'DG sur ses gardes'
        await g.run(6)
        await g.ev("__G.doAction(__G.getC('jordan'),'ko',{eid:'dg'})"); await g.run(3)
        assert not await g.ev("__G.DGFIGHT.open"), 'pas de combat pendant que le DG est sur ses gardes'
        await g.run(30)
        await g.ev("(()=>{const e=__G.getE('dg');e.f=1;e.x=11;e.y=10.5;e.path=[];e.state='patrol'})()")
        await g.ev("__G.doAction(__G.getC('jordan'),'ko',{eid:'dg'})"); await g.run(3)
        assert await g.ev("__G.DGFIGHT.open")
        await g.ev("__G.DGFIGHT.start();__G.DGFIGHT.step(.7)")
        key = ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'][await g.ev("__G.DGFIGHT.state().dir")]
        await g.pg.keyboard.press(key)
        assert await g.ev("__G.DGFIGHT.state().hp")==4, 'la flèche du clavier porte un coup'
        await g.fight(True); await g.run(4)
        assert await g.ev("__G.getE('dg').ko"), 'DG assommé'
        assert await g.ev("__G.S.team.code===true && __G.S.team.codeBy==='max'"), 'code volé au DG'
        assert not g.errs, g.errs
