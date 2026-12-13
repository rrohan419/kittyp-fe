import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findFeedingLogForItem } from './feedingLogMatch.ts';
import type { FeedingLogModel } from '../services/petDashboardService';
import type { PetDailyPlanItem } from '../services/petNutritionService';

describe('findFeedingLogForItem', () => {
  const morning: PetDailyPlanItem = { id: 1, itemName: 'Food', time: '08:00' };
  const evening: PetDailyPlanItem = { id: 2, itemName: 'Food', time: '18:00' };

  for (const status of ['COMPLETED', 'SKIPPED'] as const) {
    it(`matches ${status.toLowerCase()} to the scheduled item, not another meal with the same name`, () => {
      const log: FeedingLogModel = { dailyPlanId: 1, notes: 'Food', status };
      assert.equal(findFeedingLogForItem(morning, [morning, evening], [log]), log);
      assert.equal(findFeedingLogForItem(evening, [morning, evening], [log]), undefined);
    });
  }

  it('only matches an older unlinked log when its name identifies one scheduled item', () => {
    const legacy: FeedingLogModel = { notes: 'Food', status: 'COMPLETED' };
    assert.equal(findFeedingLogForItem(morning, [morning], [legacy]), legacy);
    assert.equal(findFeedingLogForItem(morning, [morning, evening], [legacy]), undefined);
    assert.equal(findFeedingLogForItem(evening, [morning, evening], [legacy]), undefined);
  });

  it('prefers the correct linked log over an older unlinked log', () => {
    const legacy: FeedingLogModel = { notes: 'Food', status: 'COMPLETED' };
    const linked: FeedingLogModel = { dailyPlanId: 1, notes: 'Food', status: 'SKIPPED' };
    assert.equal(findFeedingLogForItem(morning, [morning], [legacy, linked]), linked);
  });

  it('does not match another linked item or missing names as legacy logs', () => {
    const other: FeedingLogModel = { dailyPlanId: 2, notes: 'Food', status: 'COMPLETED' };
    assert.equal(findFeedingLogForItem(morning, [morning], [other]), undefined);
    assert.equal(findFeedingLogForItem({}, [{}], [{ status: 'COMPLETED' }]), undefined);
  });
});
