'use client';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from '@/lib/auth';
import { useFleet } from '@/lib/store-local';
import type { ModuleKey, PermissionAction, Permissions, Role } from '@/lib/permissions';
import { getRolePermissions, loadCustomRoles, loadOverrides, resetOverrides, saveCustomRoles, saveOverrides, type CustomRoleDef, type RoleMatrix } from '@/lib/permissions-store';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { MASTER_EMAIL, findUserByEmail, loadUsers, removeUser, upsertUser, type AppUser } from '@/lib/users-registry';

const BUILT_IN: { id: string; label: string }[] = [
  { id: 'admin', label: 'Administrador' },
  { id: 'gerente', label: 'Gerente de frota' },
  { id: 'financeiro', label: 'Financeiro' },
  { id: 'manutencao', label: 'Manutenção' },
  { id: 'motorista', label: 'Motorista' },
];

const MODULES: { id: ModuleKey; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'vehicles', label: 'Veículos' },
  { id: 'drivers', label: 'Motoristas' },
  { id: 'trips', label: 'Viagens' },
  { id: 'tracking', label: 'Rastreamento' },
  { id: 'checklists', label: 'Checklists' },
  { id: 'fuel', label: 'Combustível' },
  { id: 'maintenance', label: 'Manutenção' },
  { id: 'tires', label: 'Pneus' },
  { id: 'fines', label: 'Multas' },
  { id: 'documents', label: 'Documentos' },
  { id: 'expenses', label: 'Despesas' },
  { id: 'finance', label: 'Financeiro' },
  { id: 'wash', label: 'Lavagem' },
  { id: 'calendar', label: 'Calendário' },
  { id: 'reports', label: 'Relatórios' },
  { id: 'settings', label: 'Configurações' },
  { id: 'users', label: 'Usuários' },
];

const ACTIONS: { id: PermissionAction; label: string }[] = [
  { id: 'view', label: 'Ver' },
  { id: 'create', label: 'Criar' },
  { id: 'edit', label: 'Editar' },
  { id: 'delete', label: 'Excluir' },
  { id: 'approve', label: 'Aprovar' },
  { id: 'reject', label: 'Rejeitar' },
  { id: 'export', label: 'Exportar' },
  { id: 'admin', label: 'Admin' },
];

const ACCESS_TABS = [
  { id: 'admin', label: 'Dono da empresa', icon: '👑', desc: 'Acesso total à empresa: cadastros, aprovações, financeiro, usuários e configurações.' },
  { id: 'gerente', label: 'Gerente', icon: '🧭', desc: 'Opera a frota: viagens, aprovações, veículos, motoristas e relatórios.' },
  { id: 'financeiro', label: 'Financeiro', icon: '💰', desc: 'Aprova despesas, controla gastos e multas. Sem operação de campo.' },
  { id: 'motorista', label: 'Motorista', icon: '🧑‍✈️', desc: 'Só o próprio painel: viagens, abastecimentos e despesas dele. Vincule ao cadastro.' },
];

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'perfil';

function baseMatrix(customs: CustomRoleDef[]): RoleMatrix {
  const m: RoleMatrix = {};
  for (const r of BUILT_IN) m[r.id] = getRolePermissions(r.id as Role);
  for (const c of customs) m[c.id] = getRolePermissions('motorista');
  return m;
}

