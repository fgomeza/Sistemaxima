import 'server-only';
import { getInviteStatus } from '../queries/auth';
import { listQuotesWithTotals } from './quotes';
import { getClient, getCompany, getPerson, getRole, listClients, listEmployments, listJobs, listPeople } from '../queries/core';

// S-011 clients. Q3.4: one client per site for now.
export async function getClientsView(search?: string) {
  return { clients: await listClients({ search: search?.slice(0, 100) }) };
}

export async function getClientView(id: string) {
  const client = await getClient(id);
  if (!client) return null;
  const [jobs, quotes] = await Promise.all([listJobs({ clientId: id }), listQuotesWithTotals({ clientId: id })]);
  return { client, jobs, quotes };
}

// S-013
export async function getPeopleView() {
  const [people, employments] = await Promise.all([listPeople(), listEmployments()]);
  return { people, employments };
}

export async function getPersonView(id: string) {
  const person = await getPerson(id);
  if (!person) return null;
  const [employments, role, inviteStatus] = await Promise.all([
    listEmployments(id),
    getRole(person.auth_user_id),
    getInviteStatus(person.auth_user_id),
  ]);
  return { person, employments, role, inviteStatus };
}

// S-003: the company has a single row, which may not exist yet.
export async function getCompanyView() {
  return { company: await getCompany() };
}

export type ClientsView = Awaited<ReturnType<typeof getClientsView>>;
export type ClientView = NonNullable<Awaited<ReturnType<typeof getClientView>>>;
export type PeopleView = Awaited<ReturnType<typeof getPeopleView>>;
export type PersonView = NonNullable<Awaited<ReturnType<typeof getPersonView>>>;
export type CompanyView = Awaited<ReturnType<typeof getCompanyView>>;
