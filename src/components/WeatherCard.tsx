import { CloudRain, CloudSun, Sun, Wind, Droplets, CloudLightning, Cloud, AlertTriangle, CloudFog } from 'lucide-react';
import type { Weather } from '@/lib/api';

const ICONS: Record<string, any> = {
  Sunny: Sun, 'Partly Cloudy': CloudSun, Cloudy: Cloud, 'Light Rain': CloudRain,
  Thunderstorms: CloudLightning, Clear: Sun, Windy: Wind, Haze: CloudFog,
};

export function WeatherCard({ weather }: { weather: Weather }) {
  const Icon = ICONS[weather.condition] || CloudSun;
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Weather at destination</p>
          <p className="text-sm font-semibold">{weather.city}</p>
        </div>
        <Icon className="h-8 w-8 text-amber-400" />
      </div>
      <div className="mt-2 flex items-end gap-1">
        <span className="text-3xl font-bold">{weather.temp}°</span>
        <span className="pb-1 text-sm text-muted-foreground">{weather.condition}</span>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><Droplets className="h-3 w-3 text-sky-400" /> {weather.humidity}%</span>
        <span className="flex items-center gap-1"><Wind className="h-3 w-3 text-sky-400" /> {weather.wind} km/h</span>
      </div>
      {weather.alert && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-500/10 p-2 text-[11px] text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {weather.alert}
        </div>
      )}
    </div>
  );
}
