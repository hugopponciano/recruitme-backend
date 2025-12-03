import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean } from "drizzle-orm/mysql-core";

/**
 * Schema do RecruitME Backend
 * Plataforma de Formação em TI - conectando estudantes e instituições
 */

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "company"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Perfil de estudante com informações de afinidades e preferências
 */
export const studentProfiles = mysqlTable("student_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio"),
  experienceLevel: mysqlEnum("experienceLevel", ["iniciante", "intermediario", "avancado"]).default("iniciante"),
  preferredModality: mysqlEnum("preferredModality", ["presencial", "remoto", "hibrido", "qualquer"]).default("qualquer"),
  interests: text("interests"), // JSON array de strings
  skills: text("skills"), // JSON array de strings
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StudentProfile = typeof studentProfiles.$inferSelect;
export type InsertStudentProfile = typeof studentProfiles.$inferInsert;

/**
 * Perfil de empresa/instituição que oferece programas
 */
export const companyProfiles = mysqlTable("company_profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  companyName: varchar("companyName", { length: 255 }).notNull(),
  description: text("description"),
  website: varchar("website", { length: 500 }),
  logoUrl: varchar("logoUrl", { length: 1000 }),
  sector: varchar("sector", { length: 100 }),
  size: mysqlEnum("size", ["pequena", "media", "grande"]),
  verified: boolean("verified").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompanyProfile = typeof companyProfiles.$inferSelect;
export type InsertCompanyProfile = typeof companyProfiles.$inferInsert;

/**
 * Programas de formação oferecidos pelas empresas
 */
export const programs = mysqlTable("programs", {
  id: int("id").autoincrement().primaryKey(),
  companyId: int("companyId").notNull().references(() => companyProfiles.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description").notNull(),
  programType: mysqlEnum("programType", ["curso", "bootcamp", "graduacao", "pos-graduacao", "workshop", "outro"]).notNull(),
  modality: mysqlEnum("modality", ["presencial", "remoto", "hibrido"]).notNull(),
  duration: varchar("duration", { length: 100 }),
  targetAudience: text("targetAudience"),
  requirements: text("requirements"),
  benefits: text("benefits"),
  tags: text("tags"), // JSON array de strings
  status: mysqlEnum("status", ["aberto", "encerrado", "em-breve"]).default("aberto").notNull(),
  applicationDeadline: timestamp("applicationDeadline"),
  startDate: timestamp("startDate"),
  endDate: timestamp("endDate"),
  editalUrl: varchar("editalUrl", { length: 1000 }),
  externalUrl: varchar("externalUrl", { length: 1000 }),
  vacancies: int("vacancies"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Program = typeof programs.$inferSelect;
export type InsertProgram = typeof programs.$inferInsert;

/**
 * Candidaturas de estudantes para programas
 */
export const applications = mysqlTable("applications", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => users.id, { onDelete: "cascade" }),
  programId: int("programId").notNull().references(() => programs.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["pendente", "em-analise", "aceito", "rejeitado", "cancelado"]).default("pendente").notNull(),
  coverLetter: text("coverLetter"),
  resumeUrl: varchar("resumeUrl", { length: 1000 }),
  notes: text("notes"),
  appliedAt: timestamp("appliedAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Application = typeof applications.$inferSelect;
export type InsertApplication = typeof applications.$inferInsert;

/**
 * Alertas enviados aos estudantes sobre programas compatíveis
 */
export const alerts = mysqlTable("alerts", {
  id: int("id").autoincrement().primaryKey(),
  studentId: int("studentId").notNull().references(() => users.id, { onDelete: "cascade" }),
  programId: int("programId").notNull().references(() => programs.id, { onDelete: "cascade" }),
  matchScore: int("matchScore"), // Score de 0-100 indicando compatibilidade
  reason: text("reason"), // Motivo do match
  read: boolean("read").default(false),
  sentAt: timestamp("sentAt").defaultNow().notNull(),
});

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = typeof alerts.$inferInsert;

/**
 * Categorias/Tags disponíveis para classificação
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  icon: varchar("icon", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;
