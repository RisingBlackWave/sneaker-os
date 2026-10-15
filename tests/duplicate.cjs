const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const source = html.match(/<script[^>]*data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
const context = vm.createContext({
  DCLogic: class {
    setState(patch, callback) {
      Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
      if (callback) callback();
    }
  },
  document: { getElementById: () => null },
  window: { alert: message => { throw new Error(message); } },
});
const Component = vm.runInContext(source + '\nComponent', context);
async function run() {
  const app = new Component();
  app.axisKeys = ['grip'];
  const original = { id: 7, position: 3, name: 'Kobe VI Red', size: 'US 10', price: 150, grip: 8, indoor: true, indoorHrs: 12, games: 4, purchaseDate: '01/01/2026', pointsLog: '20', footMarks: { entries: [{ id: 'old', strokes: [1] }] } };
  app.state.data = [original];
  const snapshot = JSON.stringify(original);
  app.openEdit(7);
  app.setForm('notes', 'Draft detail');
  const draft = app.state.form;
  app.duplicateShoe();
  assert.equal(app.state.editingId, null);
  assert.equal(app.state.form.name, 'Kobe VI Red (copy)');
  assert.equal(app.state.form.notes, 'Draft detail');
  assert.equal(app.state.form.size, 'US 10');
  assert.equal(app.state.form.grip, '8');
  assert.equal(app.state.form.price, '150');
  for (const key of ['purchaseDate', 'gym', 'indoorHrs', 'outdoorHrs', 'games', 'pointsLog']) assert.equal(app.state.form[key], '');
  assert.equal(app.state.form.footMarks, null);
  assert.notEqual(app.state.form, draft);
  assert.equal(draft.indoorHrs, '12');
  assert.equal(JSON.stringify(original), snapshot);
  const copy = app.state.form;
  app.duplicateShoe();
  assert.equal(app.state.form, copy, 'Cannot duplicate a new unsaved draft');
  app.cancelForm();
  assert.equal(JSON.stringify(original), snapshot, 'Cancel leaves original unchanged');
  app.openEdit(7);
  app.state.saving = true;
  app.duplicateShoe();
  assert.equal(app.state.editingId, 7, 'Blocked while save is running');
  app.state.saving = false;
  app.duplicateShoe();
  app.setForm('name', 'Kobe VI Blue');
  let inserted;
  app.sb = { from: () => ({
    insert: row => { inserted = row; return { select: async () => ({ error: null }) }; },
    update: () => { throw new Error('Duplicate must insert, never update'); },
  }) };
  app.loadData = async () => {};
  app.footCols = true;
  await app.commitForm();
  assert.equal(inserted.name, 'Kobe VI Blue');
  assert.equal(inserted.position, 4);
  assert.equal(inserted.id, undefined);
  assert.equal(inserted.foot_marks, null);
  assert.equal(JSON.stringify(original), snapshot);
  app.openAdd();
  assert.equal(app.state.duplicating, false);
  assert.equal(app.state.form.name, '');
  console.log('PASS: duplicate draft, retained details, reset history, cancel, save guard, insert-only save, and original preservation');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
