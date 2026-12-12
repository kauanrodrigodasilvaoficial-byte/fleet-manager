// Cadastro de empresas (modo local). No Supabase o canônico é a tabela companies;
// aqui cada empresa tem dados isolados por chave de armazenamento.
export interface CompanyProfile {
  id: string;
  name: string;
  cnpj: string;
}

const KEY = 'fleet.companies.v1';
export const SEED_COMPANY_ID = 'local';

export const COMPANY_NAME = process.env.NEXT_PUBLIC_COMPANY_NAME ?? 'RIGOR';

const SEED: CompanyProfile[] = [{ id: SEED_COMPANY_ID, name: COMPANY_NAME, cnpj: '' }];

export function loadCompanies(): CompanyProfile[] {
  try {
    if (typeof window === 'undefined') return [...SEED];
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(SEED));
      return [...SEED];
    }
    const arr = JSON.parse(raw) as CompanyProfile[];
    return Array.isArray(arr) && arr.length ? migrateLegacyName(arr) : [...SEED];
  } catch {
    return [...SEED];
  }
}

/** Troca o nome padrão antigo ("Transportadora Modelo") por RIGOR em bases locais já criadas. */
function migrateLegacyName(list: CompanyProfile[]): CompanyProfile[] {
  let changed = false;
  const out = list.map((c) => {
    if (c.name === 'Transportadora Modelo') {
      changed = true;
      return { ...c, name: COMPANY_NAME };
    }
    return c;
  });
  if (changed) {
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch (e) {}
  }
  return out;
}

export function saveCompanies(list: CompanyProfile[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/** Empresa ativa = a da sessão (superadmin escolhe no portal). */
export function getActiveCompanyId(): string {
  try {
    if (typeof window === 'undefined') return SEED_COMPANY_ID;
    const raw = localStorage.getItem('fleet.session.v1');
    if (!raw) return SEED_COMPANY_ID;
    const s = JSON.parse(raw) as { companyId?: string };
    return s.companyId ?? SEED_COMPANY_ID;
  } catch {
    return SEED_COMPANY_ID;
  }
}

export function getCompany(): CompanyProfile {
  const list = loadCompanies();
  return list.find((c) => c.id === getActiveCompanyId()) ?? list[0] ?? { id: SEED_COMPANY_ID, name: COMPANY_NAME, cnpj: '' };
}

/** Atualiza nome/CNPJ da empresa ativa (preserva o id). */
export function setCompany(c: { name: string; cnpj: string }): void {
  const list = loadCompanies();
  const id = getActiveCompanyId();
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) list[i] = { ...list[i], name: c.name, cnpj: c.cnpj };
  else list.push({ id, name: c.name, cnpj: c.cnpj });
  saveCompanies(list);
}

export function addCompany(name: string, cnpj: string): CompanyProfile {
  const list = loadCompanies();
  const c: CompanyProfile = { id: crypto.randomUUID(), name: name.trim(), cnpj: cnpj.trim() };
  list.push(c);
  saveCompanies(list);
  return c;
}
