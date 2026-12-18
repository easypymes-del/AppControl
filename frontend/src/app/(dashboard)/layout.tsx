"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckSquare,
  KeyRound,
  LogOut,
  Server,
  Settings,
  X,
} from "lucide-react";
import { AuthContext } from "@/components/AuthContext";
import { api, clearToken, getToken } from "@/lib/api";
import type { User } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Estado general", icon: Activity, adminOnly: false },
  { href: "/hosts", label: "Servidores y Nodos", icon: Server, adminOnly: false },
  { href: "/checks", label: "Chequeos", icon: CheckSquare, adminOnly: false },
  { href: "/incidents", label: "Incidentes y Alertas", icon: AlertTriangle, adminOnly: false },
  { href: "/settings", label: "Configuración y Roles", icon: Settings, adminOnly: true },
];

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  operator: "Operador",
  viewer: "Lectura",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [showPwModal, setShowPwModal] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => {
        clearToken();
        router.replace("/login");
      });
  }, [router]);

  function handleLogout() {
    clearToken();
    router.replace("/login");
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    try {
      await api.changePassword(currentPw, newPw);
      setCurrentPw("");
      setNewPw("");
      setPwMsg("Contraseña actualizada correctamente.");
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : "No se pudo cambiar la contraseña");
    }
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slatex-100 text-sm text-slate-600">
        Cargando consola de control...
      </div>
    );
  }

  const isAdmin = user.role === "admin";
  const canOperate = user.role === "admin" || user.role === "operator";

  return (
    <AuthContext.Provider value={{ user, isAdmin, canOperate }}>
      <div className="flex min-h-screen flex-row">
        <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col justify-between overflow-y-auto bg-slatex-900 text-slate-200 md:w-64">
          <div>
            <div className="flex min-h-20 items-center justify-center border-b border-slate-800 px-2 py-4 md:justify-start md:gap-3 md:px-4">
              <img src="/app-control-icon.png" alt="" className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="hidden min-w-0 md:block">
                <div className="text-sm font-semibold leading-tight text-white">Easy PyMEs</div>
                <div className="text-xs font-medium text-orange-400">App Control</div>
              </div>
            </div>

            <nav aria-label="Menú principal" className="space-y-1 px-2 py-3 md:p-3">
              {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    title={item.label}
                    className={`flex min-h-11 items-center justify-center rounded-md px-2 py-2 text-sm font-medium transition-colors md:justify-start md:gap-3 md:px-3 ${
                      active
                        ? "bg-cobalt-600 text-white"
                        : "text-slate-300 hover:bg-slatex-800 hover:text-white"
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5 shrink-0 md:h-4 md:w-4" />
                    <span className="hidden md:inline">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-slate-800 px-2 py-3 md:p-4">
            <div className="flex flex-col items-center gap-2 md:flex-row md:justify-between">
              <div className="hidden min-w-0 md:block">
                <div className="text-sm font-medium text-white">{user.username}</div>
                <div className="text-xs text-slate-400">{ROLE_LABELS[user.role] || user.role}</div>
              </div>
              <div className="flex flex-col items-center gap-1 md:flex-row">
                <button
                  onClick={() => {
                    setPwMsg(null);
                    setPwErr(null);
                    setShowPwModal(true);
                  }}
                  title="Cambiar mi contraseña"
                  aria-label="Cambiar mi contraseña"
                  className="rounded p-2.5 text-slate-400 hover:bg-slatex-800 hover:text-white md:p-1.5"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
                <button
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  className="rounded p-2.5 text-slate-400 hover:bg-slatex-800 hover:text-white md:p-1.5"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden p-3 sm:p-5 md:p-8">{children}</main>
      </div>

      {showPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-lg border border-slate-300 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Cambiar mi contraseña</h2>
              <button
                onClick={() => setShowPwModal(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {pwMsg && (
              <div className="mb-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {pwMsg}
              </div>
            )}
            {pwErr && (
              <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {pwErr}
              </div>
            )}
            <form onSubmit={handleChangePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Contraseña actual</label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nueva contraseña (mín. 6)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPwModal(false)}
                  className="rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="rounded bg-cobalt-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-cobalt-700"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}
