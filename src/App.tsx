/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, type FormEvent } from 'react';
import { auth, db } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Project, ProjectStatus, UserProfile } from './types';
import { ProjectService } from './lib/projectService';
import { 
  LayoutDashboard, 
  Plus, 
  LogOut, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search,
  Filter,
  Package,
  Ruler,
  Palette,
  ChevronRight,
  ClipboardCheck,
  User as UserIcon,
  LogOut as LogOutIcon,
  HardHat
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [view, setView] = useState<'dashboard' | 'create' | 'detail'>('dashboard');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'Todos'>('Todos');

  useEffect(() => {
    ProjectService.testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Sync user profile
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (!userDoc.exists()) {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || '',
            role: 'technician' // Default role
          };
          await setDoc(userDocRef, newProfile);
          setUserProfile(newProfile);
        } else {
          setUserProfile(userDoc.data() as UserProfile);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = ProjectService.subscribeToProjects((data) => {
        setProjects(data);
      });
      return () => unsubscribe();
    }
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login Error", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setView('dashboard');
  };

  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.address?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'Todos' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F5F5F0]">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <HardHat className="w-8 h-8 text-[#5A5A40]" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F5F5F0] p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm border border-[#E4E3E0]"
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-[#F5F5F0] rounded-2xl flex items-center justify-center">
              <ClipboardCheck className="w-8 h-8 text-[#5A5A40]" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-center text-[#1a1a1a] mb-2 font-serif">Renara Conferência</h1>
          <p className="text-center text-[#5A5A40] mb-8 font-mono text-sm uppercase tracking-wider">Conferência Técnica de Projetos</p>
          <button 
            onClick={handleLogin}
            className="w-full bg-[#5A5A40] text-white py-3 rounded-xl font-medium shadow-sm hover:bg-[#4a4a30] transition-colors flex items-center justify-center gap-2"
          >
            Entrar com Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans selection:bg-[#5A5A40]/10">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E3E0] px-4 md:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('dashboard')}>
          <div className="w-10 h-10 bg-[#5A5A40] rounded-xl flex items-center justify-center">
            <ClipboardCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold font-serif leading-tight">Renara Conferência</h1>
            <p className="text-[10px] uppercase tracking-tighter text-[#5A5A40] font-mono">Sistema de Conferência</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex flex-col items-end">
            <span className="text-sm font-medium">{user.displayName}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#5A5A40] font-mono">{userProfile?.role}</span>
          </div>
          <div className="w-10 h-10 bg-[#E4E3E0] rounded-full overflow-hidden border border-[#5A5A40]/10">
            {user.photoURL ? <img src={user.photoURL} alt={user.displayName || ''} className="w-full h-full object-cover" /> : <UserIcon className="w-full h-full p-2 text-[#5A5A40]" />}
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-[#5A5A40] hover:bg-[#E4E3E0] rounded-lg transition-colors"
          >
            <LogOutIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-serif italic text-[#141414]">Projetos</h2>
                  <p className="text-sm text-[#5A5A40] mt-1 font-mono uppercase tracking-widest">Acompanhamento de Conferências</p>
                </div>
                <button 
                  onClick={() => setView('create')}
                  className="bg-[#5A5A40] text-white px-6 py-3 rounded-xl font-medium shadow-sm hover:shadow-md hover:bg-[#4a4a30] transition-all flex items-center justify-center gap-2 group w-full md:w-auto"
                >
                  <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                  Novo Projeto
                </button>
              </div>

              {/* Filters */}
              <div className="flex flex-col md:flex-row gap-4 bg-white p-2 rounded-2xl border border-[#E4E3E0] shadow-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#5A5A40]/40" />
                  <input 
                    type="text" 
                    placeholder="Buscar cliente ou endereço..." 
                    className="w-full pl-12 pr-4 py-3 bg-[#F5F5F0] rounded-xl outline-none focus:ring-2 ring-[#5A5A40]/20 transition-all text-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
                  {(['Todos', ...Object.values(ProjectStatus)] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all uppercase tracking-wider font-mono",
                        statusFilter === status 
                          ? "bg-[#5A5A40] text-white shadow-sm" 
                          : "bg-transparent text-[#5A5A40] hover:bg-[#F5F5F0]"
                      )}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Project Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProjects.map((project) => (
                  <ProjectCard 
                    key={project.id} 
                    project={project} 
                    onClick={() => {
                      setSelectedProject(project);
                      setView('detail');
                    }}
                  />
                ))}
                {filteredProjects.length === 0 && (
                  <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-[#E4E3E0]">
                    <Package className="w-12 h-12 text-[#E4E3E0] mx-auto mb-4" />
                    <p className="text-[#5A5A40] font-serif italic text-lg">Nenhum projeto encontrado</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'create' && (
            <motion.div 
              key="create"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto"
            >
              <ProjectForm 
                onCancel={() => setView('dashboard')} 
                user={user}
                onSuccess={() => setView('dashboard')}
              />
            </motion.div>
          )}

          {view === 'detail' && selectedProject && (
            <motion.div 
              key="detail"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <ProjectDetail 
                project={selectedProject} 
                userProfile={userProfile}
                onBack={() => {
                  setView('dashboard');
                  setSelectedProject(null);
                }}
                onUpdate={(updated) => {
                  setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
                  setSelectedProject(updated);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void; key?: string }) {
  const getStatusInfo = (status: ProjectStatus) => {
    switch (status) {
      case ProjectStatus.CONCLUIDO: return { color: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle2 };
      case ProjectStatus.EM_CONFERENCIA: return { color: 'bg-amber-50 text-amber-700 border-amber-100', icon: Clock };
      case ProjectStatus.PROBLEMA: return { color: 'bg-rose-50 text-rose-700 border-rose-100', icon: AlertCircle };
      default: return { color: 'bg-slate-50 text-slate-700 border-slate-100', icon: ClipboardCheck };
    }
  };

  const statusInfo = getStatusInfo(project.status);
  const StatusIcon = statusInfo.icon;

  return (
    <motion.div 
      layoutId={project.id}
      onClick={onClick}
      whileHover={{ y: -4 }}
      className="bg-white p-6 rounded-3xl border border-[#E4E3E0] shadow-sm hover:shadow-md transition-all cursor-pointer group"
    >
      <div className="flex justify-between items-start mb-4">
        <div className={cn("px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border flex items-center gap-1.5", statusInfo.color)}>
          <StatusIcon className="w-3 h-3" />
          {project.status}
        </div>
        <div className="text-[10px] text-[#5A5A40] font-mono whitespace-nowrap">
          {project.createdAt?.toDate && format(project.createdAt.toDate(), 'dd MMM', { locale: ptBR })}
        </div>
      </div>
      
      <h3 className="text-xl font-serif font-bold text-[#1a1a1a] group-hover:text-[#5A5A40] transition-colors mb-2">{project.name}</h3>
      <p className="text-sm text-[#5A5A40] line-clamp-1 mb-4 flex items-center gap-2">
        <Search className="w-3 h-3 flex-shrink-0 opacity-40" />
        {project.address || 'Sem endereço'}
      </p>

      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#F5F5F0]">
        <div className="space-y-1">
          <p className="text-[9px] uppercase tracking-tighter text-[#5A5A40]/60 font-mono">Técnico</p>
          <p className="text-xs font-medium truncate">{project.technicianName || '—'}</p>
        </div>
        <div className="space-y-1 text-right">
          <p className="text-[9px] uppercase tracking-tighter text-[#5A5A40]/60 font-mono">Progresso</p>
          <div className="flex items-center justify-end gap-2">
            <div className="flex -space-x-1">
               {project.measurements?.status === 'Confirmado' && <Ruler className="w-4 h-4 p-0.5 bg-emerald-100 text-emerald-600 rounded" />}
               {project.hardware?.confirmed && <Package className="w-4 h-4 p-0.5 bg-sky-100 text-sky-600 rounded" />}
               {project.contract?.confirmed && <ClipboardCheck className="w-4 h-4 p-0.5 bg-slate-100 text-slate-600 rounded" />}
               {project.mdf?.colorConfirmed && <Palette className="w-4 h-4 p-0.5 bg-amber-100 text-amber-600 rounded" />}
               {project.notes?.confirmed && <AlertCircle className="w-4 h-4 p-0.5 bg-rose-100 text-rose-600 rounded" />}
            </div>
            <ChevronRight className="w-4 h-4 text-[#E4E3E0]" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ProjectForm({ onCancel, user, onSuccess }: { onCancel: () => void, user: User, onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    notes: ''
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    
    setLoading(true);
    setError(null);
    try {
      await ProjectService.createProject({
        name: formData.name,
        address: formData.address,
        notes: { details: formData.notes },
        status: ProjectStatus.PENDENTE,
        technicianId: user.uid,
        technicianName: user.displayName || 'Técnico',
        measurements: { status: 'Pendente' as any }
      });
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setError("Erro ao cadastrar. Verifique sua conexão ou permissões.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-3xl border border-[#E4E3E0] shadow-sm">
       <h2 className="text-2xl font-serif italic mb-6">Iniciar Novo Projeto</h2>
       <form onSubmit={handleSubmit} className="space-y-6">
         {error && (
           <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 text-xs rounded-xl flex items-center gap-2">
             <AlertCircle className="w-4 h-4" />
             {error}
           </div>
         )}
         <div className="space-y-2">
           <label className="text-[11px] font-mono uppercase tracking-widest text-[#5A5A40]">Cliente / Obra</label>
           <input 
             autoFocus
             required
             value={formData.name}
             onChange={e => setFormData({...formData, name: e.target.value})}
             placeholder="Ex: Apartamento 402 - Silva"
             className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl outline-none focus:ring-2 ring-[#5A5A40]/20 transition-all text-sm"
           />
         </div>
         <div className="space-y-2">
           <label className="text-[11px] font-mono uppercase tracking-widest text-[#5A5A40]">Endereço</label>
           <input 
             value={formData.address}
             onChange={e => setFormData({...formData, address: e.target.value})}
             placeholder="Rua, número, bairro..."
             className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl outline-none focus:ring-2 ring-[#5A5A40]/20 transition-all text-sm"
           />
         </div>
         <div className="space-y-2">
           <label className="text-[11px] font-mono uppercase tracking-widest text-[#5A5A40]">Observações Iniciais</label>
           <textarea 
             value={formData.notes}
             onChange={e => setFormData({...formData, notes: e.target.value})}
             rows={3}
             placeholder="Destaques do projeto SketchUp..."
             className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl outline-none focus:ring-2 ring-[#5A5A40]/20 transition-all text-sm resize-none"
           />
         </div>

         <div className="flex gap-4 pt-2">
           <button 
             type="button" 
             onClick={onCancel}
             className="flex-1 px-6 py-3 rounded-xl border border-[#E4E3E0] text-[#5A5A40] hover:bg-[#F5F5F0] transition-colors text-sm font-medium"
           >
             Cancelar
           </button>
           <button 
             type="submit"
             disabled={loading}
             className="flex-1 px-6 py-3 rounded-xl bg-[#5A5A40] text-white hover:bg-[#4a4a30] transition-colors text-sm font-medium shadow-sm flex items-center justify-center gap-2"
           >
             {loading ? 'Processando...' : (
               <>
                 <CheckCircle2 className="w-4 h-4" />
                 Cadastrar
               </>
             )}
           </button>
         </div>
       </form>
    </div>
  );
}

function ToggleConfirmed({ confirmed, onToggle }: { confirmed: boolean; onToggle: (val: boolean) => void }) {
  return (
    <div className="flex bg-[#F5F5F0] p-1 rounded-xl w-full border border-[#E4E3E0]">
      <button 
        onClick={() => onToggle(true)}
        className={cn(
          "flex-1 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all",
          confirmed === true ? "bg-emerald-500 text-white shadow-sm font-bold" : "text-[#5A5A40]/40 hover:text-[#5A5A40]"
        )}
      >
        Confirmado
      </button>
      <button 
        onClick={() => onToggle(false)}
        className={cn(
          "flex-1 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all",
          confirmed === false ? "bg-rose-500 text-white shadow-sm font-bold" : "text-[#5A5A40]/40 hover:text-[#5A5A40]"
        )}
      >
        Não Confirmado
      </button>
    </div>
  );
}

function ProjectDetail({ project: initialProject, onBack, onUpdate, userProfile }: { project: Project, onBack: () => void, onUpdate: (p: Project) => void, userProfile: UserProfile | null }) {
  const [project, setProject] = useState(initialProject);
  const [loading, setLoading] = useState(false);

  // Sync internal state when initialProject changes (e.g. from the list update)
  useEffect(() => {
    setProject(initialProject);
  }, [initialProject]);

  const handleUpdate = async (updates: Partial<Project>) => {
    setLoading(true);
    try {
      await ProjectService.updateProject(project.id, updates);
      const updated = { ...project, ...updates };
      setProject(updated);
      onUpdate(updated);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-[#5A5A40] hover:text-[#1a1a1a] transition-colors group">
          <div className="p-2 rounded-lg bg-white border border-[#E4E3E0] group-hover:shadow-sm transition-all">
            <LayoutDashboard className="w-5 h-5 -rotate-90 group-hover:rotate-0 transition-transform" />
          </div>
          <span className="text-sm font-medium">Voltar</span>
        </button>
        
        <div className="flex items-center gap-2">
           {userProfile?.role === 'admin' && (
             <button 
               onClick={async () => {
                 if (confirm('Deseja realmente excluir este projeto?')) {
                   setLoading(true);
                   try {
                     await ProjectService.deleteProject(project.id);
                     onBack();
                   } catch (error) {
                     console.error(error);
                   } finally {
                     setLoading(false);
                   }
                 }
               }}
               className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100"
               title="Excluir Projeto"
             >
               <AlertCircle className="w-5 h-5" />
             </button>
           )}
           <select 
             value={project.status}
             onChange={(e) => handleUpdate({ status: e.target.value as ProjectStatus })}
             className="bg-white border border-[#E4E3E0] text-xs font-mono uppercase tracking-widest px-4 py-2 rounded-xl outline-none focus:ring-2 ring-[#5A5A40]/20 transition-all font-bold"
           >
             {Object.values(ProjectStatus).map(s => <option key={s} value={s}>{s}</option>)}
           </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Info */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-[40px] border border-[#E4E3E0] shadow-sm">
             <div className="flex items-start justify-between mb-8">
               <div>
                  <h1 className="text-4xl font-serif font-bold text-[#1a1a1a] mb-2">{project.name}</h1>
                  <p className="text-lg text-[#5A5A40] flex items-center gap-2">
                    <Search className="w-4 h-4 opacity-40" />
                    {project.address}
                  </p>
               </div>
               <div className="w-16 h-16 bg-[#F5F5F0] rounded-3xl flex items-center justify-center">
                  <ClipboardCheck className="w-8 h-8 text-[#5A5A40]" />
               </div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-y border-[#F5F5F0]">
                <div className="space-y-6">
                   <SectionTitle icon={Ruler} title="Medição de Obra" />
                   <div className="space-y-4">
                     <ToggleConfirmed 
                       confirmed={project.measurements?.status === 'Confirmado'} 
                       onToggle={(val) => handleUpdate({ 
                         measurements: { ...project.measurements, status: val ? 'Confirmado' as any : 'Pendente' as any } 
                       })} 
                     />
                     <textarea 
                       placeholder="Detalhes da medição, ajustes necessários..."
                       className="w-full p-4 bg-[#F5F5F0] rounded-2xl text-sm outline-none resize-none min-h-[100px] border border-transparent focus:border-[#E4E3E0]"
                       defaultValue={project.measurements?.details}
                       onBlur={(e) => handleUpdate({ 
                         measurements: { ...project.measurements, details: e.target.value } as any 
                       })}
                     />
                   </div>
                </div>

                <div className="space-y-6">
                   <SectionTitle icon={Package} title="Hardware & Ferragens" />
                   <div className="space-y-4">
                      <ToggleConfirmed 
                        confirmed={!!project.hardware?.confirmed} 
                        onToggle={(val) => handleUpdate({ hardware: { ...project.hardware, confirmed: val } })} 
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-mono tracking-widest text-[#5A5A40]/60">Marca</label>
                          <input 
                            type="text"
                            defaultValue={project.hardware?.brand}
                            onBlur={(e) => handleUpdate({ hardware: { ...project.hardware, brand: e.target.value } })}
                            placeholder="Ex: Blum, Hettich..."
                            className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm outline-none border border-transparent focus:border-[#E4E3E0]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-mono tracking-widest text-[#5A5A40]/60">Modelo/Série</label>
                          <input 
                            type="text"
                            defaultValue={project.hardware?.model}
                            onBlur={(e) => handleUpdate({ hardware: { ...project.hardware, model: e.target.value } })}
                            placeholder="Ex: Movento, Tandembox..."
                            className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm outline-none border border-transparent focus:border-[#E4E3E0]"
                          />
                        </div>
                      </div>
                   </div>

                   <SectionTitle icon={ClipboardCheck} title="Contrato" />
                   <div className="space-y-4">
                      <ToggleConfirmed 
                        confirmed={!!project.contract?.confirmed} 
                        onToggle={(val) => handleUpdate({ contract: { ...project.contract, confirmed: val } as any })} 
                      />
                      <div className="flex items-center gap-2">
                        {(['Pendente', 'Assinado', 'Revisar'] as const).map((s) => (
                          <button
                            key={s}
                            onClick={() => handleUpdate({ contract: { ...project.contract, status: s } as any })}
                            className={cn(
                              "px-3 py-2 rounded-lg text-[10px] font-mono uppercase tracking-wider flex-1 transition-all border",
                              project.contract?.status === s 
                                ? "bg-slate-900 border-slate-900 text-white font-bold" 
                                : "bg-white border-[#E4E3E0] text-[#5A5A40] hover:bg-[#F5F5F0]"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <input 
                        type="text"
                        defaultValue={project.contract?.details}
                        onBlur={(e) => handleUpdate({ contract: { ...project.contract, details: e.target.value } as any })}
                        placeholder="Nº Contrato ou observações..."
                        className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm outline-none border border-transparent focus:border-[#E4E3E0]"
                      />
                   </div>

                   <SectionTitle icon={Palette} title="Acabamentos (MDF e Fita)" />
                   <div className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[10px] uppercase font-mono tracking-widest text-[#5A5A40]/60">Cor MDF</label>
                        <ToggleConfirmed 
                          confirmed={!!project.mdf?.colorConfirmed} 
                          onToggle={(val) => handleUpdate({ mdf: { ...project.mdf, colorConfirmed: val } })} 
                        />
                        <input 
                          type="text"
                          defaultValue={project.mdf?.color}
                          onBlur={(e) => handleUpdate({ mdf: { ...project.mdf, color: e.target.value } })}
                          placeholder="Ex: Louro Freijó, Grafite..."
                          className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm outline-none border border-transparent focus:border-[#E4E3E0]"
                        />
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] uppercase font-mono tracking-widest text-[#5A5A40]/60">Fita de Borda</label>
                        <ToggleConfirmed 
                          confirmed={!!project.mdf?.edgeBandingConfirmed} 
                          onToggle={(val) => handleUpdate({ mdf: { ...project.mdf, edgeBandingConfirmed: val } })} 
                        />
                        <input 
                          type="text"
                          defaultValue={project.mdf?.edgeBanding}
                          onBlur={(e) => handleUpdate({ mdf: { ...project.mdf, edgeBanding: e.target.value } })}
                          placeholder="Ex: Mesma do MDF, PVC Preto..."
                          className="w-full px-4 py-3 bg-[#F5F5F0] rounded-xl text-sm outline-none border border-transparent focus:border-[#E4E3E0]"
                        />
                      </div>
                   </div>
                </div>
             </div>

             <div className="pt-8 space-y-6">
                <SectionTitle icon={AlertCircle} title="Notas Técnicas Adicionais" />
                <div className="space-y-4">
                  <ToggleConfirmed 
                    confirmed={!!project.notes?.confirmed} 
                    onToggle={(val) => handleUpdate({ notes: { ...project.notes, confirmed: val } })} 
                  />
                  <textarea 
                    placeholder="Especificações relevantes do SketchUp..."
                    className="w-full p-4 bg-[#F5F5F0] rounded-2xl text-sm outline-none resize-none min-h-[120px] border border-transparent focus:border-[#E4E3E0]"
                    defaultValue={project.notes?.details}
                    onBlur={(e) => handleUpdate({ notes: { ...project.notes, details: e.target.value } })}
                  />
                </div>
             </div>
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-[#E4E3E0] shadow-sm">
             <h3 className="text-sm font-mono uppercase tracking-widest mb-6 opacity-60">Histórico de Alterações</h3>
             <div className="space-y-4">
                <div className="flex gap-3">
                   <div className="w-1 bg-[#5A5A40] rounded-full shrink-0" />
                   <div>
                      <p className="text-[10px] font-mono text-[#5A5A40]">ÚLTIMA ATUALIZAÇÃO</p>
                      <p className="text-xs font-bold">
                        {project.updatedAt?.toDate && format(project.updatedAt.toDate(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                      <p className="text-[10px] text-[#5A5A40]/60 mt-0.5">Por: {project.technicianName}</p>
                   </div>
                </div>
                <div className="flex gap-3 opacity-50">
                   <div className="w-1 bg-[#E4E3E0] rounded-full shrink-0" />
                   <div>
                      <p className="text-[10px] font-mono text-[#5A5A40]">CRIADO EM</p>
                      <p className="text-xs">
                        {project.createdAt?.toDate && format(project.createdAt.toDate(), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
                   </div>
                </div>
             </div>
          </div>

          <div className="bg-[#1a1a1a] p-6 rounded-3xl text-white shadow-xl">
             <h3 className="text-xs font-mono uppercase tracking-[0.2em] mb-4 opacity-60">Status de Conferência</h3>
             <div className="space-y-4">
                <ProgressItem label="Medição Obra" done={project.measurements?.status === 'Confirmado'} />
                <ProgressItem label="Ferragens" done={!!project.hardware?.confirmed} />
                <ProgressItem label="Contrato" done={!!project.contract?.confirmed} />
                <ProgressItem label="MDF Definido" done={!!project.mdf?.colorConfirmed} />
                <ProgressItem label="Fita de Borda" done={!!project.mdf?.edgeBandingConfirmed} />
                <ProgressItem label="Notas Técnicas" done={!!project.notes?.confirmed} />
             </div>
             
             <div className="mt-8 pt-6 border-t border-white/10 text-center">
                <div className="inline-block p-4 rounded-full bg-white/5 border border-white/10 mb-2">
                   <div className="text-2xl font-serif italic">
                     {Math.round(((
                        (project.measurements?.status === 'Confirmado' ? 1 : 0) +
                        (project.hardware?.confirmed ? 1 : 0) +
                        (project.contract?.confirmed ? 1 : 0) +
                        (project.mdf?.colorConfirmed ? 1 : 0) +
                        (project.mdf?.edgeBandingConfirmed ? 1 : 0) +
                        (project.notes?.confirmed ? 1 : 0)
                      ) / 6) * 100)}%
                   </div>
                </div>
                <p className="text-[10px] uppercase font-mono tracking-widest opacity-40">Progresso Geral</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: any, title: string }) {
  return (
    <div className="flex items-center gap-3">
       <div className="w-8 h-8 rounded-lg bg-[#F5F5F0] border border-[#E4E3E0] flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#5A5A40]" />
       </div>
       <h3 className="font-serif italic text-lg">{title}</h3>
    </div>
  );
}

function ProgressItem({ label, done }: { label: string, done: boolean }) {
  return (
    <div className="flex items-center justify-between group">
       <span className={cn("text-xs transition-colors", done ? "text-white" : "text-white/40")}>{label}</span>
       <div className={cn(
         "w-5 h-5 rounded-full flex items-center justify-center transition-all",
         done ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "bg-white/5 border border-white/10"
       )}>
         {done && <CheckCircle2 className="w-3 h-3 text-white" />}
       </div>
    </div>
  );
}
