import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Coins, EyeOff, GraduationCap, IndianRupee, KeyRound, Loader2, Mail, PenLine, ShieldCheck, Gamepad2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { BrandMark, Wordmark } from '../components/common/Brand'
import { RewardBurst } from '../components/common/GameEffects'
import { NamePicker } from '../components/recs/SpinWheel'
import { useAuth } from '../data/auth'

type Step = 'email' | 'otp' | 'profile' | 'name'

/** The only screen a signed-out student can see: login, college details and the name wheel. */
export default function WelcomePage() {
  const { me, meta, signIn, refresh } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [colleges, setColleges] = useState<string[]>([])
  const [college, setCollege] = useState('')
  const [rollNo, setRollNo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [welcomed, setWelcomed] = useState(false)

  useEffect(() => { if (me && !me.user.onboarded) setStep(s => (s === 'email' || s === 'otp') ? 'profile' : s) }, [me])
  useEffect(() => { api.colleges().then(r => setColleges(r.colleges)).catch(() => undefined) }, [])

  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn() } catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong.') } finally { setBusy(false) } }
  const sendOtp = (e: FormEvent) => { e.preventDefault(); void run(async () => { await api.requestOtp(email.trim()); setOtp(''); setStep('otp') }) }
  const verify = (e: FormEvent) => { e.preventDefault(); void run(async () => { const r = await api.verifyOtp(email.trim(), otp.trim()); await signIn(r.token) }) }
  const saveProfile = (e: FormEvent) => { e.preventDefault(); if (!college) { setError('Choose your college.'); return } setError(''); setStep('name') }
  const finish = async (handle: string) => {
    await api.onboard({ college, rollNo: rollNo.trim(), handle })
    setWelcomed(true)
    setTimeout(async () => { await refresh(); navigate('/activity', { replace: true }) }, 2400)
  }
  const stepNo = { email: 1, otp: 1, profile: 2, name: 3 }[step]
  const slide = { initial: { opacity: 0, x: 12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -12 } }

  return <main className="login-page">
    <section className="login-hero" aria-label="About Plate Quest">
      <div className="login-brand"><BrandMark size={54} /><Wordmark light /></div>
      <h1>Eat.<br />Recommend.<br /><em>Earn.</em></h1>
      <p className="login-lead">Plate Quest turns the places you eat into coins. Share verified picks, help fellow students, then play games and cash your coins out as Swiggy rupees.</p>
      <ol className="login-steps">
        <li><span><PenLine size={20} /></span><div><b>Review &amp; recommend</b><small>Add your bill as proof and earn coins</small></div></li>
        <li><span><Gamepad2 size={20} /></span><div><b>Play games</b><small>Fishing and treasure hunts pay coins too</small></div></li>
        <li><span><Coins size={20} /></span><div><b>Convert coins to points</b><small>You decide when</small></div></li>
        <li><span><IndianRupee size={20} /></span><div><b>Points become rupees</b><small>200 points = ₹1 to use on Swiggy</small></div></li>
      </ol>
    </section>

    <section className="login-side">
      <article className="login-card">
        <ol className="rc-steps" aria-label="Sign-up progress">{['College email', 'College', 'Fun name'].map((l, i) => <li key={l} className={stepNo === i + 1 ? 'now' : stepNo > i + 1 ? 'done' : ''}><b>{i + 1}</b>{l}</li>)}</ol>
        <AnimatePresence mode="wait">
          {welcomed ? <motion.div key="done" className="rc-celebrate reward-stage" initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }}>
            <RewardBurst /><h2>You're in!</h2><p>Welcome bonus: <b>+{meta?.rewards.welcome ?? 20} coins</b> added to your wallet.</p><small>Opening your wallet…</small>
          </motion.div>
          : step === 'email' ? <motion.form key="email" onSubmit={sendOtp} {...slide}>
            <h2><Mail size={20} /> Sign in with your college email</h2>
            <p className="rc-hint">New or returning, it's the same. We email you a one-time code to confirm you're a student.</p>
            <label className="rc-label" htmlFor="email">College email</label>
            <input id="email" className="rc-input" type="email" required autoComplete="email" placeholder="you@college.edu.in" value={email} onChange={e => setEmail(e.target.value)} />
            <button className="primary-button rc-wide" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : null} Email me a code <ArrowRight size={16} /></button>
          </motion.form>
          : step === 'otp' ? <motion.form key="otp" onSubmit={verify} {...slide}>
            <h2><KeyRound size={20} /> Enter your 6-digit code</h2>
            <p className="rc-hint">We emailed it to {email}. It expires in 10 minutes. Check spam if you can't see it.</p>
            <label className="rc-label" htmlFor="otp">One-time code</label>
            <input id="otp" className="rc-input rc-otp" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} />
            <button className="primary-button rc-wide" disabled={busy || otp.length !== 6}>{busy ? <Loader2 className="spin" size={16} /> : null} Verify <ArrowRight size={16} /></button>
            <button type="button" className="rc-linkbtn" onClick={() => { setStep('email'); setError('') }}>Use a different email</button>
          </motion.form>
          : step === 'profile' ? <motion.form key="profile" onSubmit={saveProfile} {...slide}>
            <h2><GraduationCap size={20} /> Your college</h2>
            <p className="rc-hint">This is all we ask. Your roll number is scrambled so nobody can read it back. It only stops one person from making many accounts.</p>
            <label className="rc-label" htmlFor="college">College</label>
            <select id="college" className="rc-input" required value={college} onChange={e => setCollege(e.target.value)}><option value="">Select your college</option>{colleges.map(c => <option key={c}>{c}</option>)}</select>
            <label className="rc-label" htmlFor="roll">Roll / enrolment number</label>
            <input id="roll" className="rc-input" required minLength={3} maxLength={30} autoComplete="off" placeholder="e.g. 21BCE1234" value={rollNo} onChange={e => setRollNo(e.target.value)} />
            <button className="primary-button rc-wide">Next: get your fun name <ArrowRight size={16} /></button>
          </motion.form>
          : <motion.div key="name" {...slide}>
            <h2><EyeOff size={20} /> Spin for your secret name</h2>
            <p className="rc-hint">This is how you appear on every post. You can change it any time.</p>
            <NamePicker onKeep={finish} keepLabel="Keep it & finish" />
            <button type="button" className="rc-linkbtn" onClick={() => setStep('profile')}>Back</button>
          </motion.div>}
        </AnimatePresence>
        {error && step !== 'name' && <p className="rc-error" role="alert">{error}</p>}
      </article>
      <p className="login-privacy"><ShieldCheck size={16} /> We keep only your college, a scrambled email and roll number, and your fun name. Other students never see anything else. Bill photos are deleted right after they're read.</p>
    </section>
  </main>
}
