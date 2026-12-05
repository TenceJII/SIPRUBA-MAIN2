import React from "react";
import { Link, usePage } from "@inertiajs/react";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
} from "@/Components/ui/sidebar";
import {
    LayoutDashboard,
    Inbox,
    AlertCircle,
    CalendarDays,
    FileSignature,
    PenTool,
    ClipboardCheck,
    History,
    Building2,
    CalendarPlus,
    RotateCcw,
    User as UserIcon,
    LogOut,
    ShieldCheck,
} from "lucide-react";
import { PageProps } from "@/types";

export const adminNavigationItems = [
    { name: "Dashboard", to: "/home", icon: LayoutDashboard },
    { name: "Pengajuan Masuk", to: "/admin/pengajuan-masuk", icon: Inbox },
    {
        name: "Perlu Perbaikan",
        to: "/admin/perlu-perbaikan",
        icon: AlertCircle,
    },
    {
        name: "Jadwal Peminjaman",
        to: "/admin/jadwal-peminjaman",
        icon: CalendarDays,
    },
    {
        name: "Surat Disposisi",
        to: "/admin/surat-disposisi",
        icon: FileSignature,
    },
    {
        name: "Penandatangan Surat",
        to: "/admin/penandatangan-surat",
        icon: PenTool,
    },
    {
        name: "Pengembalian Masuk",
        to: "/admin/pengembalian",
        icon: ClipboardCheck,
    },
    {
        name: "Riwayat Aktivitas",
        to: "/admin/riwayat-aktivitas",
        icon: History,
    },
];

export const userNavigationItems = [
    { name: "Dashboard", to: "/home", icon: LayoutDashboard },
    { name: "Katalog Fasilitas", to: "/mahasiswa/katalog", icon: Building2 },
    { name: "Ajukan Peminjaman", to: "/mahasiswa/peminjaman/create", icon: CalendarPlus },
    { name: "Riwayat Peminjaman", to: "/mahasiswa/peminjaman", icon: History },
    { name: "Pengembalian", to: "/mahasiswa/pengembalian", icon: RotateCcw },
    { name: "Profil", to: "/profile", icon: UserIcon },
];

export function AppSidebar() {
    const { url } = usePage();
    const { auth } = usePage<PageProps>().props;
    const user = auth?.user;
    const isAdmin = user?.role === "admin";

    const currentNavigation = isAdmin
        ? adminNavigationItems
        : userNavigationItems;

    return (
        <Sidebar
            collapsible="none"
            className="sticky top-0 h-screen w-64 shrink-0 border-r bg-white z-30 hidden lg:block"
        >
            <SidebarHeader className="border-b px-6 py-4">
                <Link
                    href="/home"
                    className="flex items-center justify-between"
                >
                    <span className="text-xl font-bold font-kaisei tracking-wider text-black">
                        SIPRUBA
                    </span>
                    {isAdmin && (
                        <span className="flex items-center gap-1 rounded bg-black px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            <ShieldCheck className="h-3 w-3" />
                            Admin
                        </span>
                    )}
                </Link>
            </SidebarHeader>

            <SidebarContent className="px-3 py-4">
                <SidebarGroup>
                    <SidebarGroupLabel className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {isAdmin ? "Menu Admin" : "Menu Navigasi"}
                    </SidebarGroupLabel>
                    <SidebarGroupContent className="mt-2">
                        <SidebarMenu className="space-y-1">
                            {currentNavigation.map((item) => {
                                const Icon = item.icon;
                                const isActive =
                                    item.to === "/home"
                                        ? url === "/" ||
                                          url === "/home" ||
                                          url === "/dashboard"
                                        : item.to === "/mahasiswa/peminjaman"
                                          ? url === item.to
                                        : url.startsWith(item.to);
                                return (
                                    <SidebarMenuItem key={item.name}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isActive}
                                            className={`w-full justify-start rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                                                isActive
                                                    ? "bg-black text-white hover:bg-black hover:text-white"
                                                    : "text-gray-700 hover:bg-gray-100 hover:text-black"
                                            }`}
                                        >
                                            <Link
                                                href={item.to}
                                                className="flex items-center gap-3"
                                            >
                                                <Icon className="h-4 w-4 shrink-0" />
                                                <span>{item.name}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t p-4">
                {user ? (
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2 px-2 py-1 text-sm">
                            <UserIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                            <div className="flex flex-col truncate">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-medium truncate text-gray-900">
                                        {user.name}
                                    </span>
                                    {isAdmin && (
                                        <span className="rounded bg-gray-100 px-1 py-0.5 text-[9px] font-semibold text-gray-700">
                                            Admin
                                        </span>
                                    )}
                                </div>
                                <span className="text-xs text-muted-foreground truncate">
                                    {user.email}
                                </span>
                            </div>
                        </div>
                        <SidebarSeparator />
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild>
                                    <Link
                                        href="/profile"
                                        className="flex items-center gap-2 text-gray-700 hover:text-black"
                                    >
                                        <UserIcon className="h-4 w-4" />
                                        <span>Profil</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild>
                                    <Link
                                        href="/logout"
                                        method="post"
                                        as="button"
                                        className="flex w-full items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        <span>Keluar</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </div>
                ) : (
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild>
                                <Link
                                    href="/login"
                                    className="flex items-center gap-2 text-gray-700 hover:text-black"
                                >
                                    <UserIcon className="h-4 w-4" />
                                    <span>Masuk</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                )}
            </SidebarFooter>
        </Sidebar>
    );
}

export default AppSidebar;
