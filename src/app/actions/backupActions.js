"use server";
import { prisma } from "@/lib/db";

const PRIMARY_LEVELS = [
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6"
];

function getBackupIdForLevel(level) {
  return `backup_${String(level).toLowerCase().replace(/\s+/g, "_")}`;
}

export async function getBackupStatusAction() {
  try {
    const [groupedCounts, backups] = await Promise.all([
      prisma.questionBank.groupBy({
        by: ["level"],
        _count: { _all: true }
      }),
      prisma.dataFortressBackup.findMany({
        select: {
          id: true,
          count: true,
          sizeKB: true,
          updatedAt: true
        }
      })
    ]);

    const dbCountByLevel = new Map();
    let totalDbCount = 0;
    for (const row of groupedCounts) {
      const cnt = row._count._all;
      dbCountByLevel.set(row.level, cnt);
      totalDbCount += cnt;
    }

    const backupById = new Map(backups.map((b) => [b.id, b]));
    const allLevels = [...PRIMARY_LEVELS];
    for (const lvl of dbCountByLevel.keys()) {
      if (!allLevels.includes(lvl)) allLevels.push(lvl);
    }

    let totalPerLevelBackupCount = 0;
    let latestUpdatedAt = null;
    let hasPerLevelBackup = false;

    const levels = allLevels.map((level) => {
      const backupId = getBackupIdForLevel(level);
      const dbCount = dbCountByLevel.get(level) || 0;
      const b = backupById.get(backupId);
      const backupCount = b?.count || 0;
      const exists = Boolean(b);

      if (exists) {
        hasPerLevelBackup = true;
        totalPerLevelBackupCount += backupCount;
        if (!latestUpdatedAt || new Date(b.updatedAt) > new Date(latestUpdatedAt)) {
          latestUpdatedAt = b.updatedAt;
        }
      }

      return {
        level,
        backupId,
        dbCount,
        backupCount,
        sizeKB: b ? Number(b.sizeKB || 0).toFixed(2) : "0.00",
        lastGenerated: b?.updatedAt || null,
        exists,
        needsBackup: dbCount !== backupCount
      };
    });

    const neededLevels = levels.filter((l) => l.needsBackup).map((l) => l.level);

    return {
      exists: hasPerLevelBackup,
      lastGenerated: latestUpdatedAt,
      backupCount: totalPerLevelBackupCount,
      dbCount: totalDbCount,
      neededLevels,
      levels
    };
  } catch (error) {
    console.error("Failed to fetch backup status:", error);
    return {
      exists: false,
      dbCount: 0,
      backupCount: 0,
      neededLevels: [],
      levels: PRIMARY_LEVELS.map((level) => ({
        level,
        backupId: getBackupIdForLevel(level),
        dbCount: 0,
        backupCount: 0,
        sizeKB: "0.00",
        lastGenerated: null,
        exists: false,
        needsBackup: false
      }))
    };
  }
}

async function dumpLevelToVault(level) {
  const backupId = getBackupIdForLevel(level);
  await prisma.$executeRaw`
    INSERT INTO "DataFortressBackup" (id, data, count, "sizeKB", "updatedAt")
    SELECT 
      ${backupId},
      COALESCE(json_agg(row_to_json(t)), '[]'::json)::jsonb,
      COUNT(*)::int,
      (LENGTH(COALESCE(json_agg(row_to_json(t)), '[]'::json)::text) / 1024.0),
      NOW()
    FROM "QuestionBank" t
    WHERE t."level" = ${level}
    ON CONFLICT (id) DO UPDATE SET 
      data = EXCLUDED.data,
      count = EXCLUDED.count,
      "sizeKB" = EXCLUDED."sizeKB",
      "updatedAt" = EXCLUDED."updatedAt";
  `;

  const saved = await prisma.dataFortressBackup.findUnique({
    where: { id: backupId },
    select: { count: true, sizeKB: true }
  });

  return {
    level,
    backupId,
    count: saved?.count || 0,
    sizeKB: saved?.sizeKB || 0
  };
}

export async function triggerJsonDumpAction(targetLevel = null) {
  try {
    if (targetLevel) {
      const res = await dumpLevelToVault(targetLevel);
      return {
        success: true,
        count: res.count,
        levelsUpdated: [res.level]
      };
    }

    const status = await getBackupStatusAction();
    const levelsToDump = status.neededLevels || [];

    if (levelsToDump.length === 0) {
      return {
        success: true,
        count: 0,
        levelsUpdated: [],
        message: "All primary years are already up to date."
      };
    }

    let totalDumped = 0;
    const levelsUpdated = [];
    for (const lvl of levelsToDump) {
      const res = await dumpLevelToVault(lvl);
      totalDumped += res.count;
      levelsUpdated.push(res.level);
    }

    return {
      success: true,
      count: totalDumped,
      levelsUpdated
    };
  } catch (error) {
    console.error("Dump failed:", error);
    return { success: false, error: error.message };
  }
}

export async function restoreJsonBackupAction(targetLevel = null) {
  try {
    let backupsToRestore = [];

    if (targetLevel) {
      const backup = await prisma.dataFortressBackup.findUnique({
        where: { id: getBackupIdForLevel(targetLevel) }
      });
      if (!backup) {
        throw new Error(`No backup found for ${targetLevel}.`);
      }
      backupsToRestore = [backup];
    } else {
      const perLevelBackups = await prisma.dataFortressBackup.findMany({
        where: { id: { startsWith: "backup_" } }
      });
      if (perLevelBackups.length === 0) {
        throw new Error("No per-year backups found in database.");
      }
      backupsToRestore = perLevelBackups;
    }

    const BATCH_SIZE = 500;
    let totalRestored = 0;

    for (const backup of backupsToRestore) {
      const questions = Array.isArray(backup.data)
        ? backup.data
        : typeof backup.data === "string"
          ? JSON.parse(backup.data)
          : [];

      for (let i = 0; i < questions.length; i += BATCH_SIZE) {
        const batch = questions.slice(i, i + BATCH_SIZE);
        const result = await prisma.questionBank.createMany({
          data: batch,
          skipDuplicates: true
        });
        totalRestored += result.count;
      }
    }

    return { success: true, count: totalRestored };
  } catch (error) {
    console.error("Restoration failed:", error);
    return { success: false, error: error.message };
  }
}
