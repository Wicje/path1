import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, clients, projects, projectNotes, assets, invoices, vaultTokens, activityLog } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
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

// ============ USER QUERIES ============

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

// ============ CLIENT QUERIES ============

export async function createClient(data: typeof clients.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(clients).values(data);
  return result;
}

export async function getClientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ PROJECT QUERIES ============

export async function createProject(data: typeof projects.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(projects).values(data);
  return result;
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getProjectByVaultToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(projects).where(eq(projects.vaultToken, token)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllProjects() {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(projects).orderBy(desc(projects.createdAt));
}

export async function updateProjectStatus(projectId: number, status: "In Progress" | "Review" | "Delivered") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const updates: Record<string, unknown> = { status };
  if (status === "Delivered") {
    updates.deliveredAt = new Date();
  }
  
  return await db.update(projects).set(updates).where(eq(projects.id, projectId));
}

// ============ PROJECT NOTES QUERIES ============

export async function addProjectNote(projectId: number, content: string, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(projectNotes).values({
    projectId,
    content,
    createdBy: userId,
  });
}

export async function getProjectNotes(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(projectNotes)
    .where(eq(projectNotes.projectId, projectId))
    .orderBy(desc(projectNotes.createdAt));
}

// ============ ASSET QUERIES ============

export async function createAsset(data: typeof assets.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(assets).values(data);
}

export async function getProjectAssets(projectId: number, assetType?: string) {
  const db = await getDb();
  if (!db) return [];
  
  if (assetType) {
    return await db.select().from(assets)
      .where(and(eq(assets.projectId, projectId), eq(assets.assetType, assetType as any)))
      .orderBy(desc(assets.createdAt));
  }
  
  return await db.select().from(assets)
    .where(eq(assets.projectId, projectId))
    .orderBy(desc(assets.createdAt));
}

export async function getAssetById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(assets).where(eq(assets.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ INVOICE QUERIES ============

export async function createInvoice(data: typeof invoices.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(invoices).values(data);
}

export async function getProjectInvoices(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(invoices)
    .where(eq(invoices.projectId, projectId))
    .orderBy(desc(invoices.createdAt));
}

export async function getInvoiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function markInvoiceAsPaid(invoiceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(invoices)
    .set({ status: "paid", paidDate: new Date() })
    .where(eq(invoices.id, invoiceId));
}

export async function isProjectPaid(projectId: number) {
  const db = await getDb();
  if (!db) return false;
  
  const result = await db.select().from(invoices)
    .where(and(eq(invoices.projectId, projectId), eq(invoices.status, "paid")))
    .limit(1);
  
  return result.length > 0;
}

// ============ VAULT TOKEN QUERIES ============

export async function createVaultToken(projectId: number, token: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(vaultTokens).values({ projectId, token });
}

export async function getVaultTokenByToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(vaultTokens).where(eq(vaultTokens.token, token)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============ ACTIVITY LOG QUERIES ============

export async function logActivity(projectId: number, action: string, details?: string, userId?: number) {
  const db = await getDb();
  if (!db) return;
  
  await db.insert(activityLog).values({
    projectId,
    action,
    details,
    userId,
  });
}

export async function getProjectActivity(projectId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(activityLog)
    .where(eq(activityLog.projectId, projectId))
    .orderBy(desc(activityLog.createdAt));
}

// ============ DASHBOARD QUERIES ============

export async function getDashboardMetrics() {
  const db = await getDb();
  if (!db) return { activeProjects: 0, pendingPayments: 0, deliveredProjects: 0 };
  
  const allProjects = await db.select().from(projects);
  const activeProjects = allProjects.filter(p => p.status !== "Delivered").length;
  const deliveredProjects = allProjects.filter(p => p.status === "Delivered").length;
  
  const allInvoices = await db.select().from(invoices);
  const pendingPayments = allInvoices.filter(i => i.status === "pending").length;
  
  return {
    activeProjects,
    pendingPayments,
    deliveredProjects,
  };
}
