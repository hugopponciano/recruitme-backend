import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

// ========== CUSTOM PROCEDURES ==========

const companyProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "company" && ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito a empresas" });
  }
  return next({ ctx });
});

const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Acesso restrito a administradores" });
  }
  return next({ ctx });
});

// ========== SCHEMAS DE VALIDAÇÃO ==========

const studentProfileSchema = z.object({
  bio: z.string().optional(),
  experienceLevel: z.enum(["iniciante", "intermediario", "avancado"]).optional(),
  preferredModality: z.enum(["presencial", "remoto", "hibrido", "qualquer"]).optional(),
  interests: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
});

const companyProfileSchema = z.object({
  companyName: z.string().min(1, "Nome da empresa é obrigatório"),
  description: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  logoUrl: z.string().url().optional().or(z.literal("")),
  sector: z.string().optional(),
  size: z.enum(["pequena", "media", "grande"]).optional(),
});

const programSchema = z.object({
  title: z.string().min(1, "Título é obrigatório"),
  description: z.string().min(1, "Descrição é obrigatória"),
  programType: z.enum(["curso", "bootcamp", "graduacao", "pos-graduacao", "workshop", "outro"]),
  modality: z.enum(["presencial", "remoto", "hibrido"]),
  duration: z.string().optional(),
  targetAudience: z.string().optional(),
  requirements: z.string().optional(),
  benefits: z.string().optional(),
  tags: z.array(z.string()).optional(),
  status: z.enum(["aberto", "encerrado", "em-breve"]).optional(),
  applicationDeadline: z.date().optional(),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  editalUrl: z.string().url().optional().or(z.literal("")),
  externalUrl: z.string().url().optional().or(z.literal("")),
  vacancies: z.number().int().positive().optional(),
});

const applicationSchema = z.object({
  programId: z.number().int().positive(),
  coverLetter: z.string().optional(),
  resumeUrl: z.string().url().optional().or(z.literal("")),
});

