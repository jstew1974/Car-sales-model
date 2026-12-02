import { useState } from 'react';
import { CarFront } from 'lucide-react';
import type { Vehicle } from '../types/dealership';

interface VehicleThumbProps {
  vehicle: Vehicle;
  size?: 'sm' | 'md';
}

export function VehicleThumb({ vehicle, size = 'sm' }: VehicleThumbProps) {
  const [imgError, setImgError] = useState(false);

  const dims = size === 'sm' ? 'w-16 h-12 rounded-md' : 'w-28 h-20 rounded-lg';

  if (vehicle.imageUrl && !imgError) {
    return (
      <div className={`${dims} overflow-hidden bg-slate-100 border border-slate-200 shrink-0`}>
        <img
          src={vehicle.imageUrl}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} in ${vehicle.exteriorColor}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} bg-slate-100 border border-slate-200 shrink-0 flex flex-col items-center justify-center text-slate-500 px-1.5 text-center`}
      aria-hidden="true"
    >
      <CarFront className={size === 'sm' ? 'w-4 h-4 text-slate-400' : 'w-6 h-6 text-slate-400'} />
      <span className="font-mono text-[10px] font-medium text-slate-500 mt-0.5 truncate max-w-full">
        {vehicle.make.slice(0, 8)}
      </span>
    </div>
  );
}
