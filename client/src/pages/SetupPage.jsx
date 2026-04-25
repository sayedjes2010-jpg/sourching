import React, { useState } from 'react';
import { Package, ExternalLink, CheckCircle, Copy, Check } from 'lucide-react';

const Step = ({ num, title, children }) => (
  <div className="flex gap-4">
    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-bold flex items-center justify-center mt-0.5">
      {num}
    </div>
    <div className="flex-1 pb-6 border-b border-slate-100 last:border-0">
      <p className="font-semibold text-slate-800 mb-2">{title}</p>
      {children}
    </div>
  </div>
);

const Code = ({ children }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(children);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="relative group">
      <pre className="bg-slate-900 text-green-400 text-xs rounded-lg p-3 overflow-x-auto pr-10 leading-relaxed">
        {children}
      </pre>
      <button onClick={copy}
        className="absolute top-2 right-2 p-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 opacity-0 group-hover:opacity-100 transition-all">
        {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
      </button>
    </div>
  );
};

const envContent = `# Paste your Supabase project values below
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here

SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

PORT=5000
NODE_ENV=development`;

const adminSQL = `UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your@email.com';`;

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-primary-600/30">
            <Package size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">PSM Setup</h1>
          <p className="text-slate-400 mt-1 text-sm">Product Sourcing Management — First-time configuration</p>
        </div>

        {/* Alert */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 mb-6 flex items-start gap-3">
          <span className="text-amber-400 text-lg flex-shrink-0 mt-0.5">⚠️</span>
          <div>
            <p className="text-amber-300 font-semibold text-sm">Supabase credentials not configured</p>
            <p className="text-amber-400/80 text-xs mt-1">
              The app is running but cannot connect to the database. Follow the steps below to complete setup.
            </p>
          </div>
        </div>

        {/* Steps */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm space-y-0">
          <Step num="1" title="Create a free Supabase project">
            <p className="text-sm text-slate-400 mb-2">Go to supabase.com and create a new project. It's free.</p>
            <a href="https://supabase.com/dashboard/new" target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary-400 hover:text-primary-300 underline">
              Open Supabase Dashboard <ExternalLink size={13} />
            </a>
          </Step>

          <Step num="2" title="Copy your project credentials">
            <p className="text-sm text-slate-400 mb-2">
              In your project: <b className="text-slate-300">Settings → API</b> — copy the Project URL and <code className="bg-slate-700 px-1 rounded text-xs">anon</code> key.
            </p>
          </Step>

          <Step num="3" title="Edit the .env file">
            <p className="text-sm text-slate-400 mb-2">
              Open <code className="bg-slate-700 px-1.5 py-0.5 rounded text-xs text-green-400">.env</code> in the project root and fill in your values:
            </p>
            <Code>{envContent}</Code>
            <p className="text-xs text-slate-500 mt-2">
              File location: <code className="text-slate-400">d:\Product Sourcing Management\.env</code>
            </p>
          </Step>

          <Step num="4" title="Run the database schema">
            <p className="text-sm text-slate-400 mb-2">
              In Supabase → <b className="text-slate-300">SQL Editor</b>, run these files in order:
            </p>
            <ol className="space-y-1 text-sm text-slate-400 list-decimal list-inside">
              <li><code className="bg-slate-700 px-1 rounded text-xs text-green-400">database/schema.sql</code></li>
              <li><code className="bg-slate-700 px-1 rounded text-xs text-green-400">database/rls_policies.sql</code></li>
              <li><code className="bg-slate-700 px-1 rounded text-xs text-green-400">database/schema_v2.sql</code></li>
              <li><code className="bg-slate-700 px-1 rounded text-xs text-green-400">database/rls_policies_v2.sql</code></li>
              <li><code className="bg-slate-700 px-1 rounded text-xs text-slate-500">database/seed.sql</code> <span className="text-xs">(optional sample data)</span></li>
            </ol>
          </Step>

          <Step num="5" title="Create your first user">
            <p className="text-sm text-slate-400 mb-2">
              In Supabase → <b className="text-slate-300">Authentication → Users → Invite user</b>. Then run this SQL to make them admin:
            </p>
            <Code>{adminSQL}</Code>
          </Step>

          <Step num="6" title="Restart the dev server">
            <p className="text-sm text-slate-400 mb-2">After saving <code className="bg-slate-700 px-1 rounded text-xs text-green-400">.env</code>, restart:</p>
            <Code>{`npm run dev`}</Code>
            <p className="text-xs text-slate-500 mt-2">Vite hot-reloads most changes, but environment variables require a full restart.</p>
          </Step>
        </div>

        <p className="text-center text-xs text-slate-600 mt-6">
          Need help? See <code className="text-slate-500">SETUP.md</code> in the project root.
        </p>
      </div>
    </div>
  );
}
