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
  assert.ok(beginner[key].steps.length>=8,key+' needs at least eight beginner teaching steps');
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
for(const file of ['app.js','curriculum.js','deep-lessons-extra.js','beginner-lessons.js','beginner-lessons-extra.js','question-bank.js','question-bank-extra.js','question-explanations-extra.js','written-exercises.js','written-exercises-extra.js','academy.js']){
  assert.ok(html.includes('src="'+file+'"'),'HTML does not load '+file);
  assert.ok(fs.existsSync(file),'Missing script '+file);
  assert.doesNotThrow(()=>new Function(read(file)),file+' syntax error');
}
assert.doesNotThrow(()=>new Function(read('sw.js')),'Service worker syntax error');
const sw=read('sw.js');
for(const file of ['index.html','styles.css','app.js','curriculum.js','deep-lessons-extra.js','beginner-lessons.js','beginner-lessons-extra.js','question-bank.js','question-bank-extra.js','question-explanations-extra.js','written-exercises.js','written-exercises-extra.js','academy.js','manifest.json','assets/icon.svg','assets/icon-192.png','assets/icon-512.png']) {
  assert.ok(sw.includes("'./"+file+"'"),'Offline cache missing '+file);
  assert.ok(fs.existsSync(file),'Missing offline asset '+file);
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

assert.ok(html.includes('id="installAppBtn"')&&html.includes('id="installStatus"'),'PWA installation guide controls are missing');
assert.ok(read('app.js').includes('beforeinstallprompt')&&read('app.js').includes("appinstalled"),'PWA install prompt handling is missing');
assert.ok(read('styles.css').includes('.install-guide'),'PWA installation guide styling is missing');
assert.ok(html.includes('id="mockExamStart"')&&html.includes('id="mockExamCount"'),'Comprehensive exam controls are missing');
assert.ok(read('academy.js').includes('function startMockExam')&&read('academy.js').includes('function finishMockExam'),'Comprehensive timed exam logic is missing');
assert.ok(read('styles.css').includes('.mock-exam-options'),'Comprehensive exam styling is missing');

for(const key of lessonKeys)for(const q of quizzes[key]){assert.ok(q[3]&&q[3].length>=28,key+' has a question without a detailed explanation');assert.equal(new Set(q[1]).size,4,key+' has duplicate answer options');}
const staticIds=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(staticIds).size,staticIds.length,'HTML contains duplicate element IDs');
const manifest=JSON.parse(read('manifest.json'));
assert.equal(manifest.lang,'fa','PWA language must be Persian');
assert.equal(manifest.dir,'rtl','PWA direction must be right-to-left');
assert.equal(manifest.display,'standalone','PWA must support standalone display');
assert.ok(manifest.icons.some(i=>i.sizes==='192x192'&&i.type==='image/png'),'PWA 192px PNG icon is missing');
assert.ok(manifest.icons.some(i=>i.sizes==='512x512'&&i.type==='image/png'),'PWA 512px PNG icon is missing');
assert.ok(html.includes('user-scalable=yes')&&html.includes('maximum-scale=5'),'Mobile pinch zoom must remain enabled');
assert.ok(!/(?:src|href)="https?:\/\//.test(html),'The site must not require external scripts, styles or images');
assert.equal((html.match(/<section\b/g)||[]).length,(html.match(/<\/section>/g)||[]).length,'HTML section tags must be balanced');

console.log('PASS: '+lessonKeys.length+' chapters; '+lessonKeys.reduce((n,k)=>n+quizzes[k].length,0)+' MCQs; '+lessonKeys.reduce((n,k)=>n+written[k].length,0)+' worked written exercises; lessons, scripts, BST control and offline cache verified.');
