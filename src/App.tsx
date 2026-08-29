import { Routes, Route, Link } from 'react-router'
import { Plane } from 'lucide-react'
import Home from './pages/Home'
import Auth from './pages/Auth'
import Search from './pages/Search'
import Booking from './pages/Booking'
import CheckIn from './pages/CheckIn'
import FlightStatus from './pages/FlightStatus'
import Dashboard from './pages/Dashboard'
import Admin from './pages/Admin'
import Staff from './pages/Staff'
import { AITravelAssistant } from '@/components/AITravelAssistant'
import { Button } from '@/components/ui/button'

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <Plane className="h-12 w-12 text-sky-400/50" />
      <h1 className="text-3xl font-bold">404 — Lost airspace</h1>
      <p className="text-muted-foreground">This route isn't on our flight plan.</p>
      <Link to="/"><Button className="bg-sky-500 text-white hover:bg-sky-600">Back to home</Button></Link>
    </div>
  )
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/search" element={<Search />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/check-in" element={<CheckIn />} />
        <Route path="/flight-status" element={<FlightStatus />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <AITravelAssistant />
    </>
  )
}
