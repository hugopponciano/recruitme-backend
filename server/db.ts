import { eq, and, desc, sql, or, gte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  studentProfiles, 
  companyProfiles, 
  programs, 
  applications, 
  alerts, 
  categories,
  InsertStudentProfile,
  InsertCompanyProfile,
  InsertProgram,
  InsertApplication,
  InsertAlert,
  InsertCategory
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ========== USER OPERATIONS ==========

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ========== STUDENT PROFILE OPERATIONS ==========

export async function createStudentProfile(profile: InsertStudentProfile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(studentProfiles).values(profile);
  return result;
}

export async function getStudentProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateStudentProfile(userId: number, updates: Partial<InsertStudentProfile>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(studentProfiles).set(updates).where(eq(studentProfiles.userId, userId));
}

// ========== COMPANY PROFILE OPERATIONS ==========

export async function createCompanyProfile(profile: InsertCompanyProfile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(companyProfiles).values(profile);
  return result;
}

export async function getCompanyProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(companyProfiles).where(eq(companyProfiles.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getCompanyProfileById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(companyProfiles).where(eq(companyProfiles.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateCompanyProfile(userId: number, updates: Partial<InsertCompanyProfile>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(companyProfiles).set(updates).where(eq(companyProfiles.userId, userId));
}

export async function getAllCompanies() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(companyProfiles).orderBy(desc(companyProfiles.createdAt));
}

// ========== PROGRAM OPERATIONS ==========

export async function createProgram(program: InsertProgram) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(programs).values(program);
  return result;
}

export async function getProgramById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select({
      program: programs,
      company: companyProfiles,
    })
    .from(programs)
    .leftJoin(companyProfiles, eq(programs.companyId, companyProfiles.id))
    .where(eq(programs.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllPrograms(filters?: { status?: string; programType?: string }) {
  const db = await getDb();
  if (!db) return [];

  let query = db
    .select({
      program: programs,
      company: companyProfiles,
    })
    .from(programs)
    .leftJoin(companyProfiles, eq(programs.companyId, companyProfiles.id))
    .$dynamic();

  const conditions = [];
  if (filters?.status) {
    conditions.push(eq(programs.status, filters.status as any));
  }
  if (filters?.programType) {
    conditions.push(eq(programs.programType, filters.programType as any));
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  return await query.orderBy(desc(programs.createdAt));
}

export async function getProgramsByCompanyId(companyId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(programs).where(eq(programs.companyId, companyId)).orderBy(desc(programs.createdAt));
}

export async function updateProgram(id: number, updates: Partial<InsertProgram>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(programs).set(updates).where(eq(programs.id, id));
}

export async function deleteProgram(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.delete(programs).where(eq(programs.id, id));
}

// ========== APPLICATION OPERATIONS ==========

export async function createApplication(application: InsertApplication) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(applications).values(application);
  return result;
}

export async function getApplicationById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select({
      application: applications,
      program: programs,
      company: companyProfiles,
    })
    .from(applications)
    .leftJoin(programs, eq(applications.programId, programs.id))
    .leftJoin(companyProfiles, eq(programs.companyId, companyProfiles.id))
    .where(eq(applications.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getApplicationsByStudentId(studentId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      application: applications,
      program: programs,
      company: companyProfiles,
    })
    .from(applications)
    .leftJoin(programs, eq(applications.programId, programs.id))
    .leftJoin(companyProfiles, eq(programs.companyId, companyProfiles.id))
    .where(eq(applications.studentId, studentId))
    .orderBy(desc(applications.appliedAt));
}

export async function getApplicationsByProgramId(programId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      application: applications,
      student: users,
      studentProfile: studentProfiles,
    })
    .from(applications)
    .leftJoin(users, eq(applications.studentId, users.id))
    .leftJoin(studentProfiles, eq(users.id, studentProfiles.userId))
    .where(eq(applications.programId, programId))
    .orderBy(desc(applications.appliedAt));
}

export async function updateApplication(id: number, updates: Partial<InsertApplication>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(applications).set(updates).where(eq(applications.id, id));
}

export async function checkExistingApplication(studentId: number, programId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(applications)
    .where(and(eq(applications.studentId, studentId), eq(applications.programId, programId)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ========== ALERT OPERATIONS ==========

export async function createAlert(alert: InsertAlert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(alerts).values(alert);
  return result;
}

export async function getAlertsByStudentId(studentId: number, unreadOnly = false) {
  const db = await getDb();
  if (!db) return [];

  let query = db
    .select({
      alert: alerts,
      program: programs,
      company: companyProfiles,
    })
    .from(alerts)
    .leftJoin(programs, eq(alerts.programId, programs.id))
    .leftJoin(companyProfiles, eq(programs.companyId, companyProfiles.id))
    .where(eq(alerts.studentId, studentId))
    .$dynamic();

  if (unreadOnly) {
    query = query.where(and(eq(alerts.studentId, studentId), eq(alerts.read, false)));
  }

  return await query.orderBy(desc(alerts.sentAt));
}

export async function markAlertAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.update(alerts).set({ read: true }).where(eq(alerts.id, id));
}

// ========== CATEGORY OPERATIONS ==========

export async function createCategory(category: InsertCategory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(categories).values(category);
  return result;
}

export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(categories).orderBy(categories.name);
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ========== MATCHING OPERATIONS ==========

export async function getOpenProgramsForMatching() {
  const db = await getDb();
  if (!db) return [];

  const now = new Date();
  
  return await db
    .select()
    .from(programs)
    .where(
      and(
        eq(programs.status, "aberto"),
        or(
          sql`${programs.applicationDeadline} IS NULL`,
          gte(programs.applicationDeadline, now)
        )
      )
    )
    .orderBy(desc(programs.createdAt));
}
