import type { GoalPriority, SavingsGoal } from '@/src/types/finance';

export type GoalCoverageStatus = 'completed' | 'satisfied' | 'partial' | 'unfunded';

export interface GoalCoverageItem {
  goal: SavingsGoal;
  neededPaise: number;
  coveredPaise: number;
  shortfallPaise: number;
  status: GoalCoverageStatus;
}

export interface GoalCoverageSummary {
  items: GoalCoverageItem[];
  satisfiedCount: number;
  partialCount: number;
  activeGoalsCount: number;
  unallocatedWalletPaise: number;
}

const PRIORITY_RANK: Record<GoalPriority, number> = {
  high: 1,
  medium: 2,
  low: 3,
};

/**
 * Sequentially allocates total wallet savings across goals in priority order
 * (high -> medium -> low) to show which goals can be satisfied right now.
 */
export function computePriorityGoalCoverage(
  goals: SavingsGoal[],
  totalWalletPaise: number
): GoalCoverageSummary {
  const ordered = [...goals].sort((a, b) => {
    const rankDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (rankDiff !== 0) return rankDiff;
    return b.createdAt - a.createdAt;
  });

  let pool = Math.max(0, Math.round(totalWalletPaise));
  let satisfiedCount = 0;
  let partialCount = 0;
  let activeGoalsCount = 0;

  const items: GoalCoverageItem[] = ordered.map((goal) => {
    const neededPaise = Math.max(0, goal.targetAmountPaise - goal.savedAmountPaise);

    if (neededPaise === 0) {
      return {
        goal,
        neededPaise: 0,
        coveredPaise: 0,
        shortfallPaise: 0,
        status: 'completed',
      };
    }

    activeGoalsCount += 1;

    if (pool >= neededPaise) {
      pool -= neededPaise;
      satisfiedCount += 1;
      return {
        goal,
        neededPaise,
        coveredPaise: neededPaise,
        shortfallPaise: 0,
        status: 'satisfied',
      };
    }

    if (pool > 0) {
      const coveredPaise = pool;
      const shortfallPaise = neededPaise - coveredPaise;
      pool = 0;
      partialCount += 1;
      return {
        goal,
        neededPaise,
        coveredPaise,
        shortfallPaise,
        status: 'partial',
      };
    }

    return {
      goal,
      neededPaise,
      coveredPaise: 0,
      shortfallPaise: neededPaise,
      status: 'unfunded',
    };
  });

  return {
    items,
    satisfiedCount,
    partialCount,
    activeGoalsCount,
    unallocatedWalletPaise: pool,
  };
}
