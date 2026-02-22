/**
 * Location utilities for privacy-friendly location handling
 * Rounds coordinates to coarse precision (~1km accuracy)
 */

/**
 * Rounds coordinates to 2 decimal places (~1km precision)
 * This provides coarse location for privacy while maintaining usefulness for location-based features
 * 
 * @param coord - Latitude or longitude coordinate
 * @returns Rounded coordinate with 2 decimal places
 */
export function roundToCoarseLocation(coord: number): number {
  return Math.round(coord * 100) / 100
}

/**
 * Rounds both latitude and longitude to coarse precision
 * 
 * @param lat - Latitude coordinate
 * @param lng - Longitude coordinate
 * @returns Object with rounded lat and lng
 */
export function roundCoordinates(lat: number, lng: number): { lat: number; lng: number } {
  return {
    lat: roundToCoarseLocation(lat),
    lng: roundToCoarseLocation(lng),
  }
}

/**
 * Rounds coordinates in an address data object
 */
export function roundAddressCoordinates(addressData: { lat: number; lng: number }): { lat: number; lng: number } {
  return roundCoordinates(addressData.lat, addressData.lng)
}

