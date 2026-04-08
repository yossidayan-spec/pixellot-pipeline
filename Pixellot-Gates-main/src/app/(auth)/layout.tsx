export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-pixellot-navy via-pixellot-blue to-pixellot-blue-light flex items-center justify-center p-4">
      {children}
    </div>
  );
}
