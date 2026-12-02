import { useState } from 'react';
import { X } from 'lucide-react';
import type { BodyStyle, FuelType, Vehicle, VehicleCondition } from '../types/dealership';
import { isValidVin } from '../utils/inventoryUtils';

interface AddVehicleModalProps {
  open: boolean;
  onClose: () => void;
  onAddVehicle: (vehicle: Vehicle) => void;
}

export function AddVehicleModal({ open, onClose, onAddVehicle }: AddVehicleModalProps) {
  const [vin, setVin] = useState('');
  const [year, setYear] = useState('2024');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [trim, setTrim] = useState('');
  const [price, setPrice] = useState('');
  const [dealerCost, setDealerCost] = useState('');
  const [mileage, setMileage] = useState('');
  const [daysOnLot, setDaysOnLot] = useState('5');
  const [bodyStyle, setBodyStyle] = useState<BodyStyle>('SUV');
  const [fuelType, setFuelType] = useState<FuelType>('Gasoline');
  const [condition, setCondition] = useState<VehicleCondition>('Used');
  const [exteriorColor, setExteriorColor] = useState('Graphite Gray');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVin = vin.trim().toUpperCase();

    if (!isValidVin(cleanVin)) {
      setError('Enter a valid 17-character VIN (letters A-Z excluding I, O, Q and digits 0-9).');
      return;
    }
    if (!make.trim() || !model.trim()) {
      setError('Make and Model are required.');
      return;
    }

    const parsedPrice = Number(price);
    const parsedCost = Number(dealerCost);
    const parsedMileage = Number(mileage);
    const parsedDays = Number(daysOnLot);
    const parsedYear = Number(year);

    if (!parsedPrice || parsedPrice <= 0) {
      setError('Enter a valid asking price greater than $0.');
      return;
    }
    if (Number.isNaN(parsedMileage) || parsedMileage < 0) {
      setError('Enter a valid mileage.');
      return;
    }

    const newVehicle: Vehicle = {
      id: `veh-${Date.now()}`,
      stockNumber: `M${String(parsedYear).slice(-2)}-${Math.floor(100 + Math.random() * 900)}`,
      vin: cleanVin,
      year: parsedYear || 2024,
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim() || 'Base',
      bodyStyle,
      exteriorColor: exteriorColor.trim() || 'Silver Metallic',
      interiorColor: 'Black Leather',
      drivetrain: 'AWD',
      transmission: fuelType === 'Electric' ? 'Single-Speed Direct Drive' : 'Automatic',
      fuelType,
      condition,
      price: Math.round(parsedPrice),
      dealerCost: parsedCost > 0 ? Math.round(parsedCost) : Math.round(parsedPrice * 0.91),
      mileage: Math.round(parsedMileage),
      daysOnLot: Math.max(0, Math.round(parsedDays || 0)),
    };

    onAddVehicle(newVehicle);
    setVin('');
    setMake('');
    setModel('');
    setTrim('');
    setPrice('');
    setDealerCost('');
    setMileage('');
    setDaysOnLot('5');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-vehicle-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="add-vehicle-title" className="font-display text-lg font-bold text-slate-900">
            Add Vehicle to Live Inventory
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Vehicle dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="add-vin" className="block text-xs font-medium text-slate-700 mb-1">
                VIN (17 characters)
              </label>
              <input
                id="add-vin"
                type="text"
                maxLength={17}
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase())}
                placeholder="e.g. 5UXCR6C08R9U84215"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="add-year" className="block text-xs font-medium text-slate-700 mb-1">
                Year
              </label>
              <input
                id="add-year"
                type="number"
                min={2010}
                max={2027}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="add-make" className="block text-xs font-medium text-slate-700 mb-1">
                Make
              </label>
              <input
                id="add-make"
                type="text"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. Volvo"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="add-model" className="block text-xs font-medium text-slate-700 mb-1">
                Model
              </label>
              <input
                id="add-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. XC90"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="add-trim" className="block text-xs font-medium text-slate-700 mb-1">
                Trim
              </label>
              <input
                id="add-trim"
                type="text"
                value={trim}
                onChange={(e) => setTrim(e.target.value)}
                placeholder="e.g. Recharge Ultimate"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="add-price" className="block text-xs font-medium text-slate-700 mb-1">
                Asking Price ($)
              </label>
              <input
                id="add-price"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="54900"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="add-cost" className="block text-xs font-medium text-slate-700 mb-1">
                Dealer Cost ($)
              </label>
              <input
                id="add-cost"
                type="number"
                value={dealerCost}
                onChange={(e) => setDealerCost(e.target.value)}
                placeholder="49800"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="add-mileage" className="block text-xs font-medium text-slate-700 mb-1">
                Mileage
              </label>
              <input
                id="add-mileage"
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="14200"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="add-days" className="block text-xs font-medium text-slate-700 mb-1">
                Days on Lot
              </label>
              <input
                id="add-days"
                type="number"
                min={0}
                value={daysOnLot}
                onChange={(e) => setDaysOnLot(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="add-body" className="block text-xs font-medium text-slate-700 mb-1">
                Body Style
              </label>
              <select
                id="add-body"
                value={bodyStyle}
                onChange={(e) => setBodyStyle(e.target.value as BodyStyle)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="SUV">SUV</option>
                <option value="Truck">Truck</option>
                <option value="Sedan">Sedan</option>
                <option value="Electric SUV">Electric SUV</option>
                <option value="Hybrid SUV">Hybrid SUV</option>
                <option value="Coupe">Coupe</option>
              </select>
            </div>
            <div>
              <label htmlFor="add-fuel" className="block text-xs font-medium text-slate-700 mb-1">
                Fuel / Powertrain
              </label>
              <select
                id="add-fuel"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value as FuelType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Gasoline">Gasoline</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
              </select>
            </div>

            <div>
              <label htmlFor="add-condition" className="block text-xs font-medium text-slate-700 mb-1">
                Condition
              </label>
              <select
                id="add-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as VehicleCondition)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="New">New</option>
                <option value="Certified Pre-Owned">Certified Pre-Owned</option>
                <option value="Used">Used</option>
              </select>
            </div>
            <div>
              <label htmlFor="add-color" className="block text-xs font-medium text-slate-700 mb-1">
                Exterior Color
              </label>
              <input
                id="add-color"
                type="text"
                value={exteriorColor}
                onChange={(e) => setExteriorColor(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              Save Vehicle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
