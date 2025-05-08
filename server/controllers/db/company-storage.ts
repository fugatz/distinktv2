import { eq, and, inArray } from "drizzle-orm";
import { companies, type Company, type InsertCompany, companyMembers, type CompanyMember, type InsertCompanyMember, users } from "@shared/schema";
import { db } from "../../services/supabase";

// Company methods
export async function getCompany(id: number): Promise<Company | undefined> {
  const [company] = await db.select().from(companies).where(eq(companies.id, id));
  return company;
}

export async function getCompanyByName(name: string): Promise<Company | undefined> {
  const [company] = await db.select().from(companies).where(eq(companies.name, name));
  return company;
}

export async function getUserCompanies(userId: number): Promise<Company[]> {
  const memberRecords = await db.select({
    companyId: companyMembers.companyId
  })
  .from(companyMembers)
  .where(eq(companyMembers.userId, userId));
  
  if (memberRecords.length === 0) {
    return [];
  }
  
  const companyIds = memberRecords.map(record => record.companyId);
  
  const companyData = await db.select()
    .from(companies)
    .where(
      companyIds.length === 1 
        ? eq(companies.id, companyIds[0]) 
        : inArray(companies.id, companyIds)
    );
  
  return companyData;
}

export async function getAllCompanies(): Promise<Company[]> {
  return db.select().from(companies);
}

export async function createCompany(company: InsertCompany): Promise<Company> {
  const [createdCompany] = await db.insert(companies)
    .values(company)
    .returning();
  
  return createdCompany;
}

export async function updateCompany(id: number, companyData: Partial<Company>): Promise<Company> {
  const [updatedCompany] = await db.update(companies)
    .set(companyData)
    .where(eq(companies.id, id))
    .returning();
  
  return updatedCompany;
}

// Company Member methods
export async function getCompanyMembers(companyId: number): Promise<(CompanyMember & { user: { id: number, name: string, email: string, profileImageUrl: string | null } })[]> {
  return db.select({
    ...companyMembers,
    user: {
      id: users.id,
      name: users.name,
      email: users.email,
      profileImageUrl: users.profileImageUrl
    }
  })
  .from(companyMembers)
  .innerJoin(users, eq(users.id, companyMembers.userId))
  .where(eq(companyMembers.companyId, companyId));
}

export async function getCompanyMember(id: number): Promise<CompanyMember | undefined> {
  const [member] = await db.select()
    .from(companyMembers)
    .where(eq(companyMembers.id, id));
  
  return member;
}

export async function getUserCompanyMemberships(userId: number): Promise<(CompanyMember & { company: Company })[]> {
  return db.select({
    ...companyMembers,
    company: companies
  })
  .from(companyMembers)
  .innerJoin(companies, eq(companies.id, companyMembers.companyId))
  .where(eq(companyMembers.userId, userId));
}

export async function createCompanyMember(member: InsertCompanyMember): Promise<CompanyMember> {
  const [createdMember] = await db.insert(companyMembers)
    .values(member)
    .returning();
  
  return createdMember;
}

export async function updateCompanyMember(id: number, memberData: Partial<CompanyMember>): Promise<CompanyMember> {
  const [updatedMember] = await db.update(companyMembers)
    .set(memberData)
    .where(eq(companyMembers.id, id))
    .returning();
  
  return updatedMember;
}

export async function removeCompanyMember(id: number): Promise<void> {
  await db.delete(companyMembers)
    .where(eq(companyMembers.id, id));
}