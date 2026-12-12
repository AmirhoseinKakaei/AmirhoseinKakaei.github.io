import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(p,'utf8');
const html=read('index.html');
const curriculumContext={window:{}};
vm.runInNewContext(read('curriculum.js'),curriculumContext);
vm.runInNewContext(read('deep-lessons-extra.js'),curriculumContext);
const quizContext={window:{}};
vm.runInNewContext(read('question-bank.js'),quizContext);
const extraContext={window:{}};
vm.runInNewContext(read('question-bank-extra.js'),extraContext);
vm.runInNewContext(read('question-explanations-extra.js'),{window:{ACADEMY_QUIZZES:quizContext.window.ACADEMY_QUIZZES,ACADEMY_QUIZZES_EXTRA:extraContext.window.ACADEMY_QUIZZES_EXTRA}});
const writtenContext={window:{}};
vm.runInNewContext(read('written-exercises.js'),writtenContext);
const written=writtenContext.window.ACADEMY_WRITTEN;
const writtenExtraContext={window:{}};
vm.runInNewContext(read('written-exercises-extra.js'),writtenExtraContext);
for(const [k,v] of Object.entries(writtenExtraContext.window.ACADEMY_WRITTEN_EXTRA))written[k].push(...v);
const beginnerContext={window:{}};
vm.runInNewContext(read('beginner-lessons.js'),beginnerContext);
vm.runInNewContext(read('beginner-lessons-extra.js'),beginnerContext);
const beginner=beginnerContext.window.ACADEMY_BEGINNER;
const lessons=curriculumContext.window.ACADEMY_CURRICULUM;


const quizzes=quizContext.window.ACADEMY_QUIZZES;
for(const [k,v] of Object.entries(extraContext.window.ACADEMY_QUIZZES_EXTRA))quizzes[k].push(...v);
const lessonKeys=Object.keys(lessons).sort();
for(const key of lessonKeys)assert.ok(lessons[key].sections.length>=9,key+' does not include the expanded deep lesson layer');

assert.equal(lessonKeys.length,12,'Expected 12 curriculum chapters');
assert.deepEqual(Object.keys(quizzes).sort(),lessonKeys,'Every chapter must have a matching quiz bank');
assert.deepEqual(Object.keys(beginner).sort(),lessonKeys,'Every chapter must have a beginner-first lesson');
assert.deepEqual(Object.keys(written).sort(),lessonKeys,'Every chapter must have written exercises');
for(const key of lessonKeys){
  assert.ok(beginner[key].steps.length>=7,key+' needs at least seven beginner teaching steps');
  for(const [index,step] of beginner[key].steps.entries())assert.ok(step.title&&step.story&&step.action&&step.why&&step.result&&step.check&&step.answer,key+' beginner step '+index+' is incomplete');
  assert.ok(lessons[key].sections.length>=9, key+' needs at least nine detailed teaching sections');
  assert.ok(lessons[key].sections.slice(-4).every(s=>s[1].length>=180),key+' expanded worked-example section is too short');
  assert.ok(lessons[key].example && lessons[key].trap && lessons[key].complexity,key+' is missing an example, exam trap or complexity note');
  assert.ok(quizzes[key].length>=25,key+' needs at least twenty-five quiz questions');
  assert.ok(written[key].length>=25,key+' needs at least twenty-five worked written exercises');
  for(const [i,x] of written[key].entries())assert.ok(x[0]&&x[1]&&x[1].length>40,key+' written exercise '+i+' needs a worked solution');
  for(const q of quizzes[key]) { assert.equal(q[1].length,4,key+' has a malformed multiple-choice question'); assert.ok(Number.isInteger(q[2]) && q[2]>=0 && q[2]<4,key+' has an invalid answer index'); }
  assert.ok(lessons[key].sections.every(s=>s.length===2),key+' has a malformed lesson section');
}

const normalizeQuestion=s=>String(s).toLowerCase().replace(/\s/g,'').replace(/[؟?!،,.;:]/g,'');
const quizQuestionTexts=lessonKeys.flatMap(k=>quizzes[k].map(q=>normalizeQuestion(q[0])));
assert.equal(new Set(quizQuestionTexts).size,quizQuestionTexts.length,'Question bank contains duplicate question texts');
const writtenQuestionTexts=lessonKeys.flatMap(k=>written[k].map(q=>normalizeQuestion(q[0])));
assert.equal(new Set(writtenQuestionTexts).size,writtenQuestionTexts.length,'Written exercise bank contains duplicate prompts');

