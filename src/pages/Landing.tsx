import { Link } from 'react-router-dom'
import Button from '@/components/Button'
import { Droplet, BellRing, Users, ShieldCheck } from 'lucide-react'

export default function Landing() {
  return (
    <div className="flex flex-col gap-16 pb-12 animate-in fade-in duration-700">
      <header className="relative overflow-hidden rounded-[2rem] bg-primary text-white text-center py-24 px-6 sm:px-12 shadow-2xl mx-auto w-full max-w-6xl">
        <div className="absolute top-0 inset-x-0 h-full w-full bg-gradient-to-br from-red-600 to-primary-hover pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
          <div className="bg-red-900/40 p-5 rounded-3xl mb-8 backdrop-blur shadow-inner">
            <Droplet className="w-16 h-16 fill-white drop-shadow-md" />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight mb-6 drop-shadow-lg">
            Blood SOS Network
          </h1>
          <p className="text-lg sm:text-xl font-medium text-red-100/90 mb-10 max-w-2xl mx-auto drop-shadow">
            Alert. Protect. Trust. Join the emergency network to save lives instantly by connecting directly with nearby donors.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4 justify-center w-full sm:w-auto">
            <Link to="/signup" className="w-full sm:w-auto">
              <Button variant="secondary" size="large" className="w-full sm:w-auto px-8 text-primary shadow-xl hover:shadow-2xl text-lg font-bold border-none">
                Join the Network
              </Button>
            </Link>
            <Link to="/login" className="w-full sm:w-auto mt-2 sm:mt-0">
              <Button variant="ghost" size="large" className="w-full sm:w-auto px-8 text-white hover:bg-white/10 hover:text-white border border-transparent hover:border-white/30 transition-all text-lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="container mx-auto max-w-6xl px-4 mt-4" aria-labelledby="how-it-works">
        <div className="text-center mb-16">
          <h2 id="how-it-works" className="text-3xl font-bold text-gray-900 tracking-tight">How it works</h2>
          <p className="text-gray-500 mt-2 text-lg">Three simple steps to make a difference in an emergency</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 relative overflow-hidden group hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-500 pointer-events-none">
              <Users className="w-40 h-40" />
            </div>
            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 border border-blue-100 shadow-sm relative z-10">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4 relative z-10">1. Register</h3>
            <p className="text-gray-600 leading-relaxed font-medium relative z-10">
              Create an account and set your blood group and location. Turn on donor availability when you can give blood safely.
            </p>
          </div>

          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 relative overflow-hidden group hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-500 pointer-events-none">
              <BellRing className="w-40 h-40 text-red-600" />
            </div>
            <div className="w-14 h-14 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-6 border border-red-100 shadow-sm relative z-10">
              <BellRing className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4 relative z-10">2. Alert matches</h3>
            <p className="text-gray-600 leading-relaxed font-medium relative z-10">
              In an emergency, request blood with one tap. Matchable donors within a 5km radius receive an instant push alert.
            </p>
          </div>

          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 relative overflow-hidden group hover:-translate-y-1">
            <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-500 pointer-events-none">
              <ShieldCheck className="w-40 h-40 text-green-600" />
            </div>
            <div className="w-14 h-14 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-6 border border-green-100 shadow-sm relative z-10">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-4 relative z-10">3. Connect</h3>
            <p className="text-gray-600 leading-relaxed font-medium relative z-10">
              When a donor accepts your request, contact details are shared immediately so you can coordinate safely.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-12 border-t border-gray-200 pt-8 pb-4 text-center">
        <p className="text-gray-400 font-medium tracking-tight">Blood SOS Network &copy; {new Date().getFullYear()}</p>
        <div className="flex justify-center gap-6 mt-4">
          <Link to="/login" className="text-sm text-gray-600 hover:text-primary transition-colors font-semibold">Sign in</Link>
          <Link to="/signup" className="text-sm text-gray-600 hover:text-primary transition-colors font-semibold">Create account</Link>
        </div>
      </footer>
    </div>
  )
}
