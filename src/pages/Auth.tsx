import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router';
import { motion } from 'framer-motion';
import { Plane, Mail, Lock, UserRound, Phone, KeyRound, Chrome, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';

export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login, register, googleLogin, verify } = useAuth();
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [busy, setBusy] = useState(false);

  // login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // register state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [otp, setOtp] = useState('');

  // forgot state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [otpReset, setOtpReset] = useState('');

  const afterLogin = (role: string) => {
    navigate(role === 'admin' ? '/admin' : role === 'staff' ? '/staff' : '/dashboard');
  };

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      afterLogin(user.role);
    } catch (err: any) {
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const doRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { verificationCode } = await register(name, email, password, phone);
      setPendingCode(verificationCode);
      toast.success('Account created! Enter the verification code sent to your email.');
    } catch (err: any) {
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const doVerify = async () => {
    setBusy(true);
    try {
      await verify(otp);
      toast.success('Email verified! Welcome to AeroReserve.');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message);
    } finally { setBusy(false); }
  };

  const doGoogle = async () => {
    setBusy(true);
    try {
      const user = await googleLogin();
      toast.success(`Signed in with Google as ${user.name}`);
      afterLogin(user.role);
    } catch (err: any) { toast.error(err.message); } finally { setBusy(false); }
  };

  const doForgot = async () => {
    setBusy(true);
    try {
      const d = await api.post('/auth/forgot', { email: resetEmail });
      setResetCode(d.resetCode);
      toast.success('Reset code sent to your email (simulated).');
    } catch (err: any) { toast.error(err.message); } finally { setBusy(false); }
  };

  const doReset = async () => {
    setBusy(true);
    try {
      const d = await api.post('/auth/reset', { email: resetEmail, code: otpReset, password: newPassword });
      toast.success('Password reset! You are now signed in.');
      afterLogin(d.user.role);
      window.location.reload();
    } catch (err: any) { toast.error(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="hero-sky flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link to="/" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground hover:text-sky-400">
        <ArrowLeft className="h-4 w-4" /> Back to home
      </Link>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass w-full max-w-md rounded-3xl p-6 shadow-2xl shadow-sky-500/10 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg shadow-sky-500/30">
            <Plane className="h-6 w-6 text-white" />
          </span>
          <h1 className="mt-3 text-xl font-bold">
            Aero<span className="text-sky-400">Reserve</span>
          </h1>
          <p className="text-xs text-muted-foreground">Your journey begins here</p>
        </div>

        {pendingCode ? (
          <div className="space-y-4 text-center">
            <Mail className="mx-auto h-10 w-10 text-sky-400" />
            <h2 className="font-semibold">Verify your email</h2>
            <p className="text-sm text-muted-foreground">
              We sent a 6-digit code to <b>{email}</b>.<br />
              <span className="text-xs">(Demo: your code is <b className="text-sky-400">{pendingCode}</b>)</span>
            </p>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button className="w-full bg-sky-500 text-white hover:bg-sky-600" disabled={otp.length !== 6 || busy} onClick={doVerify}>
              Verify & continue
            </Button>
          </div>
        ) : forgotOpen ? (
          <div className="space-y-4">
            <h2 className="text-center font-semibold">Reset password</h2>
            {!resetCode ? (
              <>
                <div className="space-y-1.5">
                  <Label>Account email</Label>
                  <Input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <Button className="w-full bg-sky-500 text-white hover:bg-sky-600" disabled={!resetEmail || busy} onClick={doForgot}>
                  Send reset code
                </Button>
              </>
            ) : (
              <>
                <p className="text-center text-xs text-muted-foreground">(Demo: your reset code is <b className="text-sky-400">{resetCode}</b>)</p>
                <div className="flex justify-center">
                  <InputOTP maxLength={6} value={otpReset} onChange={setOtpReset}>
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <div className="space-y-1.5">
                  <Label>New password</Label>
                  <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="At least 6 characters" />
                </div>
                <Button className="w-full bg-sky-500 text-white hover:bg-sky-600" disabled={otpReset.length !== 6 || newPassword.length < 6 || busy} onClick={doReset}>
                  Reset password
                </Button>
              </>
            )}
            <Button variant="ghost" className="w-full" onClick={() => { setForgotOpen(false); setResetCode(null); }}>
              Back to sign in
            </Button>
          </div>
        ) : (
          <Tabs value={mode} onValueChange={setMode}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign in</TabsTrigger>
              <TabsTrigger value="register">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-5 space-y-4">
              <form onSubmit={doLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</Label>
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Password</Label>
                  <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-sky-500 text-white hover:bg-sky-600">
                  {busy ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
              <button type="button" className="w-full text-center text-xs text-sky-400 hover:underline" onClick={() => setForgotOpen(true)}>
                <KeyRound className="mr-1 inline h-3 w-3" /> Forgot password?
              </button>
              <div className="relative py-1 text-center text-xs text-muted-foreground before:absolute before:left-0 before:top-1/2 before:h-px before:w-[42%] before:bg-border after:absolute after:right-0 after:top-1/2 after:h-px after:w-[42%] after:bg-border">or</div>
              <Button variant="outline" className="w-full" onClick={doGoogle} disabled={busy}>
                <Chrome className="mr-2 h-4 w-4" /> Continue with Google
              </Button>
              <div className="rounded-xl bg-secondary/60 p-3 text-[11px] leading-relaxed text-muted-foreground">
                <p className="font-semibold text-foreground">Demo accounts</p>
                <p>Passenger: passenger@aeroreserve.com / passenger123</p>
                <p>Staff: staff@aeroreserve.com / staff123</p>
                <p>Admin: admin@aeroreserve.com / admin123</p>
              </div>
            </TabsContent>

            <TabsContent value="register" className="mt-5 space-y-4">
              <form onSubmit={doRegister} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5" /> Full name</Label>
                  <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ali Khan" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> Email</Label>
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Phone (optional)</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+92 300 1234567" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5" /> Password</Label>
                  <Input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-sky-500 text-white hover:bg-sky-600">
                  {busy ? 'Creating…' : 'Create account'}
                </Button>
              </form>
              <Button variant="outline" className="w-full" onClick={doGoogle} disabled={busy}>
                <Chrome className="mr-2 h-4 w-4" /> Continue with Google
              </Button>
            </TabsContent>
          </Tabs>
        )}
      </motion.div>
    </div>
  );
}
