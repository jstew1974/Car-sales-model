import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WALKTHROUGH_STEPS,
  getNextStepIndex,
  getPrevStepIndex,
} from './walkthroughSteps';

test('walkthrough covers every primary workspace view in clear order', () => {
  const viewsCovered = new Set(WALKTHROUGH_STEPS.map((s) => s.view));
  assert.ok(viewsCovered.has('radar'));
  assert.ok(viewsCovered.has('crm'));
  assert.ok(viewsCovered.has('inventory'));
  assert.ok(viewsCovered.has('desking'));
  assert.ok(viewsCovered.has('bdc'));
  assert.ok(viewsCovered.has('seo'));

  for (const step of WALKTHROUGH_STEPS) {
    assert.ok(step.title.trim().length > 0);
    assert.ok(step.description.trim().length > 20);
    assert.ok(step.tip.trim().length > 10);
  }
});

test('walkthrough index helpers clamp cleanly at start and end bounds', () => {
  assert.equal(getPrevStepIndex(0), 0);
  assert.equal(getPrevStepIndex(3), 2);
  assert.equal(getNextStepIndex(0, WALKTHROUGH_STEPS.length), 1);
  assert.equal(
    getNextStepIndex(WALKTHROUGH_STEPS.length - 1, WALKTHROUGH_STEPS.length),
    WALKTHROUGH_STEPS.length - 1
  );
});