// ========== ROUTERS ==========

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

  // ========== STUDENT PROFILE ==========
  
  student: router({
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      const profile = await db.getStudentProfileByUserId(ctx.user.id);
      return profile ? {
        ...profile,
        interests: profile.interests ? JSON.parse(profile.interests) : [],
        skills: profile.skills ? JSON.parse(profile.skills) : [],
      } : null;
    }),

    createProfile: protectedProcedure
      .input(studentProfileSchema)
      .mutation(async ({ ctx, input }) => {
        const existing = await db.getStudentProfileByUserId(ctx.user.id);
        if (existing) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Perfil já existe" });
        }

        await db.createStudentProfile({
          userId: ctx.user.id,
          bio: input.bio,
          experienceLevel: input.experienceLevel,
          preferredModality: input.preferredModality,
          interests: input.interests ? JSON.stringify(input.interests) : null,
          skills: input.skills ? JSON.stringify(input.skills) : null,
        });

        return { success: true };
      }),

    updateProfile: protectedProcedure
      .input(studentProfileSchema)
      .mutation(async ({ ctx, input }) => {
        await db.updateStudentProfile(ctx.user.id, {
          bio: input.bio,
          experienceLevel: input.experienceLevel,
          preferredModality: input.preferredModality,
          interests: input.interests ? JSON.stringify(input.interests) : undefined,
          skills: input.skills ? JSON.stringify(input.skills) : undefined,
        });

        return { success: true };
      }),

    getAlerts: protectedProcedure
      .input(z.object({ unreadOnly: z.boolean().optional() }).optional())
      .query(async ({ ctx, input }) => {
        const alerts = await db.getAlertsByStudentId(ctx.user.id, input?.unreadOnly);
        return alerts;
      }),

    markAlertRead: protectedProcedure
      .input(z.object({ alertId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        await db.markAlertAsRead(input.alertId);
        return { success: true };
      }),
  }),

  // ========== COMPANY PROFILE ==========
  
  company: router({
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      return await db.getCompanyProfileByUserId(ctx.user.id);
    }),

    createProfile: protectedProcedure
      .input(companyProfileSchema)
      .mutation(async ({ ctx, input }) => {
        const existing = await db.getCompanyProfileByUserId(ctx.user.id);
        if (existing) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Perfil já existe" });
        }

        // Atualizar role do usuário para company
        const dbInstance = await db.getDb();
        if (dbInstance) {
          await dbInstance.update(users).set({ role: "company" }).where(eq(users.id, ctx.user.id));
        }

        await db.createCompanyProfile({
          userId: ctx.user.id,
          companyName: input.companyName,
          description: input.description,
          website: input.website || null,
          logoUrl: input.logoUrl || null,
          sector: input.sector,
          size: input.size,
        });

        return { success: true };
      }),

    updateProfile: companyProcedure
      .input(companyProfileSchema.partial())
      .mutation(async ({ ctx, input }) => {
        await db.updateCompanyProfile(ctx.user.id, {
          companyName: input.companyName,
          description: input.description,
          website: input.website || null,
          logoUrl: input.logoUrl || null,
          sector: input.sector,
          size: input.size,
        });

        return { success: true };
      }),

    listAll: publicProcedure.query(async () => {
      return await db.getAllCompanies();
    }),
  }),

  // ========== PROGRAMS ==========
  
  programs: router({
    list: publicProcedure
      .input(z.object({
        status: z.string().optional(),
        programType: z.string().optional(),
      }).optional())
      .query(async ({ input }) => {
        return await db.getAllPrograms(input);
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ input }) => {
        const result = await db.getProgramById(input.id);
        if (!result) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Programa não encontrado" });
        }

        return {
          ...result.program,
          tags: result.program.tags ? JSON.parse(result.program.tags) : [],
          company: result.company,
        };
      }),

    create: companyProcedure
      .input(programSchema)
      .mutation(async ({ ctx, input }) => {
        const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
        if (!companyProfile) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Perfil de empresa não encontrado" });
        }

        await db.createProgram({
          companyId: companyProfile.id,
          title: input.title,
          description: input.description,
          programType: input.programType,
          modality: input.modality,
          duration: input.duration,
          targetAudience: input.targetAudience,
          requirements: input.requirements,
          benefits: input.benefits,
          tags: input.tags ? JSON.stringify(input.tags) : null,
          status: input.status || "aberto",
          applicationDeadline: input.applicationDeadline,
          startDate: input.startDate,
          endDate: input.endDate,
          editalUrl: input.editalUrl || null,
          externalUrl: input.externalUrl || null,
          vacancies: input.vacancies,
        });

        return { success: true };
      }),

    update: companyProcedure
      .input(z.object({
        id: z.number().int().positive(),
        data: programSchema.partial(),
      }))
      .mutation(async ({ ctx, input }) => {
        const program = await db.getProgramById(input.id);
        if (!program) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Programa não encontrado" });
        }

        const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
        if (!companyProfile || program.program.companyId !== companyProfile.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para editar este programa" });
        }

        await db.updateProgram(input.id, {
          ...input.data,
          tags: input.data.tags ? JSON.stringify(input.data.tags) : undefined,
          editalUrl: input.data.editalUrl || null,
          externalUrl: input.data.externalUrl || null,
        });

        return { success: true };
      }),

    delete: companyProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const program = await db.getProgramById(input.id);
        if (!program) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Programa não encontrado" });
        }

        const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
        if (!companyProfile || program.program.companyId !== companyProfile.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para deletar este programa" });
        }

        await db.deleteProgram(input.id);
        return { success: true };
      }),

    getMyPrograms: companyProcedure.query(async ({ ctx }) => {
      const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
      if (!companyProfile) {
        return [];
      }

      const programs = await db.getProgramsByCompanyId(companyProfile.id);
      return programs.map(p => ({
        ...p,
        tags: p.tags ? JSON.parse(p.tags) : [],
      }));
    }),

    getApplications: companyProcedure
      .input(z.object({ programId: z.number().int().positive() }))
      .query(async ({ ctx, input }) => {
        const program = await db.getProgramById(input.programId);
        if (!program) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Programa não encontrado" });
        }

        const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
        if (!companyProfile || program.program.companyId !== companyProfile.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para ver candidaturas" });
        }

        return await db.getApplicationsByProgramId(input.programId);
      }),
  }),

  // ========== APPLICATIONS ==========
  
  applications: router({
    create: protectedProcedure
      .input(applicationSchema)
      .mutation(async ({ ctx, input }) => {
        // Verificar se já existe candidatura
        const existing = await db.checkExistingApplication(ctx.user.id, input.programId);
        if (existing) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Você já se candidatou a este programa" });
        }

        // Verificar se o programa existe e está aberto
        const program = await db.getProgramById(input.programId);
        if (!program) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Programa não encontrado" });
        }

        if (program.program.status !== "aberto") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Este programa não está aceitando candidaturas" });
        }

        await db.createApplication({
          studentId: ctx.user.id,
          programId: input.programId,
          coverLetter: input.coverLetter,
          resumeUrl: input.resumeUrl || null,
          status: "pendente",
        });

        return { success: true };
      }),

    getMyApplications: protectedProcedure.query(async ({ ctx }) => {
      return await db.getApplicationsByStudentId(ctx.user.id);
    }),

    getById: protectedProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .query(async ({ ctx, input }) => {
        const application = await db.getApplicationById(input.id);
        if (!application) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Candidatura não encontrada" });
        }

        // Verificar se o usuário tem permissão
        if (application.application.studentId !== ctx.user.id) {
          // Se for empresa, verificar se é dona do programa
          const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
          if (!companyProfile || application.program?.companyId !== companyProfile.id) {
            throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão" });
          }
        }

        return application;
      }),

    updateStatus: companyProcedure
      .input(z.object({
        applicationId: z.number().int().positive(),
        status: z.enum(["pendente", "em-analise", "aceito", "rejeitado", "cancelado"]),
        notes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const application = await db.getApplicationById(input.applicationId);
        if (!application) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Candidatura não encontrada" });
        }

        const companyProfile = await db.getCompanyProfileByUserId(ctx.user.id);
        if (!companyProfile || application.program?.companyId !== companyProfile.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão" });
        }

        await db.updateApplication(input.applicationId, {
          status: input.status,
          notes: input.notes,
        });

        return { success: true };
      }),
  }),

  // ========== CATEGORIES ==========
  
  categories: router({
    list: publicProcedure.query(async () => {
      return await db.getAllCategories();
    }),

    create: adminProcedure
      .input(z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
        description: z.string().optional(),
        icon: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.createCategory(input);
        return { success: true };
      }),
  }),

  // ========== MATCHING ==========
  
  matching: router({
    findMatches: protectedProcedure.query(async ({ ctx }) => {
      const studentProfile = await db.getStudentProfileByUserId(ctx.user.id);
      if (!studentProfile) {
        return [];
      }

      const openPrograms = await db.getOpenProgramsForMatching();
      const studentInterests = studentProfile.interests ? JSON.parse(studentProfile.interests) : [];
      const studentSkills = studentProfile.skills ? JSON.parse(studentProfile.skills) : [];

      // Algoritmo simples de matching
      const matches = openPrograms.map(program => {
        let score = 0;
        const programTags = program.tags ? JSON.parse(program.tags) : [];

        // Match de interesses
        const interestMatches = studentInterests.filter((interest: string) => 
          programTags.some((tag: string) => tag.toLowerCase().includes(interest.toLowerCase()))
        );
        score += interestMatches.length * 20;

        // Match de skills
        const skillMatches = studentSkills.filter((skill: string) => 
          programTags.some((tag: string) => tag.toLowerCase().includes(skill.toLowerCase()))
        );
        score += skillMatches.length * 15;

        // Match de modalidade
        if (studentProfile.preferredModality === program.modality || studentProfile.preferredModality === "qualquer") {
          score += 10;
        }

        // Limitar score a 100
        score = Math.min(score, 100);

        return {
          program,
          score,
          reason: `${interestMatches.length} interesses compatíveis, ${skillMatches.length} habilidades compatíveis`,
        };
      });

      // Retornar apenas matches com score > 0, ordenados por score
      return matches
        .filter(m => m.score > 0)
        .sort((a, b) => b.score - a.score);
    }),
  }),
});

export type AppRouter = typeof appRouter;
