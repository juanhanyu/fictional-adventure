'use strict';

const assert = require('node:assert/strict');
const { dom, win } = require('./harness.js');

const root = win.document.getElementById('portraits');
const evaluate = source=>win.eval(source);
const settle = ()=>new Promise(resolve=>setImmediate(resolve));
const visible = ()=>Array.from(root.querySelectorAll('.p-slot[data-char]:not(.hidden,.ps-leave)'))
  .sort((a,b)=>parseFloat(anchor(a)) - parseFloat(anchor(b)));
const anchor = el=>el.style.getPropertyValue('--stage-anchor');
const layout = ()=>visible().map(el=>[el.dataset.char, anchor(el)]);

async function cue(line){
  win.__testStageLine = line;
  evaluate('commitStage(reduceStage(stageState, normalizeStageLine(__testStageLine, stageState)))');
  await settle();
}
function talk(id, stage={}, cam){
  return { kind:'talk', speakerId:id, stage, cam, text:'台词' };
}

async function test(){
  win.__resetS();
  evaluate("Object.assign(S, {ageY:12, phase:'academy', flags:{named:1}})");
  evaluate("commitStage(createStageState({sceneInstance:'test', povId:null}), true)");

  await cue(talk('aino', {enter:[{id:'aino', pos:'right'}]}));
  assert.deepEqual(layout(), [['aino','50%']]);
  const aino = visible()[0];
  assert.equal(aino.id, 'p-right');

  await cue(talk('sylvia', {enter:[{id:'sylvia', pos:'center'}]}));
  assert.deepEqual(layout(), [['sylvia','30%'],['aino','70%']]);
  assert.equal(visible()[1], aino);
  assert.ok(aino.classList.contains('stage-listener'));

  await cue(talk('aino', {hide:'sylvia'}));
  assert.deepEqual(layout(), [['aino','50%']]);
  assert.equal(visible()[0], aino);
  assert.equal(root.querySelector('[data-char="sylvia"]'), null);

  await cue(talk('sylvia', {enter:[{id:'sylvia', pos:'center'}]}));
  await cue(talk('beatrice', {enter:[{id:'beatrice', pos:'left'}]}));
  assert.deepEqual(layout(), [['beatrice','26%'],['sylvia','50%'],['aino','74%']]);

  await cue(talk('sylvia', {exit:['beatrice']}));
  assert.deepEqual(layout(), [['sylvia','30%'],['aino','70%']]);
  assert.equal(visible()[1], aino);
  await cue(talk('aino', {}, 'bust'));
  assert.equal(root.dataset.camera, 'bust');
  assert.equal(root.querySelector('.stage-camera-target'), aino);

  await cue(talk('aino', {exit:['sylvia']}, 'full'));
  assert.deepEqual(layout(), [['aino','50%']]);

  await cue(talk('aino', {enter:[{id:'sylvia', seat:'center'}, {id:'beatrice', seat:'left'}]}));
  const trio = visible();
  await cue(talk('noelle', {show:{id:'noelle'}}));
  const quartet = [...trio, root.querySelector('#p-fourth')];
  const four = [['beatrice','17%'],['sylvia','39%'],['aino','61%'],['noelle','83%']];
  assert.deepEqual(layout(), four);
  assert.deepEqual(visible(), quartet);
  assert.equal(root.dataset.count, '4');
  assert.equal(evaluate('validStageSnapshot(stageState)'), true);

  for(const [i, [id]] of four.entries()){
    for(const camera of ['bust', 'closeup']){
      await cue(talk(id, {}, camera));
      assert.equal(root.dataset.camera, camera);
      assert.equal(root.querySelector('.stage-camera-target'), quartet[i]);
      assert.deepEqual(layout(), four);
    }
  }
  await cue(talk('noelle', {}, 'full'));
  assert.equal(root.querySelector('.stage-camera-target'), null);
  assert.deepEqual(visible(), quartet);

  await cue(talk('aino', {exit:'sylvia'}));
  assert.deepEqual(layout(), [['beatrice','26%'],['aino','50%'],['noelle','74%']]);
  assert.deepEqual(visible(), [quartet[0], quartet[2], quartet[3]]);
  await cue(talk('aino', {exit:'beatrice'}));
  assert.deepEqual(layout(), [['aino','30%'],['noelle','70%']]);
  await cue(talk('noelle', {exit:'aino'}));
  assert.deepEqual(layout(), [['noelle','50%']]);
  assert.equal(visible()[0], quartet[3]);

  await cue({ text:'Four actors', portraits:[
    ['beatrice','left','normal',false], ['sylvia','center'],
    ['aino','right'], ['noelle','fourth']
  ] });
  assert.deepEqual(layout(), four);
  await cue(talk('aino', { exit:['beatrice','sylvia'] }));
  assert.deepEqual(layout(), [['aino','30%'],['noelle','70%']]);
  await cue({ text:'Re-entry', enter:[{id:'sylvia'}, {id:'beatrice'}] });
  assert.deepEqual(layout(), four);
  await cue(talk('noelle', { exit:['beatrice','sylvia','aino'] }));
  assert.deepEqual(layout(), [['noelle','50%']]);

  evaluate("commitStage(createStageState({sceneInstance:'pov'}), true)");
  for(const id of ['alice','beatrice','aino','noelle']) await cue({ text:'Entrance', show:id });
  assert.deepEqual(layout(), [['noelle','17%'],['beatrice','39%'],['alice','61%'],['aino','83%']]);
  await cue(talk('alice', { exit:'beatrice' }));
  await cue(talk('sylvia', { enter:['sylvia'] }));
  assert.deepEqual(layout(), [['noelle','17%'],['sylvia','39%'],['alice','61%'],['aino','83%']]);
  await cue({ portraits:[] });
  await cue({ text:'Return to the stage', portraits:[['beatrice','right'], ['alice','right']] });
  assert.deepEqual(layout(), [['beatrice','30%'],['alice','70%']]);
  assert.equal(visible()[1].id, 'p-right');

  evaluate("Object.assign(S, {ageY:0, flags:{}, alias:null})");
  await cue(talk('aino', {cut:true, enter:[{id:'sylvia', seat:'left'},{id:'aino', seat:'right'}]}));
  assert.deepEqual(layout(), [['aino','50%']]);
  assert.equal(root.dataset.count, '1');

  evaluate("clearPortraits(); $('portraits').dataset.stageSurface = stageSurface = 'roam'");
  evaluate("renderRoamPortraits(['aino','beatrice','alice'], ()=>{})");
  assert.deepEqual(layout(), [['aino','26%'],['beatrice','50%'],['alice','74%']]);
  const alice = visible()[2];
  evaluate("renderRoamPortraits(['aino','beatrice','alice','noelle'], ()=>{})");
  const roamFour = [['aino','17%'],['beatrice','39%'],['alice','61%'],['noelle','83%']];
  assert.deepEqual(layout(), roamFour);
  assert.equal(visible()[2], alice);
  evaluate("renderRoamPortraits(['alice','aino'], ()=>{})");
  assert.deepEqual(layout(), [['aino','30%'],['alice','70%']]);
  evaluate("renderRoamPortraits(['alice'], ()=>{})");
  assert.deepEqual(layout(), [['alice','50%']]);
  assert.equal(visible()[0].id, 'p-center');

  evaluate("clearPortraits(); renderRoamPortraits(['aino','beatrice','alice','noelle'], ()=>{})");
  evaluate("playLines([{ text:'Four NPCs in conversation' }], null, { roamDialog:true })");
  await settle();
  assert.equal(root.dataset.stageSurface, 'vn');
  assert.deepEqual(layout(), roamFour);

  evaluate(`clearPortraits(); Object.assign(S, {
    ageY:6, year:7, month:4, season:1, phase:'childhood', loc:'dining', bg:LOCS.dining.bg,
    st:8, mst:8, flags:{named:1},
    seasonChars:{1:{sophia:'parlor', alice:'garden', beatrice:'dining', claude:'dining'}}
  }); enterFreeRoam({deferGreeting:true})`);
  const pair = [['beatrice','30%'], ['claude','70%']];
  assert.deepEqual(layout(), pair);
  const slots = visible();
  assert.deepEqual(slots.map(el=>el.id), ['p-left','p-right']);
  const images = slots.map(el=>el.querySelector('img'));
  const urls = images.map(img=>img.getAttribute('src'));
  assert.ok(urls.every(Boolean));
  images.forEach(img=>Object.defineProperties(img, {
    complete:{ value:true, configurable:true }, naturalWidth:{ value:500, configurable:true }
  }));
  const portraitChanges = new win.MutationObserver(()=>{});
  portraitChanges.observe(root, {
    subtree:true, attributes:true, attributeOldValue:true,
    attributeFilter:['class', 'data-char', 'src', 'style']
  });

  function assertPairStillOnStage(){
    assert.deepEqual(layout(), pair);
    assert.deepEqual(visible(), slots);
    assert.deepEqual(images.map(img=>img.getAttribute('src')), urls);
    for(const change of portraitChanges.takeRecords()){
      const el = change.target;
      if(slots.includes(el) && change.attributeName === 'class'){
        assert.ok(!change.oldValue?.split(/\s+/).includes('hidden'));
      }
      if(slots.includes(el) && change.attributeName === 'style'){
        const expected = pair[slots.indexOf(el)][1];
        assert.ok(change.oldValue?.includes('--stage-anchor: ' + expected));
      }
      if(images.includes(el) && change.attributeName === 'style'){
        assert.ok(!change.oldValue?.includes('visibility: hidden'));
      }
    }
  }

  win.__setTypingDrain();
  for(const start of ["$('p-left').click()", 'doRest()']){
    evaluate(start);
    assert.equal(root.dataset.stageSurface, 'vn', start);
    assertPairStillOnStage();
    for(let i=0; i<8 && !evaluate('S.freeRoam'); i++){
      evaluate("__drain.shift()?.()");
      assertPairStillOnStage();
    }
    assert.equal(evaluate('S.freeRoam'), true);
    assert.equal(root.dataset.stageSurface, 'roam');
    assertPairStillOnStage();
  }
  portraitChanges.disconnect();
  win.__restoreTyping();
  images.forEach(img=>{ delete img.complete; delete img.naturalWidth; });
  evaluate("clearPortraits(); commitStage(createStageState({sceneInstance:'decode-order', povId:null}), true)");
  const decode = urls.map(url=>{
    let finish;
    const promise = new Promise(resolve=>{ finish = resolve; });
    win.__testDecode = { url, promise };
    evaluate('stageImages.set(__testDecode.url, __testDecode.promise)');
    return finish;
  });
  evaluate("commitStage(reduceStage(stageState, { enter:[{id:'beatrice', seat:'left'}, {id:'claude', seat:'right'}] }), true)");
  assert.deepEqual(visible(), []);
  assert.equal(root.dataset.count, '2');
  assert.deepEqual(slots.map(anchor), ['30%','70%']);
  decode[0](true);
  await settle();
  assert.deepEqual(layout(), [['beatrice','30%']]);
  decode[1](true);
  await settle();
  assert.deepEqual(layout(), pair);
}

test().then(
  ()=>console.log('舞台回归通过（入退场、相对顺序、锁定立绘、镜头及探索）'),
  error=>{ console.error(error); process.exitCode = 1; }
).finally(()=>dom.window.close());