const lessonButtons=[...html.matchAll(/data-lesson="([^"]+)"/g)].map(x=>x[1]);
for(const key of lessonButtons)assert.ok(lessons[key],'Missing lesson content for '+key);
for(const file of ['ultimate.js','app.js','curriculum.js','deep-lessons-extra.js','beginner-lessons.js','beginner-lessons-extra.js','question-bank.js','question-bank-extra.js','question-explanations-extra.js','written-exercises.js','written-exercises-extra.js','academy.js','cloud-sync.js']){
  assert.ok(html.includes('src="'+file+'"'),'HTML does not load '+file);
  assert.ok(fs.existsSync(file),'Missing script '+file);
  assert.doesNotThrow(()=>new Function(read(file)),file+' syntax error');
}
assert.ok(html.includes('src="deep-lessons-extra.js"'),'HTML does not load deep lesson expansion');
assert.ok(html.includes('src="beginner-lessons.js"'),'HTML does not load beginner lessons');
assert.ok(read('academy.js').includes('function beginnerVisual'),'Educational diagrams are missing');
assert.ok(read('academy.js').includes('<div class="beginner-visual">\'+beginnerVisual(key)+\'</div>'),'Beginner diagrams are not rendered in the lesson');
assert.ok(read('academy.js').includes('function paintWritten'),'Written solution renderer is missing');
assert.ok(read('academy.js').includes('saveBeginnerNote'),'Chapter note-taking control is missing');
assert.ok(read('academy.js').includes('lessonFontUp'),'Lesson font scaling controls are missing');
assert.ok(read('academy.js').includes('کوچک‌تر')&&read('academy.js').includes('بزرگ‌تر'),'Persian text scaling labels are missing');
assert.ok(read('app.js').includes('میان‌وند:'),'BST traversal labels should be Persian');
assert.ok(html.includes('id="bstDelete"'),'BST delete control missing');
assert.ok(read('academy.js').includes('id="tool-paths"'),'Matrix path-counting lab missing');
assert.ok(read('academy.js').includes('function matPow'),'Matrix exponentiation function missing');
assert.ok(read('academy.js').includes('صف شروع:'),'BFS trace is missing');
assert.ok(read('academy.js').includes('مراحل بالا رفتن عدد در Heap'),'Heap insertion trace is missing');
assert.ok(read('academy.js').includes('a=out.reverse()'),'Heap Sort must return ascending order');
assert.ok(read('academy.js').includes('const costTable='),'Matrix-chain cost table is missing');
assert.ok(read('academy.js').includes('مشاهدهٔ مراحل تغییر آرایه'),'Sorting step trace is missing');
assert.ok(read('app.js').includes("$('#bstDelete')"),'BST delete handler missing');
assert.ok(read('app.js').includes('function deleteBST'),'BST deletion algorithm is missing');

assert.ok(html.includes('id="mockExamStart"')&&html.includes('id="mockExamCount"'),'Comprehensive exam controls are missing');
assert.ok(read('academy.js').includes('function startMockExam')&&read('academy.js').includes('function finishMockExam'),'Comprehensive timed exam logic is missing');
assert.ok(read('styles.css').includes('.mock-exam-options'),'Comprehensive exam styling is missing');

for(const key of lessonKeys)for(const q of quizzes[key]){assert.ok(q[3]&&q[3].length>=28,key+' has a question without a detailed explanation');assert.equal(new Set(q[1]).size,4,key+' has duplicate answer options');}
const staticIds=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(staticIds).size,staticIds.length,'HTML contains duplicate element IDs');
assert.ok(html.includes('user-scalable=yes')&&html.includes('maximum-scale=5'),'Mobile pinch zoom must remain enabled');
assert.ok(!/(?:src|href)="https?:\/\//.test(html),'The site must not require external scripts, styles or images');
assert.equal((html.match(/<section\b/g)||[]).length,(html.match(/<\/section>/g)||[]).length,'HTML section tags must be balanced');

assert.ok(!html.includes('manifest.json')&&!html.includes('beforeinstallprompt')&&!/serviceWorker\.register\s*\(/.test(html),'No PWA manifest or new Service Worker registration should exist');
assert.ok(html.includes('getRegistrations()')&&html.includes('registration.unregister()'),'Legacy Service Worker cleanup is missing');
assert.ok(html.includes('src="ultimate.js"'),'Ultimate feature layer is not loaded');
assert.ok(read('ultimate.js').includes('window.ACADEMY_CURRICULUM')&&read('ultimate.js').includes('window.ACADEMY_BEGINNER')&&read('ultimate.js').includes('window.ACADEMY_QUIZZES'),'Global search must index lesson sections, beginner steps and quiz questions');
assert.ok(read('ultimate.js').includes('replace(/[\\u200c\\u200f]/g')&&read('ultimate.js').includes('searchIndex=-1'),'Persian search normalization or reset is missing');
assert.ok(read('ultimate.js').includes('id="teamMatchCreate"')&&read('ultimate.js').includes('/team-matches/join'),'Timed team-vs-team competition is missing');
assert.ok(html.includes('id="makeRecoveryCode"')&&read('cloud-sync.js').includes('/auth/recover'),'One-time account recovery is missing');
assert.ok(html.includes('cloud-sync.js')&&read('cloud-sync.js').includes('/sync'),'Cloud sync integration is missing');
assert.ok(read('cloud-sync.js').includes('const invalid=/\\b(401|403)\\b|نشست معتبر نیست'),'Offline startup must preserve a saved session instead of clearing it on any network error');
console.log('PASS: '+lessonKeys.length+' chapters; '+lessonKeys.reduce((n,k)=>n+quizzes[k].length,0)+' MCQs; '+lessonKeys.reduce((n,k)=>n+written[k].length,0)+' worked written exercises; lessons, scripts, BST control and cloud sync integration verified.');
