import MaintenanceGate from "@/components/MaintenanceGate";

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MaintenanceGate allowStaff>{children}</MaintenanceGate>;
}