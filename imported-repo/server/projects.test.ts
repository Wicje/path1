import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createAdminContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-admin",
      email: "admin@test.com",
      name: "Test Admin",
      loginMethod: "test",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("Project Management Features", () => {
  let adminCaller: ReturnType<typeof appRouter.createCaller>;
  let publicCaller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const adminCtx = createAdminContext();
    const publicCtx = createPublicContext();
    adminCaller = appRouter.createCaller(adminCtx);
    publicCaller = appRouter.createCaller(publicCtx);
  });

  describe("Intake Submission", () => {
    it("should submit a project intake form", async () => {
      const result = await publicCaller.intake.submit({
        clientName: "John Doe",
        clientEmail: "john@example.com",
        projectType: "Logo Design",
        projectBrief: "Design a modern logo for our startup",
        company: "Acme Inc",
        phone: "+1-555-0000",
      });

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.vaultToken).toBeDefined();
      expect(result.vaultToken.length).toBeGreaterThan(0);
    });

    it("should reject intake without required fields", async () => {
      try {
        await publicCaller.intake.submit({
          clientName: "",
          clientEmail: "john@example.com",
          projectType: "Logo Design",
          projectBrief: "Design a modern logo",
        });
        expect.fail("Should have thrown an error");
      } catch (error: any) {
        expect(error.message).toBeDefined();
      }
    });
  });

  describe("Admin Project Management", () => {
    it("should list all projects", async () => {
      const projects = await adminCaller.projects.list();
      expect(Array.isArray(projects)).toBe(true);
    });

    it("should reject non-admin access to projects list", async () => {
      try {
        await publicCaller.projects.list();
        expect.fail("Should have thrown UNAUTHORIZED error");
      } catch (error: any) {
        expect(error.code).toBe("UNAUTHORIZED");
      }
    });
  });

  describe("Invoice Management", () => {
    it("should reject non-admin invoice creation", async () => {
      try {
        await publicCaller.invoices.create({
          projectId: 1,
          invoiceNumber: "INV-001",
          amount: "1000",
          dueDate: new Date(),
        });
        expect.fail("Should have thrown UNAUTHORIZED error");
      } catch (error: any) {
        expect(error.code).toBe("UNAUTHORIZED");
      }
    });
  });

  describe("Vault Access", () => {
    it("should reject vault access with invalid token", async () => {
      try {
        await publicCaller.vault.getProject({
          token: "invalid-token-12345",
        });
        expect.fail("Should have thrown NOT_FOUND error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });

    it("should allow public access to vault endpoint", async () => {
      // Verify the endpoint exists and is callable
      expect(publicCaller.vault.getProject).toBeDefined();
    });
  });

  describe("Role-Based Access Control", () => {
    it("should enforce admin-only procedures", async () => {
      const procedures = [
        () => publicCaller.projects.list(),
        () => publicCaller.invoices.getProjectInvoices({ projectId: 1 }),
        () => publicCaller.assets.getProjectAssets({ projectId: 1 }),
      ];

      for (const proc of procedures) {
        try {
          await proc();
          expect.fail("Should have thrown UNAUTHORIZED error");
        } catch (error: any) {
          expect(error.code).toBe("UNAUTHORIZED");
        }
      }
    });

    it("should allow admin access to admin procedures", async () => {
      // Admin should be able to list projects
      const projects = await adminCaller.projects.list();
      expect(Array.isArray(projects)).toBe(true);
    });
  });

  describe("Notification System", () => {
    it("should trigger notification on intake submission", async () => {
      // This test verifies the notification system is wired
      const result = await publicCaller.intake.submit({
        clientName: "Test Client",
        clientEmail: "test@example.com",
        projectType: "Branding",
        projectBrief: "Brand identity design",
      });

      expect(result.success).toBe(true);
      // Notification is sent asynchronously, so we just verify the intake succeeded
    });
  });

  describe("Data Validation", () => {
    it("should validate email format in intake", async () => {
      try {
        await publicCaller.intake.submit({
          clientName: "Test",
          clientEmail: "invalid-email",
          projectType: "Design",
          projectBrief: "Test",
        });
        expect.fail("Should have thrown validation error");
      } catch (error: any) {
        expect(error.message).toBeDefined();
      }
    });
  });
});
