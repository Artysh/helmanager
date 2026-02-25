'use client';

import { signIn } from 'next-auth/react';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Github, Loader2, Terminal, GitBranch, Boxes, ChevronRight, Shield, Zap } from 'lucide-react';

export default function SignInPage() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; vx: number; vy: number; size: number; opacity: number }>>([]);
  
  const isGitHubEnabled = process.env['NEXT_PUBLIC_GITHUB_OAUTH_ENABLED'] === 'true';
  const callbackUrl = searchParams?.get('callbackUrl') || '/dashboard';

  // Generate gentle moving particles
  useEffect(() => {
    const particleArray = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      size: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.25 + 0.1,
    }));
    setParticles(particleArray);

    // Animate particles gently with longer intervals for smoother motion
    const interval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        x: (p.x + p.vx + 100) % 100,
        y: (p.y + p.vy + 100) % 100,
      })));
    }, 150);

    return () => clearInterval(interval);
  }, []);

  const handleCredentialsSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError('Invalid email or password');
      } else {
        window.location.href = callbackUrl;
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGitHubSignIn = () => {
    signIn('github', { callbackUrl });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0f] flex items-stretch">
      {/* Tech-Oriented Gradient Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Primary gradient layers - deep tech aesthetic with breathing animation */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-purple-950 animate-breathe" />
        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-950/50 via-transparent to-indigo-950/50 animate-breathe-reverse" />
        
        {/* Animated gradient orbs - pulsing and floating with life */}
        <div className="absolute top-[-10%] left-[-5%] w-[700px] h-[700px] bg-gradient-to-br from-blue-500/20 via-blue-600/15 to-cyan-500/10 rounded-full blur-[140px] animate-blob-pulse-1" />
        <div className="absolute top-[20%] right-[-10%] w-[650px] h-[650px] bg-gradient-to-br from-purple-500/20 via-violet-600/15 to-pink-500/10 rounded-full blur-[140px] animate-blob-pulse-2" />
        <div className="absolute bottom-[-5%] left-[15%] w-[600px] h-[600px] bg-gradient-to-br from-indigo-500/18 via-blue-600/12 to-cyan-500/8 rounded-full blur-[140px] animate-blob-pulse-3" />
        <div className="absolute bottom-[15%] right-[5%] w-[550px] h-[550px] bg-gradient-to-br from-cyan-500/18 via-teal-600/12 to-blue-500/8 rounded-full blur-[140px] animate-blob-pulse-4" />
        
        {/* Center focal glow - breathing effect */}
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-blue-500/15 via-purple-500/15 to-cyan-500/15 rounded-full blur-[160px] animate-breathe-glow" />
        
        {/* Additional pulsing orbs for more life */}
        <div className="absolute top-[35%] left-[25%] w-[500px] h-[500px] bg-gradient-to-br from-blue-400/12 via-cyan-400/8 to-transparent rounded-full blur-[120px] animate-pulse-orb-1" />
        <div className="absolute top-[60%] right-[35%] w-[450px] h-[450px] bg-gradient-to-br from-purple-400/12 via-pink-400/8 to-transparent rounded-full blur-[120px] animate-pulse-orb-2" />
        
        {/* Animated gradient waves with enhanced motion */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-[25%] left-[-15%] w-[50%] h-[50%] bg-gradient-to-br from-blue-500/10 via-blue-600/6 to-transparent rounded-full blur-3xl animate-wave-enhanced-1" />
          <div className="absolute bottom-[20%] right-[-15%] w-[50%] h-[50%] bg-gradient-to-tl from-purple-500/10 via-violet-600/6 to-transparent rounded-full blur-3xl animate-wave-enhanced-2" />
          <div className="absolute top-[40%] right-[30%] w-[35%] h-[35%] bg-gradient-to-r from-cyan-500/8 via-blue-500/8 to-indigo-500/8 rounded-full blur-3xl animate-rotate-pulse" />
        </div>
        
        {/* Subtle animated particles with glow */}
        {particles.map((particle) => (
          <div
            key={particle.id}
            className="absolute rounded-full animate-particle-glow"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              background: `radial-gradient(circle, rgba(59, 130, 246, ${particle.opacity * 0.7}) 0%, rgba(147, 51, 234, ${particle.opacity * 0.4}) 50%, transparent 70%)`,
              boxShadow: `0 0 ${particle.size * 4}px rgba(59, 130, 246, ${particle.opacity * 0.5})`,
              transition: 'all 0.5s ease-out',
              willChange: 'transform',
              animationDelay: `${particle.id * 0.3}s`,
            }}
          />
        ))}
        
        {/* Radial gradient overlays with pulsing animation */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-blue-900/15 via-transparent to-transparent animate-radial-pulse-1" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-purple-900/15 via-transparent to-transparent animate-radial-pulse-2" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-transparent via-blue-500/5 to-slate-950/50 animate-breathe-slow" />
        
        {/* Subtle tech grid with very gentle pulse */}
        <div className="absolute inset-0 opacity-[0.03]">
          <div className="h-full w-full bg-[linear-gradient(to_right,#3b82f630_1px,transparent_1px),linear-gradient(to_bottom,#3b82f630_1px,transparent_1px)] bg-[size:60px_60px]" />
        </div>
        
        {/* Multiple animated light sweeps for more life */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/[0.03] to-transparent animate-sweep" />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent via-purple-500/[0.02] to-transparent animate-sweep-reverse" />
        
        {/* Ambient glow spots */}
        <div className="absolute top-[10%] right-[20%] w-[300px] h-[300px] bg-blue-500/10 rounded-full blur-[100px] animate-ambient-glow-1" />
        <div className="absolute bottom-[10%] left-[20%] w-[300px] h-[300px] bg-purple-500/10 rounded-full blur-[100px] animate-ambient-glow-2" />
        
        {/* Floating light orbs for depth */}
        <div className="absolute top-[15%] left-[40%] w-[200px] h-[200px] bg-cyan-400/8 rounded-full blur-[80px] animate-float-orb-1" />
        <div className="absolute top-[45%] right-[25%] w-[180px] h-[180px] bg-indigo-400/8 rounded-full blur-[80px] animate-float-orb-2" />
        <div className="absolute bottom-[25%] left-[35%] w-[220px] h-[220px] bg-violet-400/8 rounded-full blur-[80px] animate-float-orb-3" />
        
        {/* Slowly moving and pulsing gradient layers */}
        <div className="absolute top-[5%] left-[5%] w-[500px] h-[500px] bg-gradient-to-br from-blue-600/20 via-blue-500/10 to-transparent rounded-full blur-[100px] animate-gradient-drift-1" />
        <div className="absolute top-[30%] right-[10%] w-[450px] h-[450px] bg-gradient-to-bl from-purple-600/20 via-purple-500/10 to-transparent rounded-full blur-[100px] animate-gradient-drift-2" />
        <div className="absolute bottom-[10%] left-[25%] w-[480px] h-[480px] bg-gradient-to-tr from-cyan-600/18 via-cyan-500/10 to-transparent rounded-full blur-[100px] animate-gradient-drift-3" />
        <div className="absolute bottom-[30%] right-[25%] w-[420px] h-[420px] bg-gradient-to-tl from-indigo-600/18 via-indigo-500/10 to-transparent rounded-full blur-[100px] animate-gradient-drift-4" />
        <div className="absolute top-[50%] left-[35%] w-[550px] h-[550px] bg-gradient-to-r from-violet-600/15 via-blue-600/10 to-cyan-600/10 rounded-full blur-[120px] animate-gradient-drift-5" />
      </div>

      {/* Left Side - Branding (70%) */}
      <div className="relative z-10 flex-1 flex flex-col justify-center px-12 lg:px-20">
        
        <div className="max-w-2xl space-y-8 animate-fade-in">
          {/* Logo and Title */}
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-blue-600 to-purple-600 rounded-3xl blur-2xl opacity-50 group-hover:opacity-70 transition-opacity duration-700 animate-pulse-glow" />
                <div className="relative h-20 w-20 flex items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 via-blue-600 to-purple-600 shadow-2xl transform transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
                  <Image 
                    src="/logo-helmanager.svg" 
                    alt="Helmanager" 
                    width={60} 
                    height={60}
                    className="drop-shadow-2xl"
                  />
                </div>
              </div>
              <div>
                <h1 className="text-6xl font-bold bg-gradient-to-r from-blue-400 via-blue-500 to-purple-500 bg-clip-text text-transparent animate-gradient animate-fade-in leading-tight pb-1">
                  Helmanager
                </h1>
                <p className="text-blue-400/60 text-sm font-mono tracking-wider mt-1 animate-slide-in-left" style={{ animationDelay: '0.2s' }}>
                  // Open Source Kubernetes Management
                </p>
              </div>
            </div>

            {/* Main Heading */}
            <div className="space-y-4 animate-slide-in-left" style={{ animationDelay: '0.3s' }}>
              <h2 className="text-5xl font-bold text-white leading-tight">
                Streamline Your<br />
                <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-500 bg-clip-text text-transparent animate-gradient">
                  Kubernetes Deployments
                </span>
              </h2>
              <p className="text-blue-200/80 text-lg leading-relaxed max-w-xl animate-fade-in" style={{ animationDelay: '0.5s' }}>
                Intelligent YAML editing, real-time validation, and seamless GitHub integration. 
                Manage your Helm charts and manifests with confidence.
              </p>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Terminal, title: 'Real-time Validation', desc: 'Instant feedback on your YAML' },
              { icon: GitBranch, title: 'Git Integration', desc: 'Seamless version control' },
              { icon: Boxes, title: 'Smart Editor', desc: 'Structured YAML editing' },
              { icon: Shield, title: 'Multi-Tenant Support', desc: 'Team collaboration built-in' },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div 
                key={title}
                className="group p-4 rounded-xl bg-blue-500/5 border border-blue-500/10 hover:border-blue-500/30 hover:bg-blue-500/10 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 animate-slide-up transform hover:scale-105 hover:-translate-y-1"
                style={{ animationDelay: `${0.6 + i * 0.1}s` }}
              >
                <Icon className="h-6 w-6 text-blue-400 mb-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3" />
                <h3 className="text-white font-semibold text-sm mb-1">{title}</h3>
                <p className="text-blue-300/60 text-xs">{desc}</p>
              </div>
            ))}
          </div>


          {/* Stats */}
          <div className="flex items-center gap-6 pt-4 border-t border-blue-500/10 animate-slide-in-left" style={{ animationDelay: '1.2s' }}>
            {[
              { icon: Zap, label: 'Fast', value: '< 100ms' },
               // { icon: Shield, label: 'Secure', value: 'SOC2' },
              { icon: ChevronRight, label: 'Open Source', value: 'MIT' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2 group">
                <Icon className="h-4 w-4 text-blue-400 transition-all duration-300 group-hover:text-blue-300 group-hover:scale-125" />
                <div>
                  <div className="text-xs text-blue-400/60 group-hover:text-blue-400 transition-colors">{label}</div>
                  <div className="text-sm font-semibold text-white">{value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vertical Divider - Enhanced Design */}
      <div className="relative z-10 w-[3px] self-stretch">
        {/* Base gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-500/30 to-transparent" />
        
        {/* Animated gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-500/40 to-transparent animate-gradient-flow" />
        
        {/* Glowing accent */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent animate-divider-pulse" style={{ animationDelay: '1s' }} />
        
        {/* Shimmer effect */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-full h-[200px] bg-gradient-to-b from-transparent via-white/20 to-transparent blur-sm animate-divider-shimmer" />
        </div>
        
        {/* Edge highlights */}
        <div className="absolute top-0 left-0 right-0 h-[100px] bg-gradient-to-b from-blue-400/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-[100px] bg-gradient-to-t from-purple-400/30 to-transparent" />
      </div>

      {/* Right Side - Login Form (30%) */}
      <div className="relative z-10 w-full lg:w-[480px] flex items-center justify-center p-8 bg-slate-950/60 backdrop-blur-xl">
        <Card className="w-full max-w-md border-blue-500/20 bg-slate-900/90 backdrop-blur-2xl shadow-2xl shadow-blue-500/10 animate-scale-in">
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">Welcome Back</h2>
              <p className="text-blue-300/60 text-sm">Sign in to access your dashboard</p>
            </div>

            {isGitHubEnabled && (
              <>
                <Button
                  variant="outline"
                  className="w-full h-11 border-blue-500/30 hover:border-blue-500/50 hover:bg-blue-500/10 text-white transition-all duration-300 group"
                  onClick={handleGitHubSignIn}
                  disabled={loading}
                >
                  <Github className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                  Continue with GitHub
                </Button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-blue-500/20" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-slate-900 px-2 text-blue-400/60 font-mono">or</span>
                  </div>
                </div>
              </>
            )}

            <form onSubmit={handleCredentialsSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-blue-200 text-sm">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="h-11 bg-slate-800/50 border-blue-500/30 focus:border-blue-500 text-white transition-all duration-300"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-blue-200 text-sm">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="h-11 bg-slate-800/50 border-blue-500/30 focus:border-blue-500 text-white transition-all duration-300"
                />
              </div>

              {error && (
                <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3 animate-shake">
                  {error}
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full h-11 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold transition-all duration-300 shadow-lg hover:shadow-blue-500/50 transform hover:scale-[1.02]" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-blue-500/10">
              <p className="text-xs text-center text-blue-400/40 font-mono">
                Open Source • MIT License • v1.0.0
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <style jsx global>{`
        @keyframes blob-float {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 1;
          }
          33% {
            transform: translate3d(30px, -30px, 0) scale(1.05);
            opacity: 0.9;
          }
          66% {
            transform: translate3d(-20px, 20px, 0) scale(0.95);
            opacity: 0.95;
          }
        }

        @keyframes gradient-flow {
          0%, 100% {
            opacity: 0.3;
            transform: translateY(0);
          }
          50% {
            opacity: 0.6;
            transform: translateY(-10px);
          }
        }

        @keyframes wave-1 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.5;
          }
          50% {
            transform: translate(20px, -20px) scale(1.1);
            opacity: 0.7;
          }
        }

        @keyframes wave-2 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.5;
          }
          50% {
            transform: translate(-20px, 20px) scale(1.1);
            opacity: 0.7;
          }
        }

        @keyframes rotate-slow {
          0% {
            transform: translate(-50%, -50%) rotate(0deg);
          }
          100% {
            transform: translate(-50%, -50%) rotate(360deg);
          }
        }

        @keyframes pulse-slow {
          0%, 100% {
            opacity: 0.02;
          }
          50% {
            opacity: 0.05;
          }
        }

        @keyframes grid-flow {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(60px);
          }
        }

        @keyframes float-slow {
          0% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(10px, -20px, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes float-slower {
          0% {
            transform: translate3d(0, 0, 0);
          }
          50% {
            transform: translate3d(-15px, 15px, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }

        @keyframes pulse-glow {
          0% {
            opacity: 0.5;
          }
          50% {
            opacity: 0.75;
          }
          100% {
            opacity: 0.5;
          }
        }

        @keyframes slide-in-left {
          from {
            opacity: 0;
            transform: translateX(-30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes gradient {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shake {
          0%, 100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(-5px);
          }
          75% {
            transform: translateX(5px);
          }
        }

        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }


        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 4s ease-in-out infinite;
        }

        .animate-slide-up {
          animation: slide-up 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          opacity: 0;
        }

        .animate-shake {
          animation: shake 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .animate-scale-in {
          animation: scale-in 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        .animate-float-slow {
          animation: float-slow 8s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          backface-visibility: hidden;
        }

        .animate-float-slower {
          animation: float-slower 10s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          backface-visibility: hidden;
        }

        .animate-pulse-glow {
          animation: pulse-glow 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        .animate-gradient-flow {
          animation: gradient-flow 3s ease-in-out infinite;
        }

        .animate-wave-1 {
          animation: wave-1 15s ease-in-out infinite;
        }

        .animate-wave-2 {
          animation: wave-2 18s ease-in-out infinite;
        }

        .animate-rotate-slow {
          animation: rotate-slow 60s linear infinite;
        }

        .animate-pulse-slow {
          animation: pulse-slow 8s ease-in-out infinite;
        }

        .animate-grid-flow {
          animation: grid-flow 20s linear infinite;
        }

        .animate-slide-in-left {
          animation: slide-in-left 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          opacity: 0;
        }

        @keyframes divider-pulse {
          0%, 100% {
            opacity: 0.5;
          }
          50% {
            opacity: 1;
          }
        }

        .animate-divider-pulse {
          animation: divider-pulse 3s ease-in-out infinite;
        }

        @keyframes divider-shimmer {
          0% {
            transform: translateY(-100%);
          }
          100% {
            transform: translateY(100vh);
          }
        }

        .animate-divider-shimmer {
          animation: divider-shimmer 6s ease-in-out infinite;
        }

        @keyframes sweep {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }

        .animate-sweep {
          animation: sweep 15s linear infinite;
        }

        @keyframes sweep-reverse {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }

        .animate-sweep-reverse {
          animation: sweep-reverse 20s linear infinite;
        }

        @keyframes breathe {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.85;
            transform: scale(1.02);
          }
        }

        .animate-breathe {
          animation: breathe 8s ease-in-out infinite;
        }

        @keyframes breathe-reverse {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1.02);
          }
          50% {
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-breathe-reverse {
          animation: breathe-reverse 10s ease-in-out infinite;
        }

        @keyframes breathe-glow {
          0%, 100% {
            opacity: 0.6;
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            opacity: 1;
            transform: translate(-50%, -50%) scale(1.1);
          }
        }

        .animate-breathe-glow {
          animation: breathe-glow 6s ease-in-out infinite;
        }

        @keyframes breathe-slow {
          0%, 100% {
            opacity: 0.8;
          }
          50% {
            opacity: 1;
          }
        }

        .animate-breathe-slow {
          animation: breathe-slow 12s ease-in-out infinite;
        }

        @keyframes blob-pulse-1 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.8;
          }
          33% {
            transform: translate3d(30px, -30px, 0) scale(1.1);
            opacity: 1;
          }
          66% {
            transform: translate3d(-20px, 20px, 0) scale(0.95);
            opacity: 0.9;
          }
        }

        .animate-blob-pulse-1 {
          animation: blob-pulse-1 16s ease-in-out infinite;
        }

        @keyframes blob-pulse-2 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.8;
          }
          33% {
            transform: translate3d(-25px, 25px, 0) scale(1.08);
            opacity: 1;
          }
          66% {
            transform: translate3d(30px, -15px, 0) scale(0.98);
            opacity: 0.85;
          }
        }

        .animate-blob-pulse-2 {
          animation: blob-pulse-2 18s ease-in-out infinite;
          animation-delay: 2s;
        }

        @keyframes blob-pulse-3 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.75;
          }
          33% {
            transform: translate3d(20px, -35px, 0) scale(1.12);
            opacity: 0.95;
          }
          66% {
            transform: translate3d(-30px, 10px, 0) scale(0.92);
            opacity: 0.8;
          }
        }

        .animate-blob-pulse-3 {
          animation: blob-pulse-3 20s ease-in-out infinite;
          animation-delay: 4s;
        }

        @keyframes blob-pulse-4 {
          0%, 100% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 0.75;
          }
          33% {
            transform: translate3d(-28px, -20px, 0) scale(1.06);
            opacity: 0.9;
          }
          66% {
            transform: translate3d(25px, 25px, 0) scale(0.96);
            opacity: 0.85;
          }
        }

        .animate-blob-pulse-4 {
          animation: blob-pulse-4 22s ease-in-out infinite;
          animation-delay: 6s;
        }

        @keyframes pulse-orb-1 {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.15);
          }
        }

        .animate-pulse-orb-1 {
          animation: pulse-orb-1 7s ease-in-out infinite;
        }

        @keyframes pulse-orb-2 {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.15);
          }
        }

        .animate-pulse-orb-2 {
          animation: pulse-orb-2 9s ease-in-out infinite;
          animation-delay: 3s;
        }

        @keyframes wave-enhanced-1 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: translate(30px, -30px) scale(1.15);
            opacity: 0.9;
          }
        }

        .animate-wave-enhanced-1 {
          animation: wave-enhanced-1 14s ease-in-out infinite;
        }

        @keyframes wave-enhanced-2 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: translate(-30px, 30px) scale(1.15);
            opacity: 0.9;
          }
        }

        .animate-wave-enhanced-2 {
          animation: wave-enhanced-2 16s ease-in-out infinite;
        }

        @keyframes rotate-pulse {
          0% {
            transform: rotate(0deg) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: rotate(180deg) scale(1.1);
            opacity: 0.8;
          }
          100% {
            transform: rotate(360deg) scale(1);
            opacity: 0.6;
          }
        }

        .animate-rotate-pulse {
          animation: rotate-pulse 40s linear infinite;
        }

        @keyframes particle-glow {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.2);
          }
        }

        .animate-particle-glow {
          animation: particle-glow 3s ease-in-out infinite;
        }

        @keyframes radial-pulse-1 {
          0%, 100% {
            opacity: 0.6;
          }
          50% {
            opacity: 1;
          }
        }

        .animate-radial-pulse-1 {
          animation: radial-pulse-1 8s ease-in-out infinite;
        }

        @keyframes radial-pulse-2 {
          0%, 100% {
            opacity: 0.6;
          }
          50% {
            opacity: 1;
          }
        }

        .animate-radial-pulse-2 {
          animation: radial-pulse-2 10s ease-in-out infinite;
          animation-delay: 2s;
        }

        @keyframes streak-1 {
          0% {
            opacity: 0;
            transform: translateX(-100%) rotate(30deg);
          }
          50% {
            opacity: 0.3;
          }
          100% {
            opacity: 0;
            transform: translateX(100%) rotate(30deg);
          }
        }

        .animate-streak-1 {
          animation: streak-1 12s ease-in-out infinite;
        }

        @keyframes streak-2 {
          0% {
            opacity: 0;
            transform: translateX(100%) rotate(-30deg);
          }
          50% {
            opacity: 0.3;
          }
          100% {
            opacity: 0;
            transform: translateX(-100%) rotate(-30deg);
          }
        }

        .animate-streak-2 {
          animation: streak-2 15s ease-in-out infinite;
          animation-delay: 3s;
        }

        @keyframes grid-pulse {
          0%, 100% {
            opacity: 0.04;
          }
          50% {
            opacity: 0.08;
          }
        }

        .animate-grid-pulse {
          animation: grid-pulse 6s ease-in-out infinite;
        }

        @keyframes ambient-glow-1 {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.2);
          }
        }

        .animate-ambient-glow-1 {
          animation: ambient-glow-1 8s ease-in-out infinite;
        }

        @keyframes ambient-glow-2 {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.2);
          }
        }

        .animate-ambient-glow-2 {
          animation: ambient-glow-2 10s ease-in-out infinite;
          animation-delay: 2s;
        }

        @keyframes float-orb-1 {
          0%, 100% {
            transform: translate(0, 0);
            opacity: 0.4;
          }
          25% {
            transform: translate(20px, -30px);
            opacity: 0.6;
          }
          50% {
            transform: translate(-10px, -15px);
            opacity: 0.8;
          }
          75% {
            transform: translate(15px, -25px);
            opacity: 0.5;
          }
        }

        .animate-float-orb-1 {
          animation: float-orb-1 12s ease-in-out infinite;
        }

        @keyframes float-orb-2 {
          0%, 100% {
            transform: translate(0, 0);
            opacity: 0.4;
          }
          25% {
            transform: translate(-25px, 20px);
            opacity: 0.7;
          }
          50% {
            transform: translate(15px, 10px);
            opacity: 0.5;
          }
          75% {
            transform: translate(-15px, 30px);
            opacity: 0.6;
          }
        }

        .animate-float-orb-2 {
          animation: float-orb-2 14s ease-in-out infinite;
          animation-delay: 2s;
        }

        @keyframes float-orb-3 {
          0%, 100% {
            transform: translate(0, 0);
            opacity: 0.4;
          }
          25% {
            transform: translate(30px, -20px);
            opacity: 0.6;
          }
          50% {
            transform: translate(-20px, -30px);
            opacity: 0.8;
          }
          75% {
            transform: translate(25px, -10px);
            opacity: 0.5;
          }
        }

        .animate-float-orb-3 {
          animation: float-orb-3 16s ease-in-out infinite;
          animation-delay: 4s;
        }

        @keyframes ring-pulse-1 {
          0% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
        }

        .animate-ring-pulse-1 {
          animation: ring-pulse-1 3s ease-out infinite;
        }

        @keyframes ring-pulse-2 {
          0% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
        }

        .animate-ring-pulse-2 {
          animation: ring-pulse-2 3s ease-out infinite;
          animation-delay: 1s;
        }

        @keyframes ring-pulse-3 {
          0% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.6);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
        }

        .animate-ring-pulse-3 {
          animation: ring-pulse-3 3.5s ease-out infinite;
        }

        @keyframes ring-pulse-4 {
          0% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.6);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
        }

        .animate-ring-pulse-4 {
          animation: ring-pulse-4 3.5s ease-out infinite;
          animation-delay: 1.2s;
        }

        @keyframes scan-line-1 {
          0% {
            top: 0%;
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
          100% {
            top: 100%;
            opacity: 0;
          }
        }

        .animate-scan-line-1 {
          animation: scan-line-1 8s linear infinite;
        }

        @keyframes scan-line-2 {
          0% {
            top: 0%;
            opacity: 0;
          }
          50% {
            opacity: 0.7;
          }
          100% {
            top: 100%;
            opacity: 0;
          }
        }

        .animate-scan-line-2 {
          animation: scan-line-2 10s linear infinite;
          animation-delay: 3s;
        }

        @keyframes rotate-burst {
          0% {
            transform: rotate(0deg);
            opacity: 0.3;
          }
          50% {
            opacity: 0.5;
          }
          100% {
            transform: rotate(360deg);
            opacity: 0.3;
          }
        }

        .animate-rotate-burst {
          animation: rotate-burst 30s linear infinite;
        }

        @keyframes dot-pulse-1 {
          0%, 100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 1;
          }
        }

        .animate-dot-pulse-1 {
          animation: dot-pulse-1 2s ease-in-out infinite;
        }

        @keyframes dot-pulse-2 {
          0%, 100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 1;
          }
        }

        .animate-dot-pulse-2 {
          animation: dot-pulse-2 2.5s ease-in-out infinite;
        }

        @keyframes dot-pulse-3 {
          0%, 100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 1;
          }
        }

        .animate-dot-pulse-3 {
          animation: dot-pulse-3 3s ease-in-out infinite;
        }

        @keyframes dot-pulse-4 {
          0%, 100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.5);
            opacity: 1;
          }
        }

        .animate-dot-pulse-4 {
          animation: dot-pulse-4 2.8s ease-in-out infinite;
        }

        @keyframes gradient-drift-1 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.8;
          }
          25% {
            transform: translate(40px, -30px) scale(1.1);
            opacity: 1;
          }
          50% {
            transform: translate(-30px, 40px) scale(0.95);
            opacity: 0.7;
          }
          75% {
            transform: translate(20px, 20px) scale(1.05);
            opacity: 0.9;
          }
        }

        .animate-gradient-drift-1 {
          animation: gradient-drift-1 25s ease-in-out infinite;
        }

        @keyframes gradient-drift-2 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.8;
          }
          25% {
            transform: translate(-50px, 35px) scale(1.08);
            opacity: 0.9;
          }
          50% {
            transform: translate(35px, -40px) scale(1.12);
            opacity: 1;
          }
          75% {
            transform: translate(-20px, -25px) scale(0.98);
            opacity: 0.75;
          }
        }

        .animate-gradient-drift-2 {
          animation: gradient-drift-2 28s ease-in-out infinite;
          animation-delay: 3s;
        }

        @keyframes gradient-drift-3 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.75;
          }
          25% {
            transform: translate(45px, 40px) scale(1.1);
            opacity: 0.95;
          }
          50% {
            transform: translate(-25px, -35px) scale(0.92);
            opacity: 0.8;
          }
          75% {
            transform: translate(30px, -20px) scale(1.06);
            opacity: 0.88;
          }
        }

        .animate-gradient-drift-3 {
          animation: gradient-drift-3 30s ease-in-out infinite;
          animation-delay: 6s;
        }

        @keyframes gradient-drift-4 {
          0%, 100% {
            transform: translate(0, 0) scale(1);
            opacity: 0.75;
          }
          25% {
            transform: translate(-35px, -45px) scale(1.05);
            opacity: 0.85;
          }
          50% {
            transform: translate(40px, 30px) scale(1.15);
            opacity: 1;
          }
          75% {
            transform: translate(-28px, 22px) scale(0.95);
            opacity: 0.7;
          }
        }

        .animate-gradient-drift-4 {
          animation: gradient-drift-4 32s ease-in-out infinite;
          animation-delay: 9s;
        }

        @keyframes gradient-drift-5 {
          0%, 100% {
            transform: translate(0, 0) scale(1) rotate(0deg);
            opacity: 0.7;
          }
          25% {
            transform: translate(25px, -40px) scale(1.08) rotate(5deg);
            opacity: 0.9;
          }
          50% {
            transform: translate(-40px, 25px) scale(1.12) rotate(-5deg);
            opacity: 1;
          }
          75% {
            transform: translate(35px, 35px) scale(0.96) rotate(3deg);
            opacity: 0.8;
          }
        }

        .animate-gradient-drift-5 {
          animation: gradient-drift-5 35s ease-in-out infinite;
          animation-delay: 12s;
        }
      `}</style>
    </div>
  );
}
