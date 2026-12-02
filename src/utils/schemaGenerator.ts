import type { DealerProfile, Vehicle } from '../types/dealership';
import { isValidVin } from './inventoryUtils';

export interface SchemaValidationItem {
  field: string;
  label: string;
  valid: boolean;
  detail: string;
}

function getConditionUri(condition: Vehicle['condition']): string {
  if (condition === 'New') return 'https://schema.org/NewCondition';
  return 'https://schema.org/UsedCondition';
}

function getSlug(vehicle: Vehicle): string {
  return `${vehicle.year}-${vehicle.make}-${vehicle.model}-${vehicle.vin}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function buildVehicleJsonLdObject(vehicle: Vehicle, dealer: DealerProfile): Record<string, unknown> {
  const cleanSiteUrl = dealer.websiteUrl.replace(/\/+$/, '');
  const listingUrl = `${cleanSiteUrl}/inventory/${getSlug(vehicle)}`;

  return {
    '@context': 'https://schema.org',
    '@type': ['Vehicle', 'Car'],
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`,
    url: listingUrl,
    vehicleIdentificationNumber: vehicle.vin.toUpperCase(),
    sku: vehicle.stockNumber,
    brand: {
      '@type': 'Brand',
      name: vehicle.make,
    },
    manufacturer: {
      '@type': 'Organization',
      name: vehicle.make,
    },
    model: vehicle.model,
    vehicleConfiguration: vehicle.trim,
    vehicleModelDate: String(vehicle.year),
    bodyType: vehicle.bodyStyle,
    color: vehicle.exteriorColor,
    vehicleInteriorColor: vehicle.interiorColor,
    driveWheelConfiguration: vehicle.drivetrain,
    vehicleTransmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    itemCondition: getConditionUri(vehicle.condition),
    mileageFromOdometer: {
      '@type': 'QuantitativeValue',
      value: vehicle.mileage,
      unitCode: 'SMI',
    },
    offers: {
      '@type': 'Offer',
      url: listingUrl,
      price: vehicle.price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      itemCondition: getConditionUri(vehicle.condition),
      seller: {
        '@type': 'AutoDealer',
        name: dealer.name,
        url: cleanSiteUrl,
        telephone: dealer.phone,
        address: {
          '@type': 'PostalAddress',
          streetAddress: dealer.streetAddress,
          addressLocality: dealer.city,
          addressRegion: dealer.state,
          postalCode: dealer.postalCode,
          addressCountry: 'US',
        },
      },
    },
  };
}

export function generateVehicleJsonLdString(vehicle: Vehicle, dealer: DealerProfile): string {
  return JSON.stringify(buildVehicleJsonLdObject(vehicle, dealer), null, 2);
}

export function generateVehicleScriptTag(vehicle: Vehicle, dealer: DealerProfile): string {
  return `<script type="application/ld+json">\n${generateVehicleJsonLdString(vehicle, dealer)}\n</script>`;
}

export function generateCatalogJsonLdString(vehicles: Vehicle[], dealer: DealerProfile): string {
  const cleanSiteUrl = dealer.websiteUrl.replace(/\/+$/, '');
  const catalog = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${dealer.name} Live Vehicle Inventory`,
    url: `${cleanSiteUrl}/inventory`,
    numberOfItems: vehicles.length,
    itemListElement: vehicles.map((vehicle, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: buildVehicleJsonLdObject(vehicle, dealer),
    })),
  };

  return JSON.stringify(catalog, null, 2);
}

export function validateVehicleSchema(vehicle: Vehicle, dealer: DealerProfile): SchemaValidationItem[] {
  return [
    {
      field: 'vehicleIdentificationNumber',
      label: '17-Character VIN',
      valid: isValidVin(vehicle.vin),
      detail: vehicle.vin.toUpperCase(),
    },
    {
      field: 'offers.price',
      label: 'Offer Price & USD Currency',
      valid: vehicle.price > 0,
      detail: `$${vehicle.price.toLocaleString('en-US')} USD`,
    },
    {
      field: 'mileageFromOdometer',
      label: 'Odometer QuantitativeValue (SMI)',
      valid: vehicle.mileage >= 0,
      detail: `${vehicle.mileage.toLocaleString('en-US')} miles`,
    },
    {
      field: 'itemCondition',
      label: 'Schema Condition URI',
      valid: true,
      detail: vehicle.condition,
    },
    {
      field: 'offers.seller',
      label: 'AutoDealer Seller Entity',
      valid: Boolean(dealer.name.trim() && dealer.websiteUrl.trim()),
      detail: dealer.name,
    },
  ];
}
