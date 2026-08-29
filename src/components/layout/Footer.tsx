import { Plane, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-card/50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500">
              <Plane className="h-4 w-4 text-white" />
            </span>
            <span className="font-bold">Aero<span className="text-sky-400">Reserve</span></span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Smart airline reservation & flight management platform. Book flights, pick seats, check in online and manage travel — all in one place.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Travel</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-sky-400" to="/search">Book a flight</Link></li>
            <li><Link className="hover:text-sky-400" to="/check-in">Online check-in</Link></li>
            <li><Link className="hover:text-sky-400" to="/flight-status">Flight status</Link></li>
            <li><Link className="hover:text-sky-400" to="/dashboard">My trips</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Popular routes</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Karachi → Dubai</li>
            <li>Islamabad → London</li>
            <li>Lahore → Jeddah</li>
            <li>Karachi → Istanbul</li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Contact</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-sky-400" /> 0800-AERO-24</li>
            <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-sky-400" /> support@aeroreserve.com</li>
            <li className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-sky-400" /> Jinnah Terminal, Karachi</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} AeroReserve — Modern Application Development semester project. All bookings are simulated.
      </div>
    </footer>
  );
}
