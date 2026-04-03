// src/components/Layout.jsx
import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    FilePlus,
    BarChart3,
    Settings,
    LogOut,
    Menu,
    X,
    Heart,
    ChevronRight,
    Users,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Layout({ children }) {
    const { user, userRole, logout } = useAuth();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    // Base navigation
    const baseNav = [];
    
    // Determine modules
    let modules = [];
    const isMaster = userRole === 'master_admin' || userRole === 'admin' || user?.email === 'ask4coders@gmail.com';
    if (isMaster) {
        modules = ['company', 'school', 'college', 'travel'];
    } else {
        try {
            modules = typeof user?.module_access === 'string' ? JSON.parse(user.module_access) : (user?.module_access || []);
        } catch(e) {}
    }

    if (modules.includes('company')) baseNav.push({ to: '/dashboard/company', label: 'Company Board', icon: LayoutDashboard });
    if (modules.includes('school')) baseNav.push({ to: '/dashboard/school', label: 'School Board', icon: LayoutDashboard });
    if (modules.includes('college')) baseNav.push({ to: '/dashboard/college', label: 'College Board', icon: LayoutDashboard });
    if (modules.includes('travel')) baseNav.push({ to: '/dashboard/travel', label: 'Travel Board', icon: LayoutDashboard });

    // Reports and settings can remain
    baseNav.push({ to: '/reports', label: 'Reports', icon: BarChart3 });
    baseNav.push({ to: '/settings', label: 'Settings', icon: Settings });

    const navItems = baseNav;

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const displayName = user?.displayName || user?.email?.split('@')[0] || 'User';

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            {/* Sidebar Overlay (mobile) */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/40 z-20 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed lg:static top-0 left-0 h-full z-30 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
            >
                {/* Logo */}
                <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
                            <Heart className="w-4 h-4 text-white" strokeWidth={2.5} />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900 font-heading leading-tight">Life Care</p>
                            <p className="text-xs text-slate-500 leading-tight">Medical Center</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden text-slate-400 hover:text-slate-600"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map(({ to, label, icon: Icon }) => (
                        <NavLink
                            key={to}
                            to={to}
                            className={({ isActive }) =>
                                isActive ? 'sidebar-link-active' : 'sidebar-link'
                            }
                            onClick={() => setSidebarOpen(false)}
                        >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                            <span>{label}</span>
                            <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-30" />
                        </NavLink>
                    ))}
                    {isMaster && (
                        <NavLink
                            to="/users"
                            className={({ isActive }) =>
                                isActive ? 'sidebar-link-active' : 'sidebar-link'
                            }
                            onClick={() => setSidebarOpen(false)}
                        >
                            <Users className="w-4 h-4 flex-shrink-0" />
                            <span>User Management</span>
                            <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-30" />
                        </NavLink>
                    )}
                </nav>

                {/* User Info + Logout */}
                <div className="p-4 border-t border-slate-100">
                    <div className="flex items-center gap-3 mb-3 px-2">
                        <div className="w-8 h-8 bg-teal-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-teal-700 text-sm font-semibold">
                                {displayName.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">{displayName}</p>
                            <p className="text-xs text-slate-400 capitalize">{userRole || 'staff'}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                    >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">
                {/* Top Bar (mobile) */}
                <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-3">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="text-slate-500 hover:text-slate-700"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="w-6 h-6 bg-teal-600 rounded flex items-center justify-center">
                            <Heart className="w-3.5 h-3.5 text-white" />
                        </div>
                        <span className="font-semibold text-slate-800 text-sm">Life Care Medical</span>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    );
}
