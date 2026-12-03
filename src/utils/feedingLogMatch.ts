import type { FeedingLogModel } from '../services/petDashboardService';
import type { PetDailyPlanItem } from '../services/petNutritionService';

export function findFeedingLogForItem(
  item: PetDailyPlanItem,
  dayItems: PetDailyPlanItem[],
  dayLogs: FeedingLogModel[],
): FeedingLogModel | undefined {
  if (item.id != null) {
    const linked = dayLogs.find((log) => log.dailyPlanId === item.id);
    if (linked) return linked;
  }

  if (!item.itemName || dayItems.filter((candidate) => candidate.itemName === item.itemName).length !== 1) {
    return undefined;
  }
  return dayLogs.find((log) => log.dailyPlanId == null && log.notes === item.itemName);
}
