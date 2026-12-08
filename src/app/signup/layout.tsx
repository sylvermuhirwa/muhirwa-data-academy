import MaintenanceGate from "@/components/MaintenanceGate";

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MaintenanceGate>{children}</MaintenanceGate>;
}