export default function Users() {
  const { session, refreshPermissions, previewAs, stopPreview } = useSession();
  const fleet = useFleet();
  useEffect(() => fleet.hydrate(), [fleet]);
  const [customs, setCustoms] = useState<CustomRoleDef[]>([]);
  const [role, setRole] = useState<string>('motorista');
  const [matrix, setMatrix] = useState<RoleMatrix>({});
  const [saved, setSaved] = useState(false);
  const [newName, setNewName] = useState('');
  const [copyFrom, setCopyFrom] = useState('motorista');
  const [delRoleId, setDelRoleId] = useState<string | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [uForm, setUForm] = useState({ name: '', email: '', driverId: '', password: '' });
  const [accTab, setAccTab] = useState('admin');
  const [delUserId, setDelUserId] = useState<string | null>(null);
  const [pwFor, setPwFor] = useState('');
  const [pwVal, setPwVal] = useState('');

  const allRoles = useMemo(() => [...BUILT_IN, ...customs.map((c) => ({ id: c.id, label: `${c.label} (personalizado)` }))], [customs]);
  const visibleUsers = useMemo(
    () => users.filter((u) => (u.companyId ?? 'local') === (session?.companyId ?? 'local')),
    [users, session?.companyId],
  );

  useEffect(() => {
    const cs = loadCustomRoles();
    setCustoms(cs);
    setMatrix(baseMatrix(cs));
    setUsers(loadUsers());
  }, []);

  if (session && !['admin', 'gerente', 'superadmin', 'custom'].includes(session.role)) {
    return <div className="card">Acesso restrito à gestão.</div>;
  }
  const canEdit = !session || session.role === 'admin' || session.role === 'superadmin';
  const previewing = session?.role === 'custom';

  const perms = (matrix[role] ?? {}) as Permissions;

  function toggle(mod: ModuleKey, action: PermissionAction) {
    if (!canEdit) return;
    setSaved(false);
    setMatrix((m) => {
      const cur = new Set(((m[role]?.[mod] ?? []) as PermissionAction[]));
      if (cur.has(action)) cur.delete(action);
      else cur.add(action);
      return { ...m, [role]: { ...m[role], [mod]: [...cur] } };
    });
  }

  function save() {
    saveOverrides(matrix);
    refreshPermissions();
    setSaved(true);
  }

  function applyPreset() {
    if (!canEdit) return;
    const base = getRolePermissions(role as Role);
    setMatrix((m) => ({ ...m, [role]: base }));
    const o = loadOverrides();
    o[role] = base;
    saveOverrides(o);
    refreshPermissions();
    setSaved(true);
  }

  function reset() {
    resetOverrides();
    setMatrix(baseMatrix(customs));
    refreshPermissions();
    setSaved(true);
  }

  function createRole() {
    if (!newName.trim()) return;
    const id = `custom-${slug(newName)}`;
    if (allRoles.some((r) => r.id === id)) return;
    const next = [...customs, { id, label: newName.trim() }];
    setCustoms(next);
    saveCustomRoles(next);
    setMatrix((m) => ({ ...m, [id]: JSON.parse(JSON.stringify(m[copyFrom] ?? {})) as Permissions }));
    setRole(id);
    setNewName('');
    setSaved(false);
  }

  function deleteRole(id: string) {
    const next = customs.filter((c) => c.id !== id);
    setCustoms(next);
    saveCustomRoles(next);
    const o = loadOverrides();
    delete o[id];
    saveOverrides(o);
    setMatrix((m) => {
      const copy = { ...m };
      delete copy[id];
      return copy;
    });
    if (role === id) setRole('motorista');
  }

  function createUser() {
    const email = uForm.email.trim().toLowerCase();
    if (uForm.name.trim().length < 3 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return;
    if (findUserByEmail(email)) return;
    if (accTab === 'motorista' && !uForm.driverId) return;
    const customDef = customs.find((c) => c.id === accTab);
    upsertUser({
      id: crypto.randomUUID(), name: uForm.name.trim(), email,
      role: (customDef ? 'custom' : accTab) as Role,
      customRoleId: customDef?.id,
      companyId: session?.companyId ?? 'local',
      driverId: accTab === 'motorista' && uForm.driverId ? uForm.driverId : undefined,
      password: uForm.password || undefined,
      active: true,
    });
    setUsers(loadUsers());
    setUForm({ name: '', email: '', driverId: '', password: '' });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Usuários, perfis e permissões</h1>
      {previewing && (
        <div className="card border-brand-500/40 bg-brand-600/10 text-sm">
          👁 Visualizando como <b>{session?.roleLabel}</b>. <button className="underline" onClick={stopPreview}>Voltar ao meu perfil</button>
        </div>
      )}

      {canEdit && (
        <div className="card space-y-2">
          <div className="font-semibold">🔑 Liberar acessos — escolha o cargo, crie o login e passe para a pessoa</div>
          <div className="flex flex-wrap gap-1">
            {ACCESS_TABS.map((t) => (
              <button key={t.id} onClick={() => setAccTab(t.id)} className={accTab === t.id ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'}>{t.icon} {t.label}</button>
            ))}
            {customs.map((c) => (
              <button key={c.id} onClick={() => setAccTab(c.id)} className={accTab === c.id ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-ghost px-3 py-1.5 text-xs'}>🧩 {c.label}</button>
            ))}
          </div>
          <p className="text-sm text-slate-400">{ACCESS_TABS.find((t) => t.id === accTab)?.desc ?? 'Perfil personalizado: permissões definidas na matriz abaixo.'}</p>
          <div className="grid gap-2 md:grid-cols-3">
            <input className="input" placeholder="Nome da pessoa" value={uForm.name} onChange={(e) => setUForm({ ...uForm, name: e.target.value })} />
            <input className="input" placeholder="E-mail de acesso" value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} />
            <input className="input" type="password" placeholder="Senha (opcional — vazio = sem senha)" value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} />
            {accTab === 'motorista' && (
              <select className="input md:col-span-3" value={uForm.driverId} onChange={(e) => setUForm({ ...uForm, driverId: e.target.value })}>
                <option value="">Vincular ao motorista… (obrigatório para ver os dados dele)</option>
                {fleet.drivers.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
              </select>
            )}
            <button className="btn-primary md:col-span-3" onClick={createUser}>＋ Criar acesso de {ACCESS_TABS.find((t) => t.id === accTab)?.label ?? 'perfil personalizado'}</button>
          </div>
          <ul className="space-y-1 text-sm">
            {visibleUsers.filter((u) => (u.customRoleId ?? u.role) === accTab).map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.03] p-2">
                <span className="flex-1"><b>{u.name}</b> · <span className="font-mono text-xs">{u.email}</span> · <span className="badge bg-white/10">{u.role === 'custom' ? (customs.find((c) => c.id === u.customRoleId)?.label ?? 'personalizado') : u.role}</span> {!u.active && <span className="badge bg-red-500/20 text-red-300">inativo</span>}</span>
                {u.email.toLowerCase() === MASTER_EMAIL.toLowerCase() ? <span className="badge bg-brand-600/20 text-white">mestre</span> : <button className="btn-ghost px-2 py-1 text-xs" onClick={() => { upsertUser({ ...u, active: !u.active }); setUsers(loadUsers()); }}>{u.active ? 'Desativar' : 'Ativar'}</button>}
                <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setPwFor(u.id)}>🔑 Senha</button>
                <button className="btn-ghost px-2 py-1 text-xs !border-red-500/40 text-red-300" onClick={() => setDelUserId(u.id)}>🗑</button>
              </li>
            ))}
          </ul>
          {pwFor && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white/[0.03] p-2">
              <span className="text-sm">Nova senha para <b>{visibleUsers.find((u) => u.id === pwFor)?.email}</b> (vazio = sem senha):</span>
              <input className="input max-w-xs" type="password" value={pwVal} onChange={(e) => setPwVal(e.target.value)} />
              <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => { const u = users.find((x) => x.id === pwFor); if (u) { upsertUser({ ...u, password: pwVal || undefined }); setUsers(loadUsers()); } setPwFor(''); setPwVal(''); }}>Salvar</button>
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => { setPwFor(''); setPwVal(''); }}>Cancelar</button>
            </div>
          )}
        </div>
      )}

      <div className="card text-sm text-slate-400">
        Crie perfis por função da empresa e ajuste o que cada um vê. Ajustes valem na hora. Use <b>Visualizar</b> para navegar como o perfil antes de liberar.
      </div>
      {canEdit && (
        <div className="card space-y-2">
          <div className="font-semibold">Novo perfil personalizado</div>
          <div className="grid gap-2 md:grid-cols-3">
            <input className="input" placeholder="Nome do perfil" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <select className="input" value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)} title="Copiar permissões de">
              {allRoles.map((r) => <option key={r.id} value={r.id}>Copiar de: {r.label}</option>)}
            </select>
            <button className="btn-primary" onClick={createRole}>＋ Criar perfil</button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {allRoles.map((r) => (
          <button key={r.id} onClick={() => setRole(r.id)} className={role === r.id ? 'btn-primary px-3' : 'btn-ghost px-3'}>{r.label}</button>
        ))}
      </div>
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Editando: {allRoles.find((r) => r.id === role)?.label}</span>
          <span className="flex-1" />
          {isCustom(role) && canEdit && <button className="btn-ghost px-3 py-1.5 text-xs !border-red-500/40 text-red-300" onClick={() => setDelRoleId(role)}>Apagar perfil</button>}
          <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!canEdit} onClick={applyPreset} title="Volta este cargo às permissões padrão">Pré-definido</button>
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => previewAs(allRoles.find((r) => r.id === role)?.label ?? role, perms)}>👁 Visualizar</button>
          <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!canEdit} onClick={reset}>Restaurar padrão</button>
          <button className="btn-primary px-4 py-1.5 text-xs" disabled={!canEdit} onClick={save}>Salvar{saved ? ' ✓' : ''}</button>
        </div>
        {MODULES.map((mod) => (
          <div key={mod.id} className="rounded-xl bg-white/[0.03] p-2">
            <div className="mb-1 text-sm font-semibold">{mod.label}</div>
            <div className="flex flex-wrap gap-1">
              {ACTIONS.map((a) => {
                const on = ((perms[mod.id] ?? []) as PermissionAction[]).includes(a.id);
                return (
                  <button
                    key={a.id}
                    disabled={!canEdit}
                    onClick={() => toggle(mod.id, a.id)}
                    className={on ? 'btn-primary px-2.5 py-1 text-[11px]' : 'btn-ghost px-2.5 py-1 text-[11px] opacity-60'}
                    title={`${a.label} em ${mod.label}`}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <ConfirmDelete
        open={delRoleId !== null}
        itemName={delRoleId ? `o perfil "${customs.find((c) => c.id === delRoleId)?.label}"` : 'este perfil'}
        onCancel={() => setDelRoleId(null)}
        onConfirm={() => {
          if (delRoleId) deleteRole(delRoleId);
          setDelRoleId(null);
        }}
      />
      <ConfirmDelete
        open={delUserId !== null}
        itemName={delUserId ? `o acesso de ${visibleUsers.find((u) => u.id === delUserId)?.email}` : 'este acesso'}
        onCancel={() => setDelUserId(null)}
        onConfirm={() => {
          if (delUserId) {
            const u = visibleUsers.find((x) => x.id === delUserId);
            if (u && u.email !== session?.email && u.email.toLowerCase() !== MASTER_EMAIL.toLowerCase()) {
              removeUser(delUserId);
              setUsers(loadUsers());
            }
          }
          setDelUserId(null);
        }}
      />
    </div>
  );

  function isCustom(id: string) {
    return id.startsWith('custom-');
  }
}
