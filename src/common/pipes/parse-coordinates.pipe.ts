import {
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

export interface Coordinates {
  lat: number;
  lng: number;
  radiusKm: number;
}

@Injectable()
export class ParseCoordinatesPipe
  implements PipeTransform<Record<string, unknown>, Coordinates>
{
  transform(value: Record<string, unknown>): Coordinates {
    const rawLat = value.lat ?? value.latitude;
    const rawLng = value.lng ?? value.longitude;
    const rawRadius = value.radius ?? value.radiusKm ?? 10;

    const lat = Number(rawLat);
    const lng = Number(rawLng);
    const radiusKm = Number(rawRadius);

    if (rawLat === undefined || rawLng === undefined) {
      throw new BadRequestException('lat and lng query parameters are required');
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new BadRequestException('lat must be a number between -90 and 90');
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new BadRequestException(
        'lng must be a number between -180 and 180',
      );
    }
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
      throw new BadRequestException(
        'radius must be a number between 0 and 100 (km)',
      );
    }

    return { lat, lng, radiusKm };
  }
}
