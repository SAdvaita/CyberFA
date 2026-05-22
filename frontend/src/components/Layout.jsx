import Sidebar from './Sidebar';

const Layout = ({ children, user, onLogout }) => {
  return (
    <div className="flex min-h-screen bg-cyber-darker">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 ml-64 p-6 overflow-y-auto min-h-screen">
        {/* Subtle background grid effect */}
        <div className="fixed inset-0 ml-64 pointer-events-none z-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(6, 182, 212, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(6, 182, 212, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px'
          }}
        />
        <div className="relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
