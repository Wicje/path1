import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { clients, projects } from "../drizzle/schema";
import { TRPCError } from "@trpc/server";
import { randomBytes } from "crypto";
import { notifyOwner } from "./_core/notification";

// Helper to generate secure tokens
function generateToken(): string {
  return randomBytes(32).toString("hex");
}

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ CLIENT INTAKE ============
  intake: router({
    submit: publicProcedure
      .input(z.object({
        clientName: z.string().min(1),
        clientEmail: z.string().email(),
        projectType: z.string().min(1),
        projectBrief: z.string().min(1),
        company: z.string().optional(),
        phone: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        try {
          // Create client record
          const dbInstance = await db.getDb();
          if (!dbInstance) throw new Error("Database not available");
          
          const clientInsert = await dbInstance.insert(clients).values({
            name: input.clientName,
            email: input.clientEmail,
            phone: input.phone,
            company: input.company,
          });
          
          // Get the client ID from the insert result
          const clientId = (clientInsert as any).insertId || 1;
          
          // Create project with vault token
          const vaultToken = generateToken();
          await dbInstance.insert(projects).values({
            clientId: clientId as number,
            title: `${input.projectType} - ${input.clientName}`,
            description: input.projectBrief,
            projectType: input.projectType,
            vaultToken,
          });
          
          // Notify admin
          await notifyOwner({
            title: "New Project Intake",
            content: `New project submission from ${input.clientName} (${input.clientEmail})\n\nProject Type: ${input.projectType}\n\nBrief: ${input.projectBrief}`,
          });
          
          return {
            success: true,
            projectId: clientId as number,
            vaultToken,
          };
        } catch (error) {
          console.error("Intake submission error:", error);
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to submit intake form",
          });
        }
      }),
  }),

  // ============ PROJECTS (ADMIN) ============
  projects: router({
    list: adminProcedure.query(async () => {
      const projects = await db.getAllProjects();
      
      // Enrich with client and invoice data
      const enriched = await Promise.all(
        projects.map(async (project) => {
          const client = await db.getClientById(project.clientId);
          const invoices = await db.getProjectInvoices(project.id);
          const isPaid = await db.isProjectPaid(project.id);
          
          return {
            ...project,
            client,
            invoices,
            isPaid,
          };
        })
      );
      
      return enriched;
    }),

    getById: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        const client = await db.getClientById(project.clientId);
        const notes = await db.getProjectNotes(project.id);
        const assets = await db.getProjectAssets(project.id);
        const invoices = await db.getProjectInvoices(project.id);
        const isPaid = await db.isProjectPaid(project.id);
        
        return { project, client, notes, assets, invoices, isPaid };
      }),

    updateStatus: adminProcedure
      .input(z.object({
        projectId: z.number(),
        status: z.enum(["In Progress", "Review", "Delivered"]),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.updateProjectStatus(input.projectId, input.status);
        await db.logActivity(input.projectId, `Status updated to ${input.status}`, undefined, ctx.user.id);
        
        // Notify owner of status change
        const client = await db.getClientById(project.clientId);
        await notifyOwner({
          title: "Project Status Changed",
          content: `Project "${project.title}" (${client?.name}) status changed to ${input.status}`,
        });
        
        return { success: true };
      }),

    addNote: adminProcedure
      .input(z.object({
        projectId: z.number(),
        content: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.addProjectNote(input.projectId, input.content, ctx.user.id);
        await db.logActivity(input.projectId, "Note added", input.content, ctx.user.id);
        
        return { success: true };
      }),

    getNotes: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectNotes(input.projectId);
      }),

    getMetrics: adminProcedure.query(async () => {
      return await db.getDashboardMetrics();
    }),
  }),

  // ============ ASSETS (ADMIN) ============
  assets: router({
    getProjectAssets: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectAssets(input.projectId);
      }),

    getMoodBoard: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectAssets(input.projectId, "mood_board");
      }),

    createAsset: adminProcedure
      .input(z.object({
        projectId: z.number(),
        fileName: z.string(),
        storageKey: z.string(),
        storageUrl: z.string(),
        mimeType: z.string().optional(),
        assetType: z.enum(["mood_board", "deliverable", "reference"]),
        isWatermarked: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.createAsset({
          projectId: input.projectId,
          fileName: input.fileName,
          storageKey: input.storageKey,
          storageUrl: input.storageUrl,
          mimeType: input.mimeType,
          assetType: input.assetType,
          isWatermarked: input.isWatermarked || false,
        });
        
        await db.logActivity(input.projectId, `${input.assetType} uploaded`, input.fileName, ctx.user.id);
        
        return { success: true };
      }),
  }),

  // ============ INVOICES (ADMIN) ============
  invoices: router({
    getProjectInvoices: adminProcedure
      .input(z.object({ projectId: z.number() }))
      .query(async ({ input }) => {
        return await db.getProjectInvoices(input.projectId);
      }),

    create: adminProcedure
      .input(z.object({
        projectId: z.number(),
        invoiceNumber: z.string(),
        amount: z.string(),
        dueDate: z.date(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const project = await db.getProjectById(input.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.createInvoice({
          projectId: input.projectId,
          invoiceNumber: input.invoiceNumber,
          amount: input.amount,
          dueDate: input.dueDate,
          description: input.description,
        });
        
        await db.logActivity(input.projectId, "Invoice created", input.invoiceNumber, ctx.user.id);
        
        return { success: true };
      }),

    markAsPaid: adminProcedure
      .input(z.object({ invoiceId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const invoice = await db.getInvoiceById(input.invoiceId);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
        
        await db.markInvoiceAsPaid(input.invoiceId);
        await db.logActivity(invoice.projectId, "Invoice marked as paid", invoice.invoiceNumber, ctx.user.id);
        
        // Notify owner of payment
        const project = await db.getProjectById(invoice.projectId);
        const client = await db.getClientById(project!.clientId);
        await notifyOwner({
          title: "Payment Received",
          content: `Invoice ${invoice.invoiceNumber} for project "${project?.title}" (${client?.name}) has been marked as paid.`,
        });
        
        return { success: true };
      }),
  }),

  // ============ VAULT (PUBLIC) ============
  vault: router({
    getProject: publicProcedure
      .input(z.object({ token: z.string() }))
      .query(async ({ input }) => {
        const vaultToken = await db.getVaultTokenByToken(input.token);
        if (!vaultToken) throw new TRPCError({ code: "NOT_FOUND", message: "Invalid vault token" });
        
        const project = await db.getProjectById(vaultToken.projectId);
        if (!project) throw new TRPCError({ code: "NOT_FOUND" });
        
        const client = await db.getClientById(project.clientId);
        const assets = await db.getProjectAssets(project.id, "deliverable");
        const isPaid = await db.isProjectPaid(project.id);
        
        return { project, client, assets, isPaid };
      }),

    getAsset: publicProcedure
      .input(z.object({ token: z.string(), assetId: z.number() }))
      .query(async ({ input }) => {
        const vaultToken = await db.getVaultTokenByToken(input.token);
        if (!vaultToken) throw new TRPCError({ code: "NOT_FOUND", message: "Invalid vault token" });
        
        const asset = await db.getAssetById(input.assetId);
        if (!asset || asset.projectId !== vaultToken.projectId) {
          throw new TRPCError({ code: "NOT_FOUND" });
        }
        
        const isPaid = await db.isProjectPaid(asset.projectId);
        if (!isPaid) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Payment required to access assets" });
        }
        
        return asset;
      }),
  }),
});

export type AppRouter = typeof appRouter;